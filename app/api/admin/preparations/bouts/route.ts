import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { z } from "zod";
import { addProviderBouts, previewProviderBouts } from "@/lib/add-provider-bouts";
import { ProviderError } from "@/lib/ufcalendar";

export const runtime = "nodejs";
export const maxDuration = 60;
function failure(error: unknown) {
  const message = error instanceof z.ZodError ? error.issues[0]?.message :
    error instanceof Error && (error.constructor === Error || error instanceof ProviderError) ? error.message : "Could not review these bouts safely. Reload and try again.";
  return NextResponse.json({ error: message }, { status: 400 });
}
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const params = new URL(request.url).searchParams;
    const input = z.object({ preparationId: z.string().min(1), version: z.coerce.number().int().nonnegative() }).parse({ preparationId: params.get("preparationId"), version: params.get("version") ?? undefined });
    return NextResponse.json(await previewProviderBouts(input.preparationId, input.version), { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try { return NextResponse.json(await addProviderBouts(await request.json().catch(() => null), session.user.id)); }
  catch (error) { return failure(error); }
}
