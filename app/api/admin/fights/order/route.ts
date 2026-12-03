import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ResultError, withEventLock } from "@/lib/results";

const ids = z.array(z.string().min(1)).min(1).max(100);
const schema = z.object({ eventId: z.string().min(1), fightIds: ids, previousFightIds: ids });

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid fight order." }, { status: 400 });
    const { eventId, fightIds, previousFightIds } = parsed.data;
    await withEventLock(prisma, eventId, async (transaction) => {
      const fights = await transaction.fight.findMany({ where: { eventId }, orderBy: { order: "asc" }, select: { id: true, order: true } });
      if (fights.length !== fightIds.length || new Set(fightIds).size !== fightIds.length || fights.some((fight) => !fightIds.includes(fight.id))) {
        throw new ResultError("Include every event fight exactly once.");
      }
      if (previousFightIds.length !== fights.length || fights.some((fight, index) => fight.id !== previousFightIds[index])) {
        throw new ResultError("The fight card changed. Reload before reordering.");
      }
      // Vacate all existing positions before assigning the final order, preserving
      // the immediate unique constraint on (eventId, order) throughout the swap.
      const temporaryStart = Math.min(0, ...fights.map((fight) => fight.order)) - fights.length;
      for (const [index, fight] of fights.entries()) {
        await transaction.fight.update({ where: { id: fight.id }, data: { order: temporaryStart + index } });
      }
      for (const [index, id] of fightIds.entries()) {
        await transaction.fight.update({ where: { id }, data: { order: index + 1 } });
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ResultError) return NextResponse.json({ error: error.message }, { status: 409 });
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    console.error("Failed to reorder fights", error);
    return NextResponse.json({ error: "Failed to save fight order." }, { status: 500 });
  }
}
