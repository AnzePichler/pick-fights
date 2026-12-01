import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { preparationSnapshotSchema } from "./event-card";
import { draftReviewSchema } from "./preparation-review-schema";
import { fightOddsData } from "./fight-odds.mjs";

export async function editablePreparation(transaction: Prisma.TransactionClient, preparationId: string, version: number) {
  await transaction.$executeRaw`SELECT pg_advisory_xact_lock(817261)`;
  const initial = await transaction.eventPreparation.findUniqueOrThrow({ where: { id: preparationId } });
  if (initial.state !== "REVIEW" || !initial.draftEventId) throw new Error("This preparation is not awaiting approval.");
  await transaction.$queryRaw`SELECT "id" FROM "Event" WHERE "id" IN (${initial.sourceEventId}, ${initial.draftEventId}) ORDER BY "id" FOR UPDATE`;
  const preparation = await transaction.eventPreparation.findUniqueOrThrow({ where: { id: preparationId } });
  if (preparation.state !== "REVIEW" || preparation.draftEventId !== initial.draftEventId) throw new Error("This draft was already changed or approved.");
  const snapshot = preparationSnapshotSchema.parse(preparation.snapshot);
  if ((snapshot.review?.version ?? 0) !== version) throw new Error("A newer draft was saved. Copy your unsaved edits, then reload before continuing.");
  const event = await transaction.event.findUniqueOrThrow({ where: { id: initial.draftEventId }, include: {
    fights: { include: { result: true, fighterA: true, fighterB: true } },
    _count: { select: { submissions: true, fantasyLineups: true } },
  } });
  if (event.status !== "DRAFT" || event.isActive || event.syncEnabled || event._count.submissions || event._count.fantasyLineups) {
    throw new Error("This draft already has entries or was published. Nothing was replaced.");
  }
  if (event.slug === "ufc-test" || event.fights.some((fight) => !["ACTIVE", "CANCELLED"].includes(fight.status) ||
    (fight.result && (fight.result.status !== "PENDING" || fight.result.source === "MANUAL")))) {
    throw new Error("A protected result or replaced bout needs manual review. Nothing was changed.");
  }
  return { preparation, snapshot, event };
}

export function validateReviewRoster(input: z.infer<typeof draftReviewSchema>, draft: Awaited<ReturnType<typeof editablePreparation>>) {
  if (input.fights.length !== draft.event.fights.length || new Set(input.fights.map((fight) => fight.fightId)).size !== draft.event.fights.length ||
    input.fights.some((fight) => !draft.event.fights.some((local) => local.id === fight.fightId))) {
    throw new Error("Review every imported bout exactly once, including cancelled bouts.");
  }
  const mapped = input.fights.filter((fight) => fight.providerFightId);
  if (new Set(mapped.map((fight) => fight.providerFightId)).size !== mapped.length) throw new Error("Map each provider bout exactly once.");
  if (mapped.some((fight) => !draft.snapshot.provider.card.some((remote) => remote.id === fight.providerFightId))) {
    throw new Error("Choose provider mappings from the imported card.");
  }
  const lockAt = new Date(input.lockAt);
  if (lockAt <= new Date() || lockAt > draft.event.startsAt) throw new Error("The deadline must be in the future and no later than the first prelim.");
}

export async function savePreparedEventDraft(raw: z.input<typeof draftReviewSchema>, adminId: string) {
  const input = draftReviewSchema.parse(raw);
  return prisma.$transaction(async (transaction) => {
    const draft = await editablePreparation(transaction, input.preparationId, input.version);
    validateReviewRoster(input, draft);
    const parent = await transaction.event.findUniqueOrThrow({ where: { id: draft.preparation.sourceEventId } });
    if (!parent.isActive || parent.status !== "COMPLETED") throw new Error("Only the current completed event can prepare a successor.");
    await transaction.fight.updateMany({ where: { eventId: draft.event.id }, data: { providerFightId: null } });
    for (const entry of input.fights) {
      const remote = draft.snapshot.provider.card.find((fight) => fight.id === entry.providerFightId);
      await transaction.fight.update({ where: { id: entry.fightId }, data: {
        status: entry.status, ...fightOddsData(entry.fighterAOdds, entry.fighterBOdds), providerFightId: remote?.id ?? null,
        providerFighterAId: (entry.swap ? remote?.fighter_b : remote?.fighter_a)?.id ?? null,
        providerFighterBId: (entry.swap ? remote?.fighter_a : remote?.fighter_b)?.id ?? null,
      } });
    }
    await transaction.event.update({ where: { id: draft.event.id }, data: { lockAt: new Date(input.lockAt) } });
    const review = { version: input.version + 1, lockAt: input.lockAt, fights: input.fights, savedAt: new Date().toISOString(), savedBy: adminId };
    await transaction.eventPreparation.update({ where: { id: draft.preparation.id }, data: {
      snapshot: { ...draft.snapshot, review } as Prisma.InputJsonValue,
    } });
    return { version: review.version, savedAt: review.savedAt };
  }, { timeout: 20_000 });
}
