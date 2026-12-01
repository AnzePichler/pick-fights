import { normalizedName } from "./ufcalendar";

export const cardPairKey = (first: string, second: string) => [normalizedName(first), normalizedName(second)].sort().join(":");

// Each current bout must account for exactly one official bout. An audited
// withdrawal may explain an older official listing, never an extra/missing bout.
export function matchesReviewedCard(official: string[], current: { pair: string; previous: string[] }[]) {
  if (official.length !== current.length) return false;
  const remaining = [...official];
  for (const fight of current) {
    const index = remaining.findIndex((pair) => pair === fight.pair || fight.previous.includes(pair));
    if (index < 0) return false;
    remaining.splice(index, 1);
  }
  return remaining.length === 0;
}
