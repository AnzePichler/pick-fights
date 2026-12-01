import { scoreFantasyChoice } from "./fantasy";
import { leaderboardEventFilter, seasonFor, type Scope } from "./seasons";
import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";

export type LeaderboardRow = {
  userId: string;
  position: number;
  name: string;
  username: string;
  imageUrl: string | null;
  correct: number;
  totalPicked: number;
  correctPercentage: number;
  points: number;
};

// Derive the denominator from current results, including historical scores
// computed before cancelled fights were excluded. No backfill is required.
async function withEligiblePickTotals<T extends { userId: string; eventId: string; correct: number; totalPicked: number; correctPercentage: number }>(scores: T[]): Promise<T[]> {
  if (!scores.length) return scores;
  const submissions = await prisma.pickSubmission.findMany({
    where: { OR: scores.map(({ userId, eventId }) => ({ userId, eventId })) },
    select: { userId: true, eventId: true, choices: { select: { fight: { select: { result: { select: { status: true } } } } } } },
  });
  const totals = new Map(submissions.map((submission) => [
    `${submission.userId}:${submission.eventId}`,
    submission.choices.filter((choice) => choice.fight.result?.status !== "CANCELLED").length,
  ]));
  return scores.map((score) => {
    const totalPicked = totals.get(`${score.userId}:${score.eventId}`) ?? 0;
    return { ...score, totalPicked, correctPercentage: totalPicked ? Math.round(score.correct / totalPicked * 1000) / 10 : 0 };
  });
}

export const getLeaderboardEvent = unstable_cache(
  async () => {
    const [activeEvent, lastCompletedEvent] = await Promise.all([
      prisma.event.findFirst({
        where: {
          isActive: true,
          slug: { not: "ufc-test" },
          status: { in: ["OPEN", "LOCKED"] },
        },
        select: {
          id: true,
          name: true,
          status: true,
          fights: {
            where: { result: { is: { status: { not: "PENDING" } } } },
            take: 1,
            select: { id: true },
          },
        },
      }),
      prisma.event.findFirst({
        where: { slug: { not: "ufc-test" }, status: "COMPLETED" },
        orderBy: { startsAt: "desc" },
        select: { id: true, name: true, status: true },
      }),
    ]);

    const selectedEvent = activeEvent?.fights.length
      ? activeEvent
      : (lastCompletedEvent ?? activeEvent);

    return selectedEvent
      ? {
          id: selectedEvent.id,
          name: selectedEvent.name,
          status: selectedEvent.status,
        }
      : null;
  },
  ["leaderboard-event"],
  { revalidate: 30, tags: ["leaderboards"] },
);

export const getEventLeaderboardRows = unstable_cache(
  async (eventId: string): Promise<LeaderboardRow[]> => {
    const scores = await prisma.userEventScore.findMany({
      where: {
        eventId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            imageUrl: true,
          },
        },
      },
      orderBy: [
        {
          points: "desc",
        },
        {
          correct: "desc",
        },
        {
          correctPercentage: "desc",
        },
      ],
    });

    return (await withEligiblePickTotals(scores)).sort((a, b) => b.points - a.points || b.correct - a.correct || b.correctPercentage - a.correctPercentage).map((score, index) => ({
      userId: score.user.id,
      position: index + 1,
      name: score.user.displayName || score.user.username,
      username: score.user.username,
      imageUrl: score.user.imageUrl,
      correct: score.correct,
      totalPicked: score.totalPicked,
      correctPercentage: score.correctPercentage,
      points: score.points,
    }));
  },
  ["event-leaderboard"],
  { revalidate: 30, tags: ["leaderboards"] },
);

