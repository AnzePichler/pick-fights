const MINUTE_MS = 60_000;
export const SYNC_OVERDUE_MS = 20 * MINUTE_MS;
export const SYNC_WINDOW_MS = 18 * 60 * MINUTE_MS;

export type SyncHealthEvent = {
  slug: string;
  status: string;
  startsAt: Date;
  syncEnabled: boolean;
  nextSyncAt: Date | null;
  lastSyncAt: Date | null;
  lastSyncError: string | null;
  syncFailures: number;
  syncFinishedAt: Date | null;
  syncLeaseUntil: Date | null;
};

export function getSyncHealth(event: SyncHealthEvent, now = new Date()) {
  const report = (state: string, message: string, alert = false) => ({ state, message, alert });
  if (event.slug === "ufc-test" || event.status === "DRAFT") return report("inactive", "This event is not eligible for live sync.");
  if (!event.syncEnabled) return event.lastSyncError
    ? report("paused", "Automatic results are paused. Review the error and mappings, then confirm mappings to enable sync again.", true)
    : report("disabled", "Automatic results are disabled.");
  if (event.startsAt > now) return report("scheduled", "Automatic results are scheduled for the event start.");
  // A completed local card may have been entered manually. Only syncFinishedAt
  // establishes that the provider worker completed its own reconciliation cycle.
  if (!event.syncFinishedAt && now.getTime() - event.startsAt.getTime() > SYNC_WINDOW_MS) {
    return report("expired", "The 18-hour automatic sync window has expired. Review mappings and use Sync now for a supervised recovery. Manual results stay protected.", true);
  }
  if (!event.nextSyncAt) return report("unscheduled", "Sync is enabled but has no next run scheduled. Review and confirm the mappings.", true);
  if (event.syncLeaseUntil && event.syncLeaseUntil > now) return report("running", "A result sync is currently running.");
  const dueAt = Math.max(event.startsAt.getTime(), event.nextSyncAt.getTime());
  if (now.getTime() - dueAt >= SYNC_OVERDUE_MS) {
    return report("overdue", event.lastSyncAt
      ? "The scheduled result sync is more than 20 minutes overdue. Check cron-job.org history and server logs, or use Sync now."
      : "No completed result sync has been recorded and the first scheduled run is more than 20 minutes overdue. Check cron-job.org history, authentication and server logs, or use Sync now.", true);
  }
  if (event.lastSyncError) return report("needs-review", "The last sync reported a problem. Review the error below; retries follow the scheduled backoff.", true);
  if (event.syncFinishedAt) return report("reconciliation", "The provider card is complete; the final reconciliation is scheduled.");
  return report("waiting", event.lastSyncAt ? "Waiting for the next scheduled result sync." : "Waiting for the first result sync.");
}
