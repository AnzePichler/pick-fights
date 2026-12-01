// app/leaderboard/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getScopedLeaderboardRows, getLeaderboardEvent, type LeaderboardRow } from "@/lib/leaderboards";
import { seasonFor, type Scope } from "@/lib/seasons";
import Navbar from "@/components/Navbar";
import styles from "./leaderboard.module.css";

export const dynamic = "force-dynamic";



type PageProps = {
  searchParams?: Promise<{
    scope?: string;
    mode?: string;
    season?: string;
    demo?: string;
  }>;
};

function getUserPicksHref(username: string) {
  return `/users/${encodeURIComponent(username)}/picks`;
}

export default async function LeaderboardPage({ searchParams }: PageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const params = await searchParams;
  const demo = params?.demo === "1" && process.env.PICKFIGHTS_LOCAL_SANDBOX === "1" && process.env.NODE_ENV !== "production";
  const scope: Scope = params?.scope === "alltime" || params?.scope === "event" ? params.scope : "season";
  const mode = params?.mode === "fantasy" ? "fantasy" : "picks";
  const season = seasonFor(params?.season);
  const href = (changes: { mode?: string; scope?: string; season?: string }) => `/leaderboard?${new URLSearchParams({ mode, scope, season: season.key, ...(demo ? { demo: "1" } : {}), ...changes })}`;
  const control = "flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900";
  const selected = " bg-black text-white shadow-sm hover:bg-neutral-800";
  const idle = " text-neutral-500 hover:bg-white hover:text-neutral-900";
  const leaderboardEvent = demo ? { id: "demo", name: "UFC · Demo fight night" } : await getLeaderboardEvent();
  const rows = demo ? demoRows(session.user.id, scope, mode) : await getScopedLeaderboardRows(mode, scope, season.key, leaderboardEvent?.id);

  return (
    <>
      <Navbar />

      <main className={`min-h-screen bg-zinc-100 p-4 sm:p-6 text-black ${styles.board}`}>
        <section className="mx-auto w-full max-w-[820px]">
          {demo && <p className="mb-4 rounded-xl bg-amber-100 p-3 text-sm font-semibold text-amber-950">Local preview · fictional players and scores. No saved data changed.</p>}
          <header className={styles.filters}>
            <nav aria-label="Leaderboard game" className={styles.gameFilters}>
              {(["picks", "fantasy"] as const).map((game) => <Link key={game} href={href({ mode: game })} aria-current={mode === game ? "page" : undefined} className={control + (mode === game ? selected : idle)}>{game === "picks" ? "Picks" : "Fantasy"}</Link>)}
            </nav>
            <nav aria-label="Leaderboard period" className={styles.periodFilters}>
              {([["event", "Event"], ["season", "Season"], ["alltime", "All time"]] as const).map(([period, label]) => <Link key={period} href={href({ scope: period })} aria-current={scope === period ? "page" : undefined} className={control + " px-2" + (scope === period ? selected : idle)}>{label}</Link>)}
            </nav>
          </header>
          {scope === "event" && <p className="mb-4 text-sm font-semibold text-neutral-500">{leaderboardEvent?.name ?? "No event selected."}</p>}

          {rows.length > 0 && (
            <>
              <LeaderboardTable rows={rows} userId={session.user.id} />
            </>
          )}

          {rows.length === 0 && (
            <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
              <h2 className="text-2xl font-black">No leaderboard yet.</h2>
              <p className="mt-2 text-sm font-semibold text-neutral-500">No scored entries for this game and period yet.</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function LeaderboardTable({ rows, userId }: { rows: LeaderboardRow[]; userId: string }) {
  if (rows.length === 0) {
    return null;
  }

  const bestAccuracy = Math.max(...rows.map((row) => row.correctPercentage));

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-400">
              <th className="w-24 px-6 py-4 font-black">Position</th>
              <th className="px-6 py-4 font-black">Player</th>
              <th className="px-6 py-4 text-center font-black">Correct / total</th>
              <th className="px-6 py-4 text-center font-black">Accuracy</th>
              <th className="px-6 py-4 text-right font-black">Points</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr
                key={row.userId}
                className={row.userId === userId ? styles.mine : undefined}
              >
                <td className="px-6 py-5">
                  <PositionBadge position={row.position} />
                </td>

                <td className="px-6 py-5">
                  <Link
                    href={getUserPicksHref(row.username)}
                    className="group flex w-fit items-center gap-4 rounded-2xl transition hover:opacity-80"
                  >
                    <Avatar imageUrl={row.imageUrl} name={row.name} />

                    <div>
                      <div className="text-lg font-black text-neutral-800 transition group-hover:text-[#2b7fff]">
                        {row.name}{row.userId === userId && <span className={styles.you}>You</span>}
                      </div>

                    </div>
                  </Link>
                </td>

                <td className="px-6 py-5 text-center">
                  <span className="text-lg font-black text-neutral-800">
                    {row.correct}
                  </span>

                  <span className="text-sm font-bold text-neutral-400">
                    {" "}
                    / {row.totalPicked}
                  </span>
                </td>

                <td className={`px-6 py-5 text-center ${row.correctPercentage === bestAccuracy ? styles.bestAccuracy : ""}`}>
                  <span className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-black text-neutral-700">
                    {row.correctPercentage}%
                  </span>
                </td>

                <td className="px-6 py-5 text-right">
                  <span className="text-2xl font-black text-[#2b7fff]">
                    {row.points}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PositionBadge({ position }: { position: number }) {
  return <span aria-label={`Rank ${position}`} className={`${styles.rank} ${position <= 3 ? styles[`rank${position}`] : ""}`}>{position}</span>;
}

function Avatar({ imageUrl, name }: { imageUrl: string | null; name: string }) {
  if (imageUrl) {
    return (
      <span className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-neutral-200 md:h-14 md:w-14">
        <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neutral-300 text-sm font-black text-neutral-700 md:h-14 md:w-14 md:text-base">
      {getInitials(name)}
    </span>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function demoRows(userId: string, scope: Scope, mode: string): LeaderboardRow[] {
  const names = ["Maya Chen", "Luka Novak", "Alex Rivera", "Sara Stone", "Theo Brooks", "Nina Kovač", "Sam Taylor", "Eva Silva", "Noah Kim", "Zoe Martin", "Leo Rossi", "Ava Wilson", "Ben Carter", "Mila Petrović", "Max Reed", "Ivy Park", "You", "Omar Ali", "Ella Scott", "Kai Morgan", "Ruby Evans", "Finn Walsh", "Isla King", "Hugo Costa"];
  const scale = scope === "alltime" ? 18 : scope === "season" ? 5 : 1;
  return names.map((name, index) => {
    const totalPicked = (mode === "fantasy" ? 5 : 12) * scale;
    const correct = Math.max(0, Math.floor(totalPicked * (0.87 - index * 0.021)));
    return { userId: index === 16 ? userId : `demo-${index}`, position: index + 1,
      name, username: index === 16 ? "your_demo_team" : name.toLowerCase().replace(/\s+/g, "_"),
      imageUrl: null, correct, totalPicked, correctPercentage: Math.round(correct / totalPicked * 1000) / 10,
      points: (mode === "fantasy" ? 300 - Math.floor(index / 2) * 20 : 980 - Math.floor(index / 2) * 55) * scale };
  });
}
