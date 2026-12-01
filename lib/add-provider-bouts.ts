import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { editablePreparation } from "./preparation-review";
import { fetchProviderEvent, normalizedName } from "./ufcalendar";
import { addProviderBoutsSchema, assertProviderBout, assertUpcomingProvider } from "./provider-additions";

export async function previewProviderBouts(preparationId: string, version: number) {
  const draft = await prisma.$transaction((tx) => editablePreparation(tx, preparationId, version));
  if (!draft.event.providerEventId) throw new Error("This draft has no provider event mapping.");
  const provider = await fetchProviderEvent(draft.event.providerEventId, { preview: true });
  assertUpcomingProvider(provider, draft.event.startsAt);
  const names = new Set(draft.event.fights.flatMap((fight) => [normalizedName(fight.fighterA.name), normalizedName(fight.fighterB.name)]));
  const fights = provider.card.filter((fight) => fight.fighter_a && fight.fighter_b &&
    ["announced", "confirmed"].includes(fight.status ?? "") &&
    !draft.event.fights.some((local) => local.providerFightId === fight.id) &&
    !names.has(normalizedName(fight.fighter_a.name)) && !names.has(normalizedName(fight.fighter_b.name)))
    .map((fight) => ({ providerFightId: fight.id, fighterA: fight.fighter_a!, fighterB: fight.fighter_b! }));
  return { title: provider.title, version, fights };
}

export async function addProviderBouts(raw: unknown, adminId: string) {
  const input = addProviderBoutsSchema.parse(raw);
  const initial = await prisma.eventPreparation.findUniqueOrThrow({ where: { id: input.preparationId } });
  if (initial.state !== "REVIEW" || !initial.draftEventId) throw new Error("Only an unpublished draft can receive missing bouts.");
  const event = await prisma.event.findUniqueOrThrow({ where: { id: initial.draftEventId } });
  if (!event.providerEventId) throw new Error("This draft has no provider event mapping.");
  // Fresh fetch on confirmation; preview caches are never authority to write.
  const provider = await fetchProviderEvent(event.providerEventId);
  assertUpcomingProvider(provider, event.startsAt);
  return prisma.$transaction(async (tx) => {
    const draft = await editablePreparation(tx, input.preparationId, input.version);
    if (draft.event.id !== event.id || draft.event.providerEventId !== provider.id) throw new Error("The draft provider mapping changed. Reload first.");
    assertUpcomingProvider(provider, draft.event.startsAt);
    const parent = await tx.event.findUniqueOrThrow({ where: { id: draft.preparation.sourceEventId } });
    if (!parent.isActive || parent.status !== "COMPLETED") throw new Error("Only the current completed event can prepare a successor.");
    if (draft.event.fights.length + input.fights.length > 30) throw new Error("The card cannot contain more than thirty bouts.");
    const ids = new Set(draft.event.fights.flatMap((fight) => [fight.providerFighterAId, fight.providerFighterBId]).filter(Boolean));
    const names = new Set(draft.event.fights.flatMap((fight) => [normalizedName(fight.fighterA.name), normalizedName(fight.fighterB.name)]));
    const boutIds = new Set(draft.event.fights.map((fight) => fight.providerFightId).filter(Boolean));
    const selected = input.fights.map((entry) => {
      const remote = assertProviderBout(provider.card.find((fight) => fight.id === entry.providerFightId), entry);
      if (boutIds.has(remote.id) || [remote.fighter_a, remote.fighter_b].some((fighter) => ids.has(fighter.id) || names.has(normalizedName(fighter.name)))) {
        throw new Error("A selected bout or fighter is already on this card. Reload before adding it.");
      }
      boutIds.add(remote.id);
      for (const fighter of [remote.fighter_a, remote.fighter_b]) { ids.add(fighter.id); names.add(normalizedName(fighter.name)); }
      return remote;
    });
    // Reuse only an unambiguous normalized-name identity. Missing profile fields
    // stay unknown; the existing fighter editor can enrich them after review.
    const known = await tx.fighter.findMany({ select: { id: true, name: true } });
    const fighterFor = async (name: string) => {
      const matches = known.filter((fighter) => normalizedName(fighter.name) === normalizedName(name));
      if (matches.length > 1) throw new Error(`Multiple stored fighters match ${name}. Resolve the identity first.`);
      if (matches[0]) return matches[0];
      const created = await tx.fighter.create({ data: { name: name.trim() }, select: { id: true, name: true } });
      known.push(created);
      return created;
    };
    const additions = [...(draft.snapshot.providerAdditions ?? [])];
    let order = Math.max(0, ...draft.event.fights.map((fight) => fight.order));
    const now = new Date().toISOString();
    for (const remote of selected) {
      const fighterA = await fighterFor(remote.fighter_a.name);
      const fighterB = await fighterFor(remote.fighter_b.name);
      const fight = await tx.fight.create({ data: {
        eventId: event.id, fighterAId: fighterA.id, fighterBId: fighterB.id, order: ++order,
        providerFightId: remote.id, providerFighterAId: remote.fighter_a.id, providerFighterBId: remote.fighter_b.id,
      } });
      additions.push({ fightId: fight.id, providerFightId: remote.id, fighterA: remote.fighter_a, fighterB: remote.fighter_b, reason: input.reason, addedAt: now, addedBy: adminId });
      // A durable audit also survives a later deliberate draft refresh.
      await tx.fighterAdminChange.create({ data: { fighterId: fighterA.id, adminId, snapshot: {
        action: "add_provider_bout", eventId: event.id, fightId: fight.id, providerEventId: provider.id,
        providerFightId: remote.id, fighterA: remote.fighter_a, fighterB: remote.fighter_b, reason: input.reason,
      } } });
    }
    const fights = await tx.fight.findMany({ where: { eventId: event.id }, orderBy: { order: "asc" } });
    const review = { version: input.version + 1, lockAt: draft.event.lockAt.toISOString(), savedAt: now, savedBy: adminId,
      fights: fights.map((fight) => ({ fightId: fight.id, status: fight.status === "CANCELLED" ? "CANCELLED" as const : "ACTIVE" as const,
        providerFightId: fight.providerFightId ?? "", swap: draft.snapshot.review?.fights.find((entry) => entry.fightId === fight.id)?.swap ?? false,
        cancellationReason: draft.snapshot.review?.fights.find((entry) => entry.fightId === fight.id)?.cancellationReason ?? "",
        fighterAOdds: fight.fighterAOdds, fighterBOdds: fight.fighterBOdds })) };
    const selectedIds = new Set(selected.map((fight) => fight.id));
    await tx.eventPreparation.update({ where: { id: draft.preparation.id }, data: { snapshot: {
      ...draft.snapshot, providerAdditions: additions, review,
      provider: { ...draft.snapshot.provider, card: [...draft.snapshot.provider.card.filter((fight) => !selectedIds.has(fight.id)), ...selected] },
    } as Prisma.InputJsonValue } });
    return { added: selected.length, version: review.version };
  }, { timeout: 20_000 });
}
