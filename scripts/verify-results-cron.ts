import assert from "node:assert/strict";
import { dispatchResultsCron } from "../lib/results-cron";
import { getSyncHealth, type SyncHealthEvent } from "../lib/sync-health";

async function main() {
// This suite has no database imports and forbids all network calls.
globalThis.fetch = async () => { throw new Error("Unexpected network access"); };
const now = new Date("2035-01-20T20:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
const base: SyncHealthEvent = {
  slug: "fixture", status: "LOCKED", startsAt: ago(60), syncEnabled: true,
  nextSyncAt: ago(60), lastSyncAt: null, lastSyncError: null, syncFailures: 0,
  syncFinishedAt: null, syncLeaseUntil: null,
};
const health = (patch: Partial<SyncHealthEvent>) => getSyncHealth({ ...base, ...patch }, now);
assert.equal(health({}).state, "overdue");
assert.equal(health({ status: "COMPLETED" }).state, "overdue", "Manual completion must not hide missed polling");
assert.equal(health({ nextSyncAt: ago(19) }).alert, false);
assert.equal(health({ nextSyncAt: ago(20) }).state, "overdue");
assert.equal(health({ startsAt: ago(-60) }).state, "scheduled");
assert.equal(health({ nextSyncAt: ago(-30), lastSyncError: "fixture provider issue", syncFailures: 2 }).state, "needs-review", "Backoff must not be labelled a scheduler outage");
assert.equal(health({ syncLeaseUntil: ago(-1) }).state, "running");
assert.equal(health({ syncLeaseUntil: ago(1) }).state, "overdue", "An expired lease must not hide a stuck worker");
assert.equal(health({ startsAt: ago(18 * 60 + 1) }).state, "expired");
assert.equal(health({ syncEnabled: false, lastSyncError: "fixture paused" }).state, "paused");
assert.equal(health({ syncEnabled: false }).state, "disabled");
assert.equal(health({ nextSyncAt: null }).state, "unscheduled");
assert.equal(health({ syncFinishedAt: ago(120), nextSyncAt: ago(-600) }).state, "reconciliation");
assert.equal(health({ slug: "ufc-test" }).state, "inactive");

type Deps = Parameters<typeof dispatchResultsCron>[1];
function fixture(patch: Partial<Deps> = {}) {
  const logs: Record<string, unknown>[] = [];
  const calls = { reads: 0, sync: 0, prepare: 0, schedule: 0, scores: 0 };
  const deps: Deps = {
    secret: "fixture-secret", providerConfigured: true, preparationEnabled: true,
    needsDatabase: async () => true,
    findDueEvents: async () => { calls.reads++; return [{ id: "fixture-event" }]; },
    sync: async (eventId) => { calls.sync++; return { eventId, state: "synced", changed: true }; },
    invalidateSchedule: () => { calls.schedule++; }, invalidateScores: () => { calls.scores++; },
    prepare: async () => { calls.prepare++; return { state: "idle" }; },
    log: (entry) => logs.push(entry), ...patch,
  };
  const run = (authorization = "Bearer fixture-secret") => dispatchResultsCron(new Request("https://fixture.invalid/api/cron/results", { headers: { authorization } }), deps);
  return { deps, logs, calls, run };
}
let f = fixture();
let response = await f.run("Bearer bad-token");
assert.equal(response.status, 401); assert.equal(f.calls.reads, 0); assert.equal(f.calls.sync, 0);
assert.deepEqual(f.logs.map(log => log.phase), ["received", "unauthorized"]);
assert.ok(!JSON.stringify(f.logs).includes("bad-token"));
f = fixture({ providerConfigured: false });
assert.equal((await f.run()).status, 503); assert.equal(f.calls.reads, 0);
f = fixture({ secret: undefined }); assert.equal((await f.run()).status, 503);
f = fixture({ needsDatabase: async () => false });
response = await f.run(); assert.equal(response.status, 200); assert.equal(f.calls.reads, 0); assert.equal(f.calls.prepare, 0);
f = fixture({ needsDatabase: async () => { throw Error("private-cache-error"); } });
assert.equal((await f.run()).status, 200); assert.equal(f.calls.reads, 1); assert.equal(f.calls.sync, 1);
assert.ok(f.logs.some(log => log.phase === "schedule-cache-failed"));
assert.ok(!JSON.stringify(f.logs).includes("private-cache-error"));
f = fixture({ findDueEvents: async () => { throw Error("postgresql://private-password@host/db"); } });
response = await f.run(); assert.equal(response.status, 503); assert.equal(f.calls.sync, 0);
assert.equal(f.logs.at(-1)?.stage, "due-events");
assert.ok(!JSON.stringify(f.logs).includes("private-password"));
assert.ok(!(await response.text()).includes("private-password"));
f = fixture({ sync: async () => { throw Error("claim database unavailable"); } });
assert.equal((await f.run()).status, 503); assert.equal(f.logs.at(-1)?.stage, "worker");
f = fixture({ sync: async eventId => ({ eventId, state: "failed", changed: false }) });
assert.equal((await f.run()).status, 503); assert.equal(f.calls.schedule, 1); assert.equal(f.calls.scores, 0);
f = fixture({ sync: async eventId => ({ eventId, state: "needs-review", changed: true }) });
response = await f.run(); assert.equal(response.status, 200); assert.equal((await response.json()).state, "needs-review");
f = fixture({ findDueEvents: async () => [] });
assert.equal((await f.run()).status, 200); assert.equal(f.calls.prepare, 1); assert.equal(f.calls.sync, 0);
f = fixture({ findDueEvents: async () => [], prepare: async () => { throw Error("fixture"); } });
response = await f.run(); assert.equal(response.status, 200); assert.equal((await response.json()).preparation.state, "failed");
f = fixture(); response = await f.run();
const body = await response.json();
assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "no-store");
assert.equal(response.headers.get("x-request-id"), body.requestId);
assert.ok(f.logs.every(log => log.requestId === body.requestId));
assert.equal(f.calls.prepare, 0); assert.equal(f.calls.schedule, 1); assert.equal(f.calls.scores, 1);
assert.deepEqual(f.logs.map(log => log.phase), ["received", "authenticated", "due-events", "worker-started", "worker-finished", "completed"]);
// A competing invocation can lose the existing worker lease without failing.
f = fixture({ sync: async eventId => ({ eventId, state: "skipped", changed: false }) });
assert.equal((await f.run()).status, 200); assert.equal(f.calls.scores, 0);
console.log("Passed offline sync health and cron dispatch fixtures: overdue/expired/manual completion, backoff/reconciliation, auth/config, cache fallback, database/claim failure, worker outcomes, idle quota, preparation isolation and request correlation.");

}
main().catch((error) => { console.error(error); process.exitCode = 1; });
