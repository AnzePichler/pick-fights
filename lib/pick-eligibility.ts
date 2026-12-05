type Fight = { id: string; order: number; result?: { status: string } | null };

// Stored card order is headliner first; chronological order is descending.
export function eligiblePickFightIds(event: { status: string; lockAt: Date; slug?: string; fights: readonly Fight[] }, now = new Date()): string[] {
  const test = event.slug === "ufc-test" && event.status === "DRAFT";
  if (!test && event.status !== "OPEN" && event.status !== "LOCKED") return [];
  const fights = [...event.fights].filter(f => f.result?.status !== "CANCELLED").sort((a, b) => b.order - a.order);
  const settled = (fight: Fight) => Boolean(fight.result && fight.result.status !== "PENDING");
  if (test || now < event.lockAt) return fights.filter(f => !settled(f)).map(f => f.id);
  let latest = -1;
  fights.forEach((fight, index) => { if (settled(fight)) latest = index; });
  return fights.slice(latest + 2).filter(f => !settled(f)).map(f => f.id);
}
