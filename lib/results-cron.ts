import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

type Outcome = { eventId: string; state: string; changed: boolean };
type Dependencies = {
  secret?: string;
  providerConfigured: boolean;
  preparationEnabled: boolean;
  needsDatabase: (now: Date) => Promise<boolean>;
  findDueEvents: (now: Date) => Promise<{ id: string }[]>;
  sync: (id: string) => Promise<Outcome>;
  invalidateSchedule: () => void;
  invalidateScores: () => void;
  prepare: () => Promise<unknown>;
  log: (entry: Record<string, unknown>) => void;
};

// Logs deliberately contain no headers, credentials, provider payloads or raw
// exception messages. Request IDs correlate scheduler responses with server logs.
export async function dispatchResultsCron(request: Request, deps: Dependencies) {
  const requestId = randomUUID();
  const started = Date.now();
  let stage = "authorization";
  const log = (phase: string, details: Record<string, unknown> = {}) => deps.log({
    service: "results-cron", requestId, phase, at: new Date().toISOString(), ...details,
  });
  const respond = (body: Record<string, unknown>, status = 200) => Response.json({ ...body, requestId }, {
    status, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId },
  });
  log("received", { method: request.method });
  if (!deps.secret) {
    log("configuration-missing", { component: "scheduler-secret" });
    return respond({ error: "Result sync is not configured." }, 503);
  }
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${deps.secret}`))) {
    log("unauthorized");
    return respond({ error: "Unauthorized." }, 401);
  }
  log("authenticated");
  if (!deps.providerConfigured) {
    log("configuration-missing", { component: "provider-key" });
    return respond({ error: "Result sync is not configured." }, 503);
  }
  try {
    const now = new Date();
    stage = "schedule";
    let needsDatabase = true;
    try { needsDatabase = await deps.needsDatabase(now); }
    catch { log("schedule-cache-failed", { recovery: "query-due-events" }); }
    if (!needsDatabase) {
      log("idle", { elapsedMs: Date.now() - started });
      return respond({ outcomes: [], state: "idle", reason: "No results due; idle preparation checks run hourly." });
    }
    stage = "due-events";
    const events = await deps.findDueEvents(now);
    log("due-events", { count: events.length });
    const outcomes: Outcome[] = [];
    for (const event of events) {
      stage = "worker";
      log("worker-started", { eventId: event.id });
      const outcome = await deps.sync(event.id);
      outcomes.push(outcome);
      log("worker-finished", outcome);
      stage = "score-cache";
      if (outcome.changed) deps.invalidateScores();
    }
    stage = "schedule-invalidation";
    if (events.length) deps.invalidateSchedule();
    let preparation;
    if (!events.length && deps.preparationEnabled) {
      stage = "preparation";
      try { preparation = await deps.prepare(); }
      catch {
        log("preparation-failed");
        preparation = { state: "failed", message: "Preparation unavailable; result polling remains independent." };
      }
    }
    const failed = outcomes.some((outcome) => outcome.state === "failed");
    const state = failed ? "failed" : outcomes.some((outcome) => outcome.state === "needs-review") ? "needs-review" : "ok";
    log("completed", { state, elapsedMs: Date.now() - started });
    // Provider/worker failures must be visible to scheduler failure notifications.
    return respond({ outcomes, preparation, state }, failed ? 503 : 200);
  } catch {
    log("dispatch-failed", { stage, elapsedMs: Date.now() - started });
    return respond({ error: "Result dispatch failed. Check server logs using the request ID." }, 503);
  }
}
