import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export const CRON_WAKE_TAG = "cron-wake-schedule";
const HOUR_MS = 60 * 60_000;

// A persistent Data Cache entry, shared across serverless invocations. An hourly
// key avoids stale-while-revalidate extending an idle schedule into another hour.
const readSchedule = unstable_cache(async (_hour: number) => {
  void _hour; // Included in the persistent cache key.
  const events = await prisma.event.findMany({
    where: { syncEnabled: true, slug: { not: "ufc-test" }, nextSyncAt: { not: null } },
    select: { startsAt: true, nextSyncAt: true },
  });
  return events.reduce<number | null>((earliest, event) => {
    const due = Math.max(event.startsAt.getTime(), event.nextSyncAt!.getTime());
    return earliest === null ? due : Math.min(earliest, due);
  }, null);
}, ["cron-wake-v1"], { revalidate: 3600, tags: [CRON_WAKE_TAG] });

export function shouldWakeCron(now: Date, nextDue: number | null) {
  // Keep one idle discovery/preparation window per UTC hour. The existing
  // six-minute scheduler reaches this window without changing its schedule.
  return now.getUTCMinutes() < 6 || (nextDue !== null && nextDue <= now.getTime());
}

export async function cronNeedsDatabase(now: Date) {
  const nextDue = await readSchedule(Math.floor(now.getTime() / HOUR_MS));
  return shouldWakeCron(now, nextDue);
}
