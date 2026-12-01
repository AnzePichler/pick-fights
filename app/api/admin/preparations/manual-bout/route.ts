import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { z } from "zod";
import { addManualBout } from "@/lib/add-manual-bout";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try { return NextResponse.json(await addManualBout(await request.json(), session.user.id)); }
  catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : error instanceof Error && error.constructor === Error ? error.message : "Could not add this fight safely. Reload and try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
