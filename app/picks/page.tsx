// app/picks/page.tsx
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import FightAccordion from "@/components/picks/FightAccordion";
import Navbar from "@/components/Navbar";
import mobileStyles from "@/components/picks/mobile-picks.module.css";
import type { PickDraft } from "@/types/types";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    view?: string;
  }>;
};

export type CommunityPickUser = {
  id: string;
  name: string;
  imageUrl: string | null;
  isYou: boolean;
  method: "KO_TKO" | "SUBMISSION" | "DECISION" | null;
  round: number | null;
};

export type FightCommunityPicks = {
  fighterA: CommunityPickUser[];
  fighterB: CommunityPickUser[];
};

export default async function PicksPage({ searchParams }: PageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const params = await searchParams;
  const requestedView = params?.view === "others" ? "others" : "mine";

  const fighterSelect = {
    id: true,
    name: true,
    record: true,
    imageUrl: true,
    country: true,
    countryFlagUrl: true,
    ranking: true,
    age: true,
    height: true,
    reach: true,
    winsByKo: true,
    winsBySub: true,
    winsByDec: true,
  } as const;

  const event = await prisma.event.findFirst({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      status: true,
      lockAt: true,
      fights: {
        where: {
          status: "ACTIVE",
        },
        select: {
          id: true,
          order: true,
          isTitleFight: true,
          weightClass: true,
          fighterAOdds: true,
          fighterBOdds: true,
          fighterA: {
            select: fighterSelect,
          },
          fighterB: {
            select: fighterSelect,
          },
          result: {
            select: {
              status: true,
              winnerFighterId: true,
              method: true,
              round: true,
            },
          },
        },
        orderBy: {
          order: "asc",
        },
      },
    },
  });

  if (!event) {
    return (
      <>
        <Navbar />

        <main className="min-h-screen bg-zinc-100 p-6 text-black">
          <section className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-sm">
            <h1 className="text-3xl font-black">No active event yet.</h1>
            <p className="mt-2 text-neutral-500">
              Once an event is active, picks will show up here.
            </p>
          </section>
        </main>
      </>
    );
  }

  const existingSubmission = await prisma.pickSubmission.findUnique({
    where: {
      userId_eventId: {
        userId: session.user.id,
        eventId: event.id,
      },
    },
    include: {
      choices: true,
    },
  });

  const initialPicks: Record<string, PickDraft> = {};

  if (existingSubmission) {
    for (const choice of existingSubmission.choices) {
      initialPicks[choice.fightId] = {
        fighterId: choice.pickedFighterId,
        method: choice.pickedMethod ?? undefined,
        round: choice.pickedRound ?? undefined,
      };
    }
  }

  const activeFightIds = new Set(event.fights.map((fight) => fight.id));

  const activeInitialPicks: Record<string, PickDraft> = {};

  for (const [fightId, pick] of Object.entries(initialPicks)) {
    if (activeFightIds.has(fightId)) {
      activeInitialPicks[fightId] = pick;
    }
  }

  const missingFightIds = event.fights
    .filter((fight) => !activeInitialPicks[fight.id])
    .map((fight) => fight.id);

  const hasExistingSubmission = Boolean(existingSubmission);
  const allActivePicksMade = missingFightIds.length === 0;

  const now = new Date();

  const picksAreClosedByEvent =
    event.status !== "OPEN" || event.lockAt.getTime() <= now.getTime();

  const picksAreLocked =
    picksAreClosedByEvent || (hasExistingSubmission && allActivePicksMade);

  const canViewOthers = hasExistingSubmission && allActivePicksMade;
  const view = canViewOthers ? requestedView : "mine";

  const editableFightIds = picksAreClosedByEvent
    ? []
    : hasExistingSubmission
      ? missingFightIds
      : event.fights.map((fight) => fight.id);

  const communityPicks: Record<string, FightCommunityPicks> = {};

  if (view === "others") {
    for (const fight of event.fights) {
      communityPicks[fight.id] = {
        fighterA: [],
        fighterB: [],
      };
    }

    const communityChoices = await prisma.pickChoice.findMany({
      where: {
        submission: {
          eventId: event.id,
        },
      },
      select: {
        fightId: true,
        pickedFighterId: true,
        pickedMethod: true,
        pickedRound: true,
        submission: {
          select: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });

    const fightMap = new Map(
      event.fights.map((fight) => [
        fight.id,
        {
          fighterAId: fight.fighterA.id,
          fighterBId: fight.fighterB.id,
        },
      ]),
    );

    for (const choice of communityChoices) {
      const fight = fightMap.get(choice.fightId);
      const bucket = communityPicks[choice.fightId];

      if (!fight || !bucket) {
        continue;
      }

      const user: CommunityPickUser = {
        id: choice.submission.user.id,
        name:
          choice.submission.user.displayName || choice.submission.user.username,
        imageUrl: choice.submission.user.imageUrl,
        isYou: choice.submission.user.id === session.user.id,
        method: choice.pickedMethod,
        round: choice.pickedRound,
      };

      if (choice.pickedFighterId === fight.fighterAId) {
        bucket.fighterA.push(user);
      }

      if (choice.pickedFighterId === fight.fighterBId) {
        bucket.fighterB.push(user);
      }
    }
  }

  return (
    <>
      <Navbar picksView={view} canViewOthers={picksAreLocked && canViewOthers} />

      <main data-picks-page tabIndex={-1} className={`${mobileStyles.page} min-h-screen bg-zinc-100 p-6 text-black`}>
        <section className="mx-auto max-w-5xl pt-6 md:pt-12">
          <FightAccordion
            // Reset drafts only when their identity or authoritative selections change.
            // Result-only refreshes must preserve unfinished local choices.
            key={JSON.stringify([
              session.user.id,
              event.id,
              event.fights.map((fight) => [
                fight.id,
                fight.fighterA.id,
                fight.fighterB.id,
                fight.isTitleFight,
                activeInitialPicks[fight.id] ?? null,
              ]),
            ])}
            eventId={event.id}
            fights={event.fights}
            initialPicks={activeInitialPicks}
            editableFightIds={editableFightIds}
            isLocked={picksAreLocked}
            view={view}
            canViewOthers={canViewOthers}
            communityPicks={communityPicks}
          />
        </section>
      </main>
    </>
  );
}