export const getAllTimeLeaderboardRows = unstable_cache(
  async (): Promise<LeaderboardRow[]> => {
    const scores = await withEligiblePickTotals(await prisma.userEventScore.findMany({
      where: {
        event: {
          slug: {
            not: "ufc-test",
          },
          status: "COMPLETED",
        },
      },
    }));
    const grouped = new Map<string, { userId: string; _sum: { points: number; correct: number; totalPicked: number } }>();
    for (const score of scores) {
      const row = grouped.get(score.userId) ?? { userId: score.userId, _sum: { points: 0, correct: 0, totalPicked: 0 } };
      row._sum.points += score.points;
      row._sum.correct += score.correct;
      row._sum.totalPicked += score.totalPicked;
      grouped.set(score.userId, row);
    }
    const totals = [...grouped.values()];

    const users = await prisma.user.findMany({
      where: {
        id: {
          in: totals.map((row) => row.userId),
        },
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        imageUrl: true,
      },
    });

    const userById = new Map(users.map((user) => [user.id, user]));

    const rows = totals.map((row) => {
      const user = userById.get(row.userId);

      const points = row._sum.points || 0;
      const correct = row._sum.correct || 0;
      const totalPicked = row._sum.totalPicked || 0;

      return {
        userId: row.userId,
        position: 0,
        name: user?.displayName || user?.username || "Unknown",
        username: user?.username || "unknown",
        imageUrl: user?.imageUrl || null,
        points,
        correct,
        totalPicked,
        correctPercentage:
          totalPicked === 0 ? 0 : Math.round((correct / totalPicked) * 1000) / 10,
      };
    });

    return rows
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.correct !== a.correct) return b.correct - a.correct;
        if (b.correctPercentage !== a.correctPercentage) {
          return b.correctPercentage - a.correctPercentage;
        }

        return a.name.localeCompare(b.name);
      })
      .map((row, index) => ({
        ...row,
        position: index + 1,
      }));
  },
  ["alltime-leaderboard"],
  { revalidate: 30, tags: ["leaderboards"] },
);

async function loadScopedLeaderboardRows(
  mode: "picks" | "fantasy", scope: Scope, season: string, eventId?: string,
): Promise<LeaderboardRow[]> {
  const event = leaderboardEventFilter(scope, season, eventId);
  const user = { id: true, username: true, displayName: true, imageUrl: true } as const;
  const entries = mode === "picks"
    ? await withEligiblePickTotals(await prisma.userEventScore.findMany({ where: { event }, include: { user: { select: user } } }))
    : (await prisma.fantasyLineup.findMany({
        where: { event }, include: { user: { select: user }, choices: { include: { fight: { include: { result: true } } } } },
      })).map((lineup) => {
        const scores = lineup.choices.filter((choice) => choice.fight.result?.status !== "CANCELLED").map((choice) => scoreFantasyChoice(choice, choice.fight));
        return { user: lineup.user, points: scores.reduce<number>((sum, score) => sum + (score ?? 0), 0),
          correct: scores.filter((score) => score !== null && score > 0).length, totalPicked: scores.length };
      });
  const totals = new Map<string, LeaderboardRow>();
  for (const entry of entries) {
    const row = totals.get(entry.user.id) ?? {
      userId: entry.user.id, position: 0, name: entry.user.displayName || entry.user.username,
      username: entry.user.username, imageUrl: entry.user.imageUrl,
      correct: 0, totalPicked: 0, correctPercentage: 0, points: 0,
    };
    row.points += entry.points;
    row.correct += entry.correct;
    row.totalPicked += entry.totalPicked;
    totals.set(row.userId, row);
  }
  return [...totals.values()].map((row) => ({ ...row,
    correctPercentage: row.totalPicked ? Math.round(row.correct / row.totalPicked * 1000) / 10 : 0,
  })).sort((a, b) => b.points - a.points || b.correct - a.correct ||
    b.correctPercentage - a.correctPercentage || a.username.localeCompare(b.username))
    .map((row, index) => ({ ...row, position: index + 1 }));
}

// Only completed-event scopes are shared. Open event lineups can change without
// invalidating this tag, so event rankings retain their immediate read behavior.
const getCompletedLeaderboardRows = unstable_cache(
  loadScopedLeaderboardRows,
  ["scoped-completed-leaderboard-v2"],
  { revalidate: 30, tags: ["leaderboards"] },
);

export function getScopedLeaderboardRows(
  mode: "picks" | "fantasy", scope: Scope, season: string, eventId?: string,
): Promise<LeaderboardRow[]> {
  if (scope === "event") {
    return loadScopedLeaderboardRows(mode, scope, season, eventId);
  }
  // Resolve the quarter before entering the cache, and omit irrelevant event IDs
  // and season values so equivalent requests share a single entry.
  return getCompletedLeaderboardRows(
    mode, scope, scope === "season" ? seasonFor(season).key : "",
  );
}
