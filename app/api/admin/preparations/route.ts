import { CRON_WAKE_TAG } from "@/lib/cron-wake";
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { approvalSchema, approvePreparedEvent } from "@/lib/approve-event";
import { ProviderError } from "@/lib/ufcalendar";
import { draftReviewSchema } from "@/lib/preparation-review-schema";
import { savePreparedEventDraft } from "@/lib/preparation-review";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = draftReviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the draft fields." }, { status: 400 });
  try {
    return NextResponse.json(await savePreparedEventDraft(parsed.data, session.user.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.constructor === Error ? error.message : "Could not save this draft safely." }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = z.object({ preparationId: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a preparation to refresh." }, { status: 400 });
  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(817261)`;
      const preparation = await transaction.eventPreparation.findUniqueOrThrow({ where: { id: parsed.data.preparationId } });
      await transaction.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${preparation.sourceEventId} FOR UPDATE`;
      if (preparation.state === "APPROVED" || (preparation.leaseUntil && preparation.leaseUntil > new Date())) throw new Error("The import is running or already approved.");
      const source = await transaction.event.findUniqueOrThrow({ where: { id: preparation.sourceEventId } });
      if (!source.isActive || source.status !== "COMPLETED") throw new Error("Only the current completed event can prepare a successor.");
      if (preparation.draftEventId) {
        const draft = await transaction.event.findUniqueOrThrow({ where: { id: preparation.draftEventId }, include: {
          fights: { include: { result: true, _count: { select: { resultChanges: true } } } },
          _count: { select: { submissions: true, fantasyLineups: true } },
        } });
        if (draft.status !== "DRAFT" || draft.isActive || draft._count.submissions || draft._count.fantasyLineups ||
            draft.fights.some((fight) => fight._count.resultChanges || (fight.result && (fight.result.status !== "PENDING" || fight.result.source === "MANUAL")))) {
          throw new Error("This draft has entries, protected results or was published. It cannot be recreated.");
        }
        await transaction.event.delete({ where: { id: draft.id } });
      }
      await transaction.eventPreparation.update({ where: { id: preparation.id }, data: {
        state: "PENDING", attempts: 0, nextAttemptAt: new Date(), leaseUntil: null, leaseToken: null,
        draftEventId: null, lastError: null,
      } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.constructor === Error ? error.message : "Could not refresh this draft safely." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = approvalSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Review every mapping, odds value and deadline, then confirm approval." }, { status: 400 });
  try {
    const result = await approvePreparedEvent(parsed.data, session.user.id);
    revalidateTag(CRON_WAKE_TAG, { expire: 0 });
    revalidateTag("leaderboards", { expire: 0 });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ProviderError || (error instanceof Error && error.constructor === Error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Event approval failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Could not approve this event. Nothing was published; review the draft and try again." }, { status: 400 });
  }
}
