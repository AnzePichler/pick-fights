import { fightOddsData } from "./fight-odds.mjs";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { fighterSaveSchema } from "./admin-fighter-schema";
import { officialAthleteUrl } from "./fighter-profile";
import { applyResults, ResultError, withEventLock } from "./results";
import { fetchProviderEvent, normalizedName } from "./ufcalendar";
import { preparationSnapshotSchema } from "./event-card";

export async function saveAdminFighter(raw: unknown, adminId: string) {
  const input = fighterSaveSchema.parse(raw);
  const fields = { ...input.fields, profileUrl: input.fields.profileUrl ? officialAthleteUrl(input.fields.profileUrl) : null };
  // Fetch only for an explicit draft replacement, never for ordinary profile edits.
  const initialEvent = await prisma.event.findUniqueOrThrow({ where: { id: input.eventId } });
  const provider = input.mode === "replace" && initialEvent.status === "DRAFT" && initialEvent.providerEventId
    ? await fetchProviderEvent(initialEvent.providerEventId) : null;
  return withEventLock(prisma, input.eventId, async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { id: input.eventId } });
    if (event.slug === "ufc-test") throw new ResultError("Use the separate test-event tools for test cards.");
    await tx.$queryRaw`SELECT "id" FROM "Fighter" WHERE "id" = ${input.expectedFighterId} FOR UPDATE`;
    const fight = await tx.fight.findUniqueOrThrow({ where: { id: input.fightId }, include: { fighterA: true, fighterB: true, result: true } });
    if (fight.eventId !== event.id) throw new ResultError("Fight does not belong to this event.");
    const original = input.corner === "A" ? fight.fighterA : fight.fighterB;
    const opponentId = input.corner === "A" ? fight.fighterBId : fight.fighterAId;
    if (original.id !== input.expectedFighterId || original.updatedAt.toISOString() !== input.expectedUpdatedAt) throw new ResultError("This fighter changed. Reload before saving.");
    if (input.mode === "edit" && normalizedName(fields.name) !== normalizedName(original.name)) throw new ResultError("Use Replace fighter to change the fighter identity.");
    const cancelled = fight.result?.status === "CANCELLED";
    if (input.mode === "replace" && (fight.status !== "ACTIVE" || !["OPEN", "LOCKED", "DRAFT", "COMPLETED"].includes(event.status) ||
      (event.startsAt <= new Date() || event.status === "COMPLETED") && !cancelled ||
      fight.result && !cancelled && (fight.result.status !== "PENDING" || fight.result.source === "MANUAL"))) {
      throw new ResultError("Replacement requires an upcoming active bout without protected results, or an existing cancelled result. Settled wins cannot be replaced.");
    }
    const existing = input.mode === "replace" ? await tx.fighter.findUnique({ where: { name: fields.name } }) : original;
    if (input.mode === "replace" && (existing?.id === original.id || existing?.id === opponentId)) throw new ResultError("Choose a different replacement fighter.");
    if (input.mode === "replace" && existing && await tx.fight.count({ where: { eventId: event.id, status: "ACTIVE", id: { not: fight.id }, OR: [{ fighterAId: existing.id }, { fighterBId: existing.id }] } })) throw new ResultError("This fighter already has an active bout on the card.");
    // Blank replacement fields preserve an existing fighter's known profile.
    const data = input.mode === "replace" && existing ? Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null)) : fields;
    const fighter = existing ? await tx.fighter.update({ where: { id: existing.id }, data }) : await tx.fighter.create({ data: fields });
    let newFightId: string | null = null;
    if (input.mode === "replace") {
      const ids = input.corner === "A" ? { fighterAId: fighter.id, fighterBId: opponentId } : { fighterAId: opponentId, fighterBId: fighter.id };
      if (event.status === "DRAFT") {
        if (await tx.pickSubmission.count({ where: { eventId: event.id } }) || await tx.fantasyLineup.count({ where: { eventId: event.id } })) throw new ResultError("Draft has saved entries; replacement was blocked.");
        await tx.fight.update({ where: { id: fight.id }, data: { ...ids, providerFightId: null, providerFighterAId: null, providerFighterBId: null, ...fightOddsData(input.fighterAOdds, input.fighterBOdds) } });
        const preparation = await tx.eventPreparation.findUnique({ where: { draftEventId: event.id } });
        if (preparation) {
          if (preparation.state !== "REVIEW") throw new ResultError("This draft is not awaiting review.");
          const snapshot = preparationSnapshotSchema.parse(preparation.snapshot);
          if (!provider || provider.id !== event.providerEventId) throw new ResultError("Refresh provider data before replacing this draft fighter.");
          const cardFight = snapshot.card.fights.find((entry) => entry.order === fight.order);
          if (!cardFight) throw new ResultError("The draft card changed. Reload before saving.");
          cardFight[input.corner === "A" ? "fighterA" : "fighterB"] = { name: fighter.name, imageUrl: fighter.imageUrl, country: fighter.country, countryFlagUrl: fighter.countryFlagUrl, ranking: fighter.ranking, odds: null, profileUrl: fighter.profileUrl };
          snapshot.provider = provider;
          snapshot.review = { version: (snapshot.review?.version ?? 0) + 1, lockAt: event.lockAt.toISOString(), savedAt: new Date().toISOString(), savedBy: adminId,
            fights: (await tx.fight.findMany({ where: { eventId: event.id } })).map((entry) => ({ fightId: entry.id, status: entry.status === "CANCELLED" ? "CANCELLED" : "ACTIVE", providerFightId: entry.providerFightId ?? "", swap: snapshot.review?.fights.find((saved) => saved.fightId === entry.id)?.swap ?? false, cancellationReason: snapshot.review?.fights.find((saved) => saved.fightId === entry.id)?.cancellationReason ?? "", fighterAOdds: entry.fighterAOdds, fighterBOdds: entry.fighterBOdds })) };
          await tx.eventPreparation.update({ where: { id: preparation.id }, data: { snapshot: snapshot as Prisma.InputJsonValue } });
        }
      } else {
        // Retain every saved selection on the cancelled original bout.
        await tx.fight.update({ where: { id: fight.id }, data: { status: "CANCELLED" } });
        const max = await tx.fight.aggregate({ where: { eventId: event.id }, _max: { order: true } });
        const replacement = await tx.fight.create({ data: { eventId: event.id, ...ids, order: (max._max.order ?? 0) + 1, weightClass: fight.weightClass, ...fightOddsData(input.fighterAOdds, input.fighterBOdds) } });
        newFightId = replacement.id;
        await applyResults(tx, event.id, [{ fightId: fight.id, status: "CANCELLED", winnerFighterId: null, method: null, round: null }], "MANUAL");
      }
      await tx.event.update({ where: { id: event.id }, data: { resultVersion: { increment: 1 }, ...(event.status === "COMPLETED" ? { status: "LOCKED" } : {}), syncEnabled: false, nextSyncAt: null, syncLeaseUntil: null, syncLeaseToken: null, syncFinishedAt: null, lastSyncError: "Fighter replaced. Review odds and provider mappings before enabling sync." } });
    }
    await tx.fighterAdminChange.create({ data: { fighterId: fighter.id, adminId, snapshot: { action: input.mode, reason: input.reason, eventId: event.id, fightId: fight.id, newFightId, originalFighterId: original.id, before: existing ? JSON.parse(JSON.stringify(existing)) : null, after: JSON.parse(JSON.stringify(fighter)) } as unknown as Prisma.InputJsonValue } });
    return { fighterId: fighter.id, newFightId, replaced: input.mode === "replace", message: input.mode === "replace" ? "Replacement saved. Review odds and mappings. Existing selections remain on the cancelled original bout. Users can choose the new bout only if the existing deadline is still open." : "Fighter details saved." };
  });
}
