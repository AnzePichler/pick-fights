import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { cardWarnings, fetchOfficialHtml, findOfficialEventUrl, parseEventCard, preparationSnapshotSchema, suggestFightMapping } from "./event-card";
import { fetchProviderEvent, fetchUpcomingProviderEvents, normalizedName, ProviderError } from "./ufcalendar";
import { fightOddsData } from "./fight-odds.mjs";
import { enrichCardProfiles, fighterImportData } from "./fighter-profile";

export const MAX_PREPARATION_ATTEMPTS = 3;

export async function prepareNextEvent() {
  if (process.env.EVENT_PREPARATION_ENABLED !== "true") return { state: "disabled" };
  const now = new Date();
  const source = await prisma.event.findFirst({
    where: { isActive: true, status: "COMPLETED", slug: { not: "ufc-test" }, providerEventId: { not: null },
      fights: { some: { status: "ACTIVE" }, none: { status: "ACTIVE", OR: [{ result: null }, { result: { status: "PENDING" } }] } } },
    orderBy: { startsAt: "desc" }, select: { id: true },
  });
  if (!source) return { state: "not-due" };
  const job = await prisma.eventPreparation.upsert({ where: { sourceEventId: source.id },
    create: { sourceEventId: source.id, nextAttemptAt: now }, update: {} });
  if (job.state === "RUNNING" && job.attempts >= MAX_PREPARATION_ATTEMPTS && job.leaseUntil && job.leaseUntil <= now) {
    await prisma.eventPreparation.updateMany({ where: { id: job.id, state: "RUNNING", leaseUntil: { lte: now } },
      data: { state: "FAILED", leaseToken: null, leaseUntil: null, lastError: "Import interrupted three times. An admin must explicitly retry it." } });
    return { state: "failed", preparationId: job.id };
  }
  const token = randomUUID();
  const claimed = await prisma.eventPreparation.updateMany({
    where: { id: job.id, state: { in: ["PENDING", "FAILED", "RUNNING"] }, attempts: { lt: MAX_PREPARATION_ATTEMPTS },
      nextAttemptAt: { lte: now }, OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }] },
    data: { state: "RUNNING", attempts: { increment: 1 }, leaseToken: token, leaseUntil: new Date(now.getTime() + 120_000) },
  });
  if (!claimed.count) return { state: job.state.toLowerCase(), preparationId: job.id };
  try {
    const upcoming = await fetchUpcomingProviderEvents();
    const candidate = upcoming.filter((event) => new Date(event.starts_at) > now && ["announced", "scheduled"].includes(event.status))
      .sort((first, second) => Date.parse(first.starts_at) - Date.parse(second.starts_at))[0];
    if (!candidate) throw new Error("No future UFC event is published yet.");
    const provider = await fetchProviderEvent(candidate.id);
    const sourceUrl = findOfficialEventUrl(await fetchOfficialHtml("https://www.ufc.com/events"), provider);
    const card = parseEventCard(await fetchOfficialHtml(sourceUrl), sourceUrl);
    if (Date.parse(card.startsAt) <= Date.now()) throw new Error("The next event has already started; review it manually.");
    const warnings = cardWarnings(card, provider);
    const enrichment = await enrichCardProfiles(card, 35_000 - (Date.now() - now.getTime()));
    warnings.push(...enrichment.warnings);
    const snapshot = preparationSnapshotSchema.parse({ card, provider, warnings, scrapedAt: new Date().toISOString() });
    const draftEventId = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${source.id} FOR UPDATE`;
      const current = await transaction.eventPreparation.findUniqueOrThrow({ where: { id: job.id } });
      if (current.leaseToken !== token || !current.leaseUntil || current.leaseUntil <= new Date()) throw new Error("Preparation lease expired; no changes were saved.");
      const parent = await transaction.event.findUniqueOrThrow({ where: { id: source.id } });
      if (!parent.isActive || parent.status !== "COMPLETED") throw new Error("The source event changed while preparing its successor.");
      const slug = new URL(sourceUrl).pathname.split("/").pop()!;
      if (await transaction.event.findFirst({ where: { OR: [{ providerEventId: provider.id }, { slug }] } })) {
        throw new Error("This next event already exists. Review the existing event instead; nothing was overwritten.");
      }
      const draft = await transaction.event.create({ data: {
        name: card.name, slug, startsAt: new Date(card.startsAt), lockAt: new Date(card.startsAt),
        status: "DRAFT", isActive: false, syncEnabled: false, providerEventId: provider.id,
      } });
      const knownFighters = await transaction.fighter.findMany({ select: { id: true, name: true } });
      for (const fight of card.fights) {
        const fighterIds: string[] = [];
        for (const corner of [fight.fighterA, fight.fighterB]) {
          const matches = knownFighters.filter((fighter) => normalizedName(fighter.name) === normalizedName(corner.name));
          if (matches.length > 1) throw new Error(`Ambiguous existing fighter identity: ${corner.name}.`);
          const data = fighterImportData(corner, enrichment.profiles.get(normalizedName(corner.name)));
          if (matches[0]) {
            await transaction.fighter.update({ where: { id: matches[0].id }, data });
            fighterIds.push(matches[0].id);
          }
          else {
            const created = await transaction.fighter.create({ data: { name: corner.name, ...data } });
            fighterIds.push(created.id);
            knownFighters.push({ id: created.id, name: created.name });
          }
        }
        const mapping = suggestFightMapping(fight.fighterA.name, fight.fighterB.name, provider);
        const remote = provider.card.find((entry) => entry.id === mapping?.providerFightId);
        await transaction.fight.create({ data: {
          eventId: draft.id, order: fight.order, isTitleFight: fight.isTitleFight, weightClass: fight.weightClass,
          fighterAId: fighterIds[0], fighterBId: fighterIds[1],
          ...fightOddsData(fight.fighterA.odds, fight.fighterB.odds), providerFightId: mapping?.providerFightId,
          providerFighterAId: (mapping?.swap ? remote?.fighter_b : remote?.fighter_a)?.id,
          providerFighterBId: (mapping?.swap ? remote?.fighter_a : remote?.fighter_b)?.id,
          result: { create: { status: "PENDING", source: "UFCALENDAR" } },
        } });
      }
      await transaction.eventPreparation.update({ where: { id: job.id }, data: {
        state: "REVIEW", draftEventId: draft.id, snapshot: snapshot as Prisma.InputJsonValue,
        leaseUntil: null, leaseToken: null, lastError: null,
      } });
      return draft.id;
    }, { timeout: 20_000 });
    return { state: "review", preparationId: job.id, draftEventId, warnings: warnings.length };
  } catch (error) {
    const current = await prisma.eventPreparation.findUniqueOrThrow({ where: { id: job.id } });
    const retryAfter = error instanceof ProviderError ? error.retryAfterSeconds * 1000 : 0;
    await prisma.eventPreparation.updateMany({ where: { id: job.id, leaseToken: token }, data: {
      state: "FAILED", leaseToken: null, leaseUntil: null,
      nextAttemptAt: new Date(Date.now() + Math.max(retryAfter, 6 * 3600_000 * 2 ** (current.attempts - 1))),
      lastError: error instanceof Error && !(error instanceof Prisma.PrismaClientKnownRequestError)
        ? error.message.slice(0, 500) : "Draft import failed. Check the server logs and existing event mappings.",
    } });
    return { state: "failed", preparationId: job.id };
  }
}
