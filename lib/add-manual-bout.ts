import { z } from "zod";
import { prisma } from "./prisma";
import { fighterFields } from "./admin-fighter-schema";
import { editablePreparation } from "./preparation-review";
import { normalizedName } from "./ufcalendar";
import { fightOddsData } from "./fight-odds.mjs";

const odds = z.number().int().refine((n) => Math.abs(n) >= 100 && Math.abs(n) <= 2147483647, "Use American odds of at least +100 or at most -100.").nullable();
export const manualBoutSchema = z.object({
  preparationId: z.string().min(1).optional(), eventId: z.string().min(1).optional(), version: z.number().int().nonnegative(), reviewed: z.literal(true),
  reason: z.string().trim().min(5).max(500), sourceUrl: z.string().url().max(2000).refine((s) => new URL(s).protocol === "https:"),
  fighterA: fighterFields, fighterB: fighterFields, fighterAOdds: odds, fighterBOdds: odds, isTitleFight: z.boolean(),
});
export async function addManualBout(raw: unknown, adminId: string) {
  const input = manualBoutSchema.parse(raw);
  if (Boolean(input.preparationId) === Boolean(input.eventId)) throw new Error("Choose either a draft or an open event.");
  return prisma.$transaction(async (tx) => {
    // A preparation can still be displayed after its event has opened. Resolve
    // its actual event before choosing draft review versus additive live editing.
    if (input.preparationId) await tx.$executeRaw`SELECT pg_advisory_xact_lock(817261)`;
    const preparation = input.preparationId ? await tx.eventPreparation.findUniqueOrThrow({ where: { id: input.preparationId } }) : null;
    const targetId = input.eventId ?? preparation?.draftEventId;
    if (!targetId) throw new Error("This preparation has no event to edit.");
    if (preparation) {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" IN (${preparation.sourceEventId}, ${targetId}) ORDER BY "id" FOR UPDATE`;
    } else {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${targetId} FOR UPDATE`;
    }
    const target = await tx.event.findUniqueOrThrow({ where: { id: targetId }, include: { fights: { include: { fighterA: true, fighterB: true } } } });
    const draft = input.preparationId && target.status === "DRAFT" ? await editablePreparation(tx, input.preparationId, input.version) : null;
    const event = draft?.event ?? target;
    if (draft) {
      const parent = await tx.event.findUniqueOrThrow({ where: { id: draft.preparation.sourceEventId } });
      if (!parent.isActive || parent.status !== "COMPLETED" || event.startsAt <= new Date()) throw new Error("Only an upcoming successor draft can receive fights.");
    } else if (event.slug === "ufc-test" || !event.isActive || event.status !== "OPEN" || event.lockAt <= new Date() || event.startsAt <= new Date()) {
      throw new Error("Only an active open event before its deadline can receive new fights.");
    }
    if (event.fights.length >= 30) throw new Error("The card cannot contain more than thirty bouts.");
    const names = [input.fighterA.name, input.fighterB.name].map(normalizedName);
    if (names[0] === names[1] || [input.fighterA.name, input.fighterB.name].some((name) => /^(tba|tbd|unknown)$/i.test(name))) throw new Error("Enter two distinct, confirmed fighters.");
    if (event.fights.some((f) => [f.fighterA.name, f.fighterB.name].some((name) => names.includes(normalizedName(name))))) throw new Error("A fighter is already on this card. Use the replacement editor for changed opponents.");
    const known = await tx.fighter.findMany({ select: { id: true, name: true } });
    const fighters = [];
    for (const fields of [input.fighterA, input.fighterB]) {
      const matches = known.filter((f) => normalizedName(f.name) === normalizedName(fields.name));
      if (matches.length > 1) throw new Error(`Multiple stored fighters match ${fields.name}. Resolve their identity first.`);
      // Existing profiles are shared across events; never overwrite them during a bout addition.
      fighters.push(matches[0] ?? await tx.fighter.create({ data: fields }));
    }
    const fight = await tx.fight.create({ data: { eventId: event.id, fighterAId: fighters[0].id, fighterBId: fighters[1].id,
      order: Math.max(0, ...event.fights.map((f) => f.order)) + 1, isTitleFight: input.isTitleFight,
      ...fightOddsData(input.fighterAOdds, input.fighterBOdds) } });
    await tx.fighterAdminChange.create({ data: { fighterId: fighters[0].id, adminId, snapshot: {
      action: "add_manual_bout", eventId: event.id, fightId: fight.id, fighterAId: fighters[0].id, fighterBId: fighters[1].id,
      reason: input.reason, sourceUrl: input.sourceUrl, submittedFighterA: input.fighterA, submittedFighterB: input.fighterB,
    } } });
    if (!draft) return { fightId: fight.id };
    const previous = draft.snapshot.review;
    const review = { version: input.version + 1, lockAt: event.lockAt.toISOString(), savedAt: new Date().toISOString(), savedBy: adminId,
      fights: [...event.fights, fight].map((f) => ({ fightId: f.id, status: f.status === "CANCELLED" ? "CANCELLED" as const : "ACTIVE" as const,
        providerFightId: f.providerFightId ?? "", swap: previous?.fights.find((e) => e.fightId === f.id)?.swap ?? false,
        cancellationReason: previous?.fights.find((e) => e.fightId === f.id)?.cancellationReason ?? "", fighterAOdds: f.fighterAOdds, fighterBOdds: f.fighterBOdds })) };
    await tx.eventPreparation.update({ where: { id: draft.preparation.id }, data: { snapshot: { ...draft.snapshot, review } } });
    return { fightId: fight.id, version: review.version };
  }, { timeout: 20_000 });
}
