import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import styles from "./preview.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Fighter card preview | PickFights",
  robots: { index: false, follow: false },
};

type HistoryFight = {
  sport: string;
  competition_level: string;
  result: string;
  date: string;
  opponent_name: string;
  method: string | null;
  method_normalized: string | null;
  round: number | null;
  event_title: string;
};

const resultLetters: Record<string, string> = { win: "W", loss: "L", draw: "D", no_contest: "NC" };
const resultLabels: Record<string, string> = { win: "WIN", loss: "LOSS", draw: "DRAW", no_contest: "NC" };

export default async function FighterCardPreview() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") {
    notFound();
  }

  const directory = path.join(process.cwd(), ".local-sandbox/fighter-card");
  const snapshot: { data: HistoryFight[] } = JSON.parse(
    await readFile(path.join(directory, "ufcalendar-holloway-history.json"), "utf8"),
  );
  const verifiedAt = "2026-11-03";
  const completed = snapshot.data.filter((fight) =>
    fight.sport === "mma" && fight.competition_level === "pro" &&
    ["win", "loss", "draw", "no_contest"].includes(fight.result) && fight.date <= verifiedAt,
  ).sort((first, second) => second.date.localeCompare(first.date));
  const recent = completed.slice(0, 5);
  const wins = completed.filter((fight) => fight.result === "win").length;
  const losses = completed.filter((fight) => fight.result === "loss");
  const draws = completed.filter((fight) => fight.result === "draw").length;
  const noContests = completed.filter((fight) => fight.result === "no_contest").length;
  const groups = [
    { label: "KO / TKO", className: styles.knockout, matches: (method: string) => method === "ko_tko" },
    { label: "Submission", className: styles.submission, matches: (method: string) => method === "submission" },
    { label: "Decision", className: styles.decision, matches: (method: string) => method === "decision" || method.startsWith("decision_") },
    { label: "Other / unknown", className: styles.other, matches: (method: string) => !["ko_tko", "submission", "decision"].includes(method) && !method.startsWith("decision_") },
  ].map((group) => ({ ...group, count: losses.filter((fight) => group.matches(fight.method_normalized ?? "")).length }))
    .filter((group) => group.count > 0 || group.label !== "Other / unknown");
  const percent = (count: number) => losses.length ? (count / losses.length * 100).toFixed(1) : "0.0";
  const date = (value: string) => new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.navigation}>
          <a href="/picks" className={styles.brand}>Pick<span>Fights</span><span className={styles.brandDot}>.</span></a>
          <span className={styles.localBadge}>LOCAL PREVIEW</span>
        </header>
        <div className={styles.introduction}>
          <p className={styles.eyebrow}>KNOW YOUR PICK</p>
          <h1>A little context.<br />A better pick.</h1>
          <p>Recent form and the numbers behind the losses.</p>
        </div>

        <article className={styles.card} aria-label="Max Holloway fighter card">
          <header className={styles.fighterHeader}>
            <div className={styles.avatar} aria-hidden="true">MH</div>
            <div className={styles.identity}>
              <p className={styles.nickname}>“BLESSED”</p>
              <h2>Max Holloway</h2>
              <p className={styles.country}>United States <span>·</span> Pro MMA career</p>
            </div>
            <div className={styles.record}><strong>{wins}<span>–</span>{losses.length}<span>–</span>{draws}</strong><span>W – L – D{noContests ? ` · ${noContests} NC` : ""}</span></div>
          </header>

          <section className={styles.formSection} aria-labelledby="recent-title">
            <div className={styles.sectionHeading}><h3 id="recent-title">Last 5 fights</h3><span>Newest first</span></div>
            <div className={styles.formSummary}>
              <div className={styles.formBadges} aria-label="Recent results, newest first">
                {recent.map((fight) => <span key={`${fight.date}-${fight.opponent_name}`} className={`${styles.formBadge} ${fight.result === "win" ? styles.win : fight.result === "loss" ? styles.loss : styles.neutral}`} title={`${fight.result} vs ${fight.opponent_name}`}>{resultLetters[fight.result]}</span>)}
              </div>
              <span className={styles.formRecord}>{recent.filter((fight) => fight.result === "win").length} wins <span>/</span> {recent.filter((fight) => fight.result === "loss").length} losses</span>
            </div>
            <ol className={styles.history}>
              {recent.map((fight) => (
                <li key={`${fight.date}-${fight.opponent_name}`}>
                  <span className={`${styles.resultLabel} ${fight.result === "win" ? styles.win : fight.result === "loss" ? styles.loss : styles.neutral}`}>{resultLabels[fight.result]}</span>
                  <div className={styles.opponent}><strong>{fight.opponent_name}</strong><span>{fight.event_title}</span></div>
                  <div className={styles.fightMeta}><strong>{fight.method_normalized?.startsWith("decision") ? "Decision" : fight.method ?? "Unknown"}{fight.round ? ` · R${fight.round}` : ""}</strong><time dateTime={fight.date}>{date(fight.date)}</time></div>
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.lossSection} aria-labelledby="loss-title">
            <div className={styles.sectionHeading}><h3 id="loss-title">Losses by method</h3><span>All {losses.length} career losses</span></div>
            {losses.length ? <>
              <div className={styles.stackedBar} role="img" aria-label={groups.map((group) => `${group.label}: ${group.count} losses, ${percent(group.count)} percent`).join("; ")}>
                {groups.filter((group) => group.count > 0).map((group) => <span key={group.label} className={group.className} style={{ width: `${percent(group.count)}%` }} />)}
              </div>
              <div className={styles.lossGrid}>
                {groups.map((group) => <div key={group.label}><div className={styles.methodLabel}><i className={group.className} />{group.label}</div><strong>{percent(group.count)}<span>%</span></strong><p>{group.count} of {losses.length} losses</p></div>)}
              </div>
            </> : <p>No career losses.</p>}
          </section>

          <footer className={styles.cardFooter}><span className={styles.sourceDot} />UFCalendar snapshot<span className={styles.footerDate}>Verified 3 Nov 2026</span></footer>
        </article>

        <details className={styles.provenance}>
          <summary>About these numbers <span>+</span></summary>
          <p>One real UFCalendar history request; no database changes. Only completed professional MMA bouts through 3 November 2026 are included. Amateur bouts, other sports, cancellations and unknown outcomes are excluded.</p>
          <p>Percentages use all career losses, not all fights or just the last five. Unknown loss methods stay in the denominator. Dates are returned by UFCalendar and may differ from the event’s local calendar date.</p>
          <p>The 28–9 record, five latest opponents/outcomes and 1 KO/TKO, 1 submission and 7 decision losses were cross-checked against <a href="https://www.sherdog.com/fighter/Max-Holloway-38671" target="_blank" rel="noreferrer">Sherdog</a>. This is a local snapshot, not a live data feed.</p>
        </details>
      </div>
    </main>
  );
}
