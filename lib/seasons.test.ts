import { test } from "node:test";
import assert from "node:assert/strict";
import { seasonFor, leaderboardEventFilter } from "./seasons";
import { scoreFantasyChoice, type FantasyFight } from "./fantasy";

test("UTC quarter boundaries and year rollover", () => {
  for (const [date, key] of [
    ["2026-03-31T23:59:59.999Z", "2026-Q1"], ["2026-04-01T00:00:00Z", "2026-Q2"],
    ["2026-07-01T00:00:00Z", "2026-Q3"], ["2026-10-01T00:00:00Z", "2026-Q4"],
    ["2027-01-01T00:00:00Z", "2027-Q1"],
  ]) assert.equal(seasonFor(undefined, new Date(date)).key, key);
  assert.equal(seasonFor("2026-Q4").end.toISOString(), "2027-01-01T00:00:00.000Z");
  assert.equal(seasonFor("bad", new Date("2026-05-01Z")).key, "2026-Q2");
});
test("scopes retain isolation and use exclusive quarter end", () => {
  const season = leaderboardEventFilter("season", "2026-Q2");
  assert.equal(season.startsAt?.gte.toISOString(), "2026-04-01T00:00:00.000Z");
  assert.equal(season.startsAt?.lt.toISOString(), "2026-07-01T00:00:00.000Z");
  for (const scope of ["event", "season", "alltime"] as const)
    assert.deepEqual(leaderboardEventFilter(scope, "2026-Q2", "event").slug, { not: "ufc-test" });
  assert.equal(leaderboardEventFilter("event", "2026-Q2", "event").id, "event");
  assert.equal(leaderboardEventFilter("alltime", "2026-Q2").startsAt, undefined);
});
test("fantasy aggregation follows strict slots and corrected results", () => {
  const fight: FantasyFight = { id: "fight", status: "ACTIVE", fighterAId: "a", fighterBId: "b",
    fighterAIsUnderdog: true, fighterBIsUnderdog: false,
    result: { status: "WINNER", winnerFighterId: "a", method: "DECISION" } };
  const score = () => (["CAPTAIN", "FINISH_ONE", "DECISION", "UNDERDOG"] as const)
    .reduce((sum, slot) => sum + (scoreFantasyChoice({ slot, fightId: "fight", fighterId: "a" }, fight) ?? 0), 0);
  assert.equal(score(), 200);
  fight.result!.method = "KO_TKO";
  assert.equal(score(), 200);
  fight.result!.winnerFighterId = "b";
  assert.equal(score(), 0);
  fight.result!.status = "PENDING";
  assert.equal(score(), 0);
});
