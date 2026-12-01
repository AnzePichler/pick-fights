export function seasonFor(value?: string, now = new Date()) {
  const match = /^(\d{4})-Q([1-4])$/.exec(value ?? "");
  const year = match && +match[1] >= 1900 ? +match[1] : now.getUTCFullYear();
  const quarter = match && +match[1] >= 1900 ? +match[2] : Math.floor(now.getUTCMonth() / 3) + 1;
  return {
    key: `${year}-Q${quarter}`, label: `Q${quarter} ${year}`,
    start: new Date(Date.UTC(year, (quarter - 1) * 3)),
    end: new Date(Date.UTC(year, quarter * 3)),
  };
}
export type Scope = "event" | "season" | "alltime";
export function leaderboardEventFilter(scope: Scope, season: string, eventId?: string) {
  const range = seasonFor(season);
  return {
    slug: { not: "ufc-test" },
    status: scope === "event" ? { in: ["OPEN", "LOCKED", "COMPLETED"] as ("OPEN" | "LOCKED" | "COMPLETED")[] } : "COMPLETED" as const,
    ...(scope === "event" ? { id: eventId ?? "__no_event__" } : {}),
    ...(scope === "season" ? { startsAt: { gte: range.start, lt: range.end } } : {}),
  };
}
