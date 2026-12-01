import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { officialAthleteUrl } from "@/lib/fighter-profile";
import { parseAdminFighterProfile } from "@/lib/admin-fighter-profile";
import { saveAdminFighter } from "@/lib/admin-fighters";
import { ResultError } from "@/lib/results";
import { ProviderError } from "@/lib/ufcalendar";
import { z } from "zod";
import { load } from "cheerio";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const eventId = new URL(request.url).searchParams.get("eventId") ?? "";
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, status: true, startsAt: true, fights: { where: { status: "ACTIVE" }, orderBy: { order: "asc" }, include: { fighterA: true, fighterB: true } } } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json(event, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const input = await request.json();
    if (input.action === "preview") {
      const preview = z.object({ name: z.string().trim().max(160).optional(), url: z.string().max(2000) }).parse(input);
      const url = officialAthleteUrl(preview.url);
      const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (!response.ok) throw new ResultError(`UFC returned HTTP ${response.status}. You can enter the details manually.`);
      const html = await response.text();
      if (html.length > 3_000_000) throw new ResultError("Athlete page is too large.");
      const name = load(html)(".hero-profile__name").first().text().replace(/\s+/g, " ").trim();
      if (!name) throw new ResultError("UFC athlete name is missing. Enter the details manually.");
      return NextResponse.json({ profile: { ...parseAdminFighterProfile(html, preview.name || name), name }, profileUrl: url });
    }
    const result = await saveAdminFighter(input, session.user.id);
    revalidateTag("leaderboards", { expire: 0 });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues.map((issue) => issue.message).join(" ") : error instanceof ResultError || error instanceof ProviderError ? error.message : "Could not save or import fighter details. Check the UFC URL, fighter name and field values, then reload if the card changed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
