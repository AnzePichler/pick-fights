import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { syncEvent } from "@/lib/result-sync";
import { CRON_WAKE_TAG, cronNeedsDatabase } from "@/lib/cron-wake";
import { prepareNextEvent } from "@/lib/event-preparation";
import { dispatchResultsCron } from "@/lib/results-cron";

export const runtime = "nodejs";
export const maxDuration = 60;

async function dispatch(request: Request) {
  return dispatchResultsCron(request, {
    secret: process.env.CRON_SECRET,
    providerConfigured: Boolean(process.env.UFCALENDAR_API_KEY),
    preparationEnabled: process.env.EVENT_PREPARATION_ENABLED === "true",
    needsDatabase: cronNeedsDatabase,
    findDueEvents: (now) => prisma.event.findMany({
      where: { syncEnabled: true, slug: { not: "ufc-test" }, startsAt: { lte: now }, nextSyncAt: { lte: now }, OR: [{ syncLeaseUntil: null }, { syncLeaseUntil: { lte: now } }] },
      select: { id: true }, orderBy: { nextSyncAt: "asc" }, take: 1,
    }),
    sync: syncEvent,
    invalidateSchedule: () => revalidateTag(CRON_WAKE_TAG, { expire: 0 }),
    invalidateScores: () => revalidateTag("leaderboards", { expire: 0 }),
    prepare: prepareNextEvent,
    log: (entry) => console.info(JSON.stringify(entry)),
  });
}

export const GET = dispatch;
export const POST = dispatch;
