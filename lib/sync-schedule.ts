// The scheduler may run more frequently; only due events contact the provider.
// Bound configuration to protect both quota and result freshness.
export function syncIntervalMs(value = process.env.UFCALENDAR_POLL_MINUTES) {
  const minutes = Number(value ?? 12);
  return (Number.isInteger(minutes) && minutes >= 6 && minutes <= 60 ? minutes : 12) * 60_000;
}

export function nextSyncSlot(intervalMs: number, now = new Date()) {
  return new Date((Math.floor(now.getTime() / intervalMs) + 1) * intervalMs);
}
