import { z } from "zod";
import { cardPairKey } from "./reviewed-card";
import { normalizedName, type ProviderEvent, type ProviderFight } from "./ufcalendar";

const corner = z.object({ id: z.string().regex(/^\d+$/), name: z.string().trim().min(2).max(160) });
export const providerAdditionSchema = z.object({
  fightId: z.string().min(1), providerFightId: z.string().regex(/^\d+$/),
  fighterA: corner, fighterB: corner,
  reason: z.string().trim().min(5).max(500), addedAt: z.string().datetime(), addedBy: z.string().min(1),
});
export type ProviderAddition = z.infer<typeof providerAdditionSchema>;
export const addProviderBoutsSchema = z.object({
  preparationId: z.string().min(1), version: z.number().int().nonnegative(), reviewed: z.literal(true),
  reason: z.string().trim().min(5).max(500),
  fights: z.array(z.object({ providerFightId: z.string().regex(/^\d+$/), fighterA: corner, fighterB: corner })).min(1).max(30),
});

export function assertUpcomingProvider(provider: ProviderEvent, startsAt: Date) {
  if (!["announced", "scheduled"].includes(provider.status) || startsAt <= new Date() ||
      Math.abs(Date.parse(provider.starts_at) - startsAt.getTime()) > 24 * 3600_000) {
    throw new Error("The provider event is no longer upcoming or its date changed. Review the event first.");
  }
}

export function assertProviderBout(remote: ProviderFight | undefined, expected: { fighterA: { id: string; name: string }; fighterB: { id: string; name: string } }) {
  if (!remote?.fighter_a || !remote.fighter_b || !["announced", "confirmed"].includes(remote.status ?? "") ||
      remote.fighter_a.id !== expected.fighterA.id || remote.fighter_b.id !== expected.fighterB.id ||
      normalizedName(remote.fighter_a.name) !== normalizedName(expected.fighterA.name) ||
      normalizedName(remote.fighter_b.name) !== normalizedName(expected.fighterB.name) ||
      [remote.fighter_a.name, remote.fighter_b.name].some((name) => name.trim().length < 2 || /^(tba|tbd|unknown)$/i.test(name.trim())) ||
      remote.fighter_a.id === remote.fighter_b.id || normalizedName(remote.fighter_a.name) === normalizedName(remote.fighter_b.name)) {
    throw new Error("A selected provider bout changed, is cancelled, or has uncertain fighters. Reload the preview and review it again.");
  }
  return remote as ProviderFight & { fighter_a: NonNullable<ProviderFight["fighter_a"]>; fighter_b: NonNullable<ProviderFight["fighter_b"]> };
}

// A reviewed provider-only bout may be absent from UFC, or later appear there.
// Every other official bout must still match exactly, including replacement audits.
export function separateProviderAdditions(officialPairs: string[], additions: ProviderAddition[], fights: {
  id: string; fighterA: { name: string }; fighterB: { name: string };
}[], entries: { fightId: string; providerFightId: string; swap: boolean; status: string }[], provider: ProviderEvent) {
  const excluded = new Set<string>();
  for (const addition of additions) {
    if (excluded.has(addition.fightId)) throw new Error("Duplicate provider addition audit.");
    const local = fights.find((fight) => fight.id === addition.fightId);
    const entry = entries.find((fight) => fight.fightId === addition.fightId);
    if (!local || !entry || normalizedName(local.fighterA.name) !== normalizedName(addition.fighterA.name) ||
        normalizedName(local.fighterB.name) !== normalizedName(addition.fighterB.name) ||
        (entry.providerFightId && (entry.providerFightId !== addition.providerFightId || entry.swap))) {
      throw new Error("A reviewed provider-only bout changed identity or mapping. Review the addition again.");
    }
    if (entry.status === "ACTIVE") assertProviderBout(provider.card.find((fight) => fight.id === addition.providerFightId), addition);
    excluded.add(addition.fightId);
  }
  const pairs = new Set(additions.map((addition) => cardPairKey(addition.fighterA.name, addition.fighterB.name)));
  if (new Set(officialPairs).size !== officialPairs.length) throw new Error("The official card contains duplicate bouts.");
  return { excluded, officialPairs: officialPairs.filter((pair) => !pairs.has(pair)) };
}
