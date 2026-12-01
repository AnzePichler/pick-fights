import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getSyncHealth } from "@/lib/sync-health";

export async function GET(request: Request) {
  const session = await auth();
  const headers = { "Cache-Control": "no-store" };
  if (!session?.user?.id || session.user.role !== "ADMIN") return Response.json({ error: "Admin access required." }, { status: 403, headers });
  try {
    const id = new URL(request.url).searchParams.get("eventId") ?? "";
    const event = await prisma.event.findUnique({ where: { id }, select: {
      slug: true, status: true, startsAt: true, syncEnabled: true, nextSyncAt: true,
      lastSyncAt: true, lastSyncError: true, syncFailures: true, syncFinishedAt: true, syncLeaseUntil: true,
    } });
    if (!event || event.slug === "ufc-test") return Response.json({ error: "Live event not found." }, { status: 404, headers });
    return Response.json({ health: getSyncHealth(event), checkedAt: new Date().toISOString() }, { headers });
  } catch {
    return Response.json({ error: "Unable to check sync health. Check database availability and server logs." }, { status: 503, headers });
  }
}
