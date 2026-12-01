import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prepareNextEvent } from "@/lib/event-preparation";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  if (!process.env.UFCALENDAR_API_KEY) {
    return NextResponse.json({ error: "The event provider is not configured." }, { status: 503 });
  }
  try {
    return NextResponse.json(await prepareNextEvent());
  } catch {
    return NextResponse.json({ error: "Could not run the import. Check the import queue before trying again." }, { status: 500 });
  }
}
