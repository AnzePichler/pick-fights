import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FantasyLineup from "./FantasyLineup";

export const dynamic = "force-dynamic";

export default async function FantasyPage({ searchParams }: {
  searchParams: Promise<{ event?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { event: eventId } = await searchParams;
  const event = await prisma.event.findFirst({
    where: {
      ...(eventId ? { id: eventId } : { isActive: true }),
      slug: { not: "ufc-test" },
      status: { not: "DRAFT" },
    },
    orderBy: { startsAt: "asc" },
    include: {
      fights: {
        orderBy: { order: "asc" },
        include: { fighterA: true, fighterB: true, result: true },
      },
      fantasyLineups: {
        where: { userId: session.user.id },
        include: { choices: true },
      },
    },
  });
  const renderedAt = new Date().getTime();

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-zinc-100 p-6 text-black">
        <section className="mx-auto max-w-5xl">
          {event ? (
            <FantasyLineup key={event.id} event={{ id: event.id, name: event.name, status: event.status, lockAt: event.lockAt.toISOString() }}
              initialNow={renderedAt}
              initialChoices={event.fantasyLineups[0]?.choices ?? []}
              fights={event.fights.map((fight) => ({
                id: fight.id, status: fight.status,
                fighterAId: fight.fighterAId, fighterBId: fight.fighterBId,
                fighterAIsUnderdog: fight.fighterAIsUnderdog, fighterBIsUnderdog: fight.fighterBIsUnderdog,
                result: fight.result ? { status: fight.result.status, winnerFighterId: fight.result.winnerFighterId, method: fight.result.method } : null,
              }))}
              fighters={event.fights.flatMap((fight) => [
                { id: fight.fighterAId, fightId: fight.id, name: fight.fighterA.name, imageUrl: fight.fighterA.imageUrl, opponent: fight.fighterB.name, odds: fight.fighterAOdds, isUnderdog: fight.fighterAIsUnderdog },
                { id: fight.fighterBId, fightId: fight.id, name: fight.fighterB.name, imageUrl: fight.fighterB.imageUrl, opponent: fight.fighterA.name, odds: fight.fighterBOdds, isUnderdog: fight.fighterBIsUnderdog },
              ])} />
          ) : <p className="py-6">No playable event found.</p>}

        </section>
      </main>
    </>
  );
}
