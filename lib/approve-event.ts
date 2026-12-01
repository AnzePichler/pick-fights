import { z } from "zod";
import { cardPairKey, matchesReviewedCard } from "./reviewed-card";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { fetchOfficialHtml, parseEventCard, preparationSnapshotSchema } from "./event-card";
import { fetchProviderEvent, normalizedName } from "./ufcalendar";
import { fightOddsData } from "./fight-odds.mjs";
import { approvalSchema } from "./preparation-review-schema";
import { editablePreparation, validateReviewRoster } from "./preparation-review";
import { separateProviderAdditions } from "./provider-additions";

export { approvalSchema } from "./preparation-review-schema";

export async function approvePreparedEvent(raw: z.input<typeof approvalSchema>, adminId = "admin") {
  const input = approvalSchema.parse(raw);
  const preparation = await prisma.eventPreparation.findUniqueOrThrow({ where: { id: input.preparationId } });
  if (preparation.state !== "REVIEW" || !preparation.draftEventId) throw new Error("This preparation is not awaiting approval.");
  const snapshot = preparationSnapshotSchema.parse(preparation.snapshot);
  if ((snapshot.review?.version ?? 0) !== input.version) throw new Error("A newer draft was saved. Copy your unsaved edits, then reload before continuing.");
  const provider = await fetchProviderEvent(snapshot.provider.id);
  if (!["announced", "scheduled"].includes(provider.status)) throw new Error("The provider event is no longer upcoming. Review its status.");
  const official = parseEventCard(await fetchOfficialHtml(snapshot.card.sourceUrl), snapshot.card.sourceUrl);
  if (Math.abs(Date.parse(official.startsAt) - Date.parse(provider.starts_at)) > 24 * 3600_000) {
    throw new Error("Provider event timing changed. Review the event before publishing.");
  }
  const lockAt = new Date(input.lockAt);
  if (lockAt <= new Date() || lockAt > new Date(official.startsAt)) throw new Error("The deadline must be in the future and no later than the first prelim.");
  return prisma.$transaction(async (transaction) => {
    const draft = await editablePreparation(transaction, input.preparationId, input.version);
    validateReviewRoster(input, draft);
    const { event, preparation: current } = draft;
    if (current.draftEventId !== preparation.draftEventId || event.providerEventId !== provider.id || event.startsAt.toISOString() !== official.startsAt) {
      throw new Error("The draft or first-prelim time changed. Do not publish this stale draft.");
    }
    const pairKey = cardPairKey;
    const cancelledPairs = new Set(input.fights.filter((entry) => entry.status === "CANCELLED").map((entry) => {
      const fight = event.fights.find((local) => local.id === entry.fightId)!;
      return pairKey(fight.fighterA.name, fight.fighterB.name);
    }));
    const changes = await transaction.fighterAdminChange.findMany({ where: { snapshot: { path: ["eventId"], equals: event.id } } });
    const audited = changes.flatMap((change) => {
      const data = change.snapshot as Record<string, unknown>;
      return data.action === "replace" && typeof data.reason === "string" && data.reason.trim().length >= 5 &&
        typeof data.fightId === "string" && typeof data.originalFighterId === "string"
        ? [{ fightId: data.fightId, originalId: data.originalFighterId, replacementId: change.fighterId }] : [];
    });
    const originals = await transaction.fighter.findMany({ where: { id: { in: audited.map((change) => change.originalId) } }, select: { id: true, name: true } });
    const additions = separateProviderAdditions(official.fights.map((fight) => pairKey(fight.fighterA.name, fight.fighterB.name)), draft.snapshot.providerAdditions ?? [], event.fights, input.fights, provider);
    const reviewed = event.fights.filter((fight) => !additions.excluded.has(fight.id) && !cancelledPairs.has(pairKey(fight.fighterA.name, fight.fighterB.name))).map((fight) => ({
      pair: pairKey(fight.fighterA.name, fight.fighterB.name),
      previous: audited.filter((change) => change.fightId === fight.id && [fight.fighterAId, fight.fighterBId].includes(change.replacementId)).flatMap((change) => {
        const original = originals.find((fighter) => fighter.id === change.originalId);
        const opponent = change.replacementId === fight.fighterAId ? fight.fighterB : fight.fighterA;
        return original ? [pairKey(original.name, opponent.name)] : [];
      }),
    }));
    const officialPairs = additions.officialPairs.filter((pair) => !cancelledPairs.has(pair));
    if (!matchesReviewedCard(officialPairs, reviewed) || official.startsAt !== snapshot.card.startsAt) {
      throw new Error("The official card or first-prelim time changed beyond your reviewed replacements/cancellations. Review the changed bouts before approving.");
    }
    const parent = await transaction.event.findUniqueOrThrow({ where: { id: current.sourceEventId }, include: { fights: { where: { status: "ACTIVE" }, include: { result: true } } } });
    if (!parent.isActive || parent.status !== "COMPLETED" || !parent.fights.length || parent.fights.some((fight) => !fight.result || fight.result.status === "PENDING")) {
      throw new Error("The previous event must be completed first.");
    }
    const other = await transaction.event.findFirst({ where: { isActive: true, slug: { not: "ufc-test" }, status: { not: "COMPLETED" } } });
    if (other) throw new Error("Another unfinished event is active. Finish it before activating this draft.");
    const represented = new Set<string>();
    const remotes = new Map<string, (typeof provider.card)[number]>();
    for (const entry of input.fights) {
      let remote = provider.card.find((item) => item.id === entry.providerFightId);
      const previous = snapshot.provider.card.find((item) => item.id === entry.providerFightId);
      if (remote && previous && (remote.fighter_a && remote.fighter_a.id !== previous.fighter_a?.id || remote.fighter_b && remote.fighter_b.id !== previous.fighter_b?.id)) {
        throw new Error("Provider opponents or corners changed since import. Review the card again.");
      }
      if (entry.status === "ACTIVE" && entry.providerFightId && (!remote?.fighter_a || !remote.fighter_b || remote.status === "cancelled")) {
        throw new Error("An active mapping is missing or cancelled. Mark the cancelled bout explicitly before approving.");
      }
      if (entry.status === "CANCELLED" && !remote) {
        const local = event.fights.find((fight) => fight.id === entry.fightId)!;
        const matches = provider.card.filter((fight) => fight.fighter_a && fight.fighter_b && pairKey(fight.fighter_a.name, fight.fighter_b.name) === pairKey(local.fighterA.name, local.fighterB.name));
        if (matches.length > 1) throw new Error("A cancelled bout has ambiguous provider matches. Choose its verified mapping.");
        remote = matches[0];
      }
      if (remote) {
        if (represented.has(remote.id)) throw new Error("Map each provider bout exactly once.");
        represented.add(remote.id);
        remotes.set(entry.fightId, remote);
      }
    }
    const completeMappings = input.fights.every((fight) => fight.status !== "ACTIVE" || remotes.has(fight.fightId)) &&
      provider.card.every((fight) => fight.status === "cancelled" || represented.has(fight.id));
    await transaction.fight.updateMany({ where: { eventId: event.id }, data: { providerFightId: null } });
    for (const entry of input.fights) {
      const local = event.fights.find((fight) => fight.id === entry.fightId)!;
      const remote = remotes.get(entry.fightId);
      const swap = entry.providerFightId && provider.card.some((fight) => fight.id === entry.providerFightId)
        ? entry.swap : normalizedName(remote?.fighter_b?.name ?? "") === normalizedName(local.fighterA.name);
      await transaction.fight.update({ where: { id: entry.fightId }, data: {
        isTitleFight: official.fights.find((fight) => pairKey(fight.fighterA.name, fight.fighterB.name) === pairKey(local.fighterA.name, local.fighterB.name))?.isTitleFight ?? local.isTitleFight,
        status: entry.status, ...fightOddsData(entry.fighterAOdds, entry.fighterBOdds), providerFightId: remote?.id ?? null,
        providerFighterAId: (swap ? remote?.fighter_b : remote?.fighter_a)?.id ?? null,
        providerFighterBId: (swap ? remote?.fighter_a : remote?.fighter_b)?.id ?? null,
      } });
      if (entry.status === "CANCELLED") {
        const cancelled = { status: "CANCELLED" as const, source: "MANUAL" as const, winnerFighterId: null, method: null, round: null };
        await transaction.fightResult.upsert({ where: { fightId: entry.fightId }, create: { fightId: entry.fightId, ...cancelled }, update: cancelled });
        await transaction.fightResultChange.create({ data: { fightId: entry.fightId, source: "MANUAL", snapshot: {
          action: "draft_bout_cancelled", reason: entry.cancellationReason, adminId,
        } } });
      } else {
        await transaction.fightResult.upsert({ where: { fightId: entry.fightId }, create: { fightId: entry.fightId, status: "PENDING", source: "UFCALENDAR" }, update: {} });
      }
    }
    if (lockAt <= new Date()) throw new Error("The deadline passed during approval. Nothing was published.");
    await transaction.event.updateMany({ where: { isActive: true, slug: { not: "ufc-test" } }, data: { isActive: false } });
    await transaction.event.update({ where: { id: event.id }, data: { status: "OPEN", isActive: true, lockAt, syncEnabled: completeMappings, nextSyncAt: completeMappings ? event.startsAt : null, syncFailures: 0, lastSyncError: null } });
    await transaction.eventPreparation.update({ where: { id: current.id }, data: { state: "APPROVED", snapshot: {
      ...draft.snapshot, review: { version: input.version + 1, lockAt: input.lockAt, fights: input.fights, savedAt: new Date().toISOString(), savedBy: adminId },
    } as Prisma.InputJsonValue } });
    return { eventId: event.id };
  }, { timeout: 20_000 });
}
