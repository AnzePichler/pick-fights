import { z } from "zod";
import type { ProviderEvent, ProviderFight } from "./ufcalendar";

export const exclusionInput = z.object({ providerFightId: z.string().regex(/^\d+$/), reason: z.string().trim().min(5).max(500) });
const storedExclusion = exclusionInput.extend({ providerEventId: z.string(), fighterAId: z.string(), fighterBId: z.string(), adminId: z.string(), reviewedAt: z.string() });

export function reviewedExclusionIds(provider: ProviderEvent, stored: unknown) {
  const parsed = z.array(storedExclusion).safeParse(stored);
  return new Set((parsed.success ? parsed.data : []).filter((entry) => {
    const fight = provider.card.find((fight) => fight.id === entry.providerFightId);
    return entry.providerEventId === provider.id && fight && canExcludeBout(fight) &&
      fight.fighter_a?.id === entry.fighterAId && fight.fighter_b?.id === entry.fighterBId;
  }).map((entry) => entry.providerFightId));
}

export function canExcludeBout(fight: ProviderFight) {
  return fight.status !== "completed" && fight.status !== "no_contest" && !fight.result && Boolean(fight.fighter_a && fight.fighter_b);
}

export function createBoutExclusions(provider: ProviderEvent, mappedIds: Set<string>, inputs: z.infer<typeof exclusionInput>[], adminId: string) {
  if (new Set(inputs.map((entry) => entry.providerFightId)).size !== inputs.length) throw new Error("Review each excluded bout only once.");
  return inputs.map((entry) => {
    const fight = provider.card.find((fight) => fight.id === entry.providerFightId);
    if (!fight || mappedIds.has(fight.id) || !canExcludeBout(fight)) throw new Error("Only unmatched bouts without results can be reviewed as cancelled.");
    return { ...entry, providerEventId: provider.id, fighterAId: fight.fighter_a!.id, fighterBId: fight.fighter_b!.id, adminId, reviewedAt: new Date().toISOString() };
  });
}

export function protectedCancelledBoutIds(provider: ProviderEvent, fights: { status: string; providerFightId: string | null; providerFighterAId: string | null; providerFighterBId: string | null; result?: { status: string; source: string } | null }[]) {
  return new Set(fights.filter((fight) => {
    if (fight.status !== "CANCELLED" || fight.result?.status !== "CANCELLED" || fight.result.source !== "MANUAL" || !fight.providerFightId) return false;
    const remote = provider.card.find((entry) => entry.id === fight.providerFightId);
    const corners = [remote?.fighter_a?.id, remote?.fighter_b?.id];
    return Boolean(fight.providerFighterAId && fight.providerFighterBId && fight.providerFighterAId !== fight.providerFighterBId && corners.includes(fight.providerFighterAId) && corners.includes(fight.providerFighterBId));
  }).map((fight) => fight.providerFightId!));
}
