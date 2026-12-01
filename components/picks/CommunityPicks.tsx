"use client";

import { getRarityMultiplier } from "@/app/lib/scoring";
import type { PicksFight } from "./types";
import styles from "./community-picks.module.css";

export type CommunityPickUser = {
  id: string;
  name: string;
  imageUrl: string | null;
  isYou: boolean;
  method?: "KO_TKO" | "SUBMISSION" | "DECISION" | null;
  round?: number | null;
};
export type FightCommunityPicks = { fighterA: CommunityPickUser[]; fighterB: CommunityPickUser[] };
type Outcome = "pending" | "winner" | "loser" | "void";
const METHODS = [
  { value: "KO_TKO", label: "KO / TKO" },
  { value: "SUBMISSION", label: "SUB" },
  { value: "DECISION", label: "DEC" },
] as const;

export default function CommunityPicks({ fighterAId, fighterBId, fighterAName, fighterBName, result, picks }: {
  fighterAId: string;
  fighterBId: string;
  fighterAName: string;
  fighterBName: string;
  result?: PicksFight["result"];
  picks?: FightCommunityPicks;
}) {
  const teams = [picks?.fighterA ?? [], picks?.fighterB ?? []];
  const names = [fighterAName, fighterBName];
  const ids = [fighterAId, fighterBId];
  const total = teams[0].length + teams[1].length;
  const firstShare = total ? teams[0].length / total * 100 : 0;
  const shares = [firstShare, total ? 100 - firstShare : 0];
  const roundedFirstShare = Math.round(firstShare);
  const percentage = (index: number) => `${index === 0 ? roundedFirstShare : total ? 100 - roundedFirstShare : 0}%`;
  function outcome(index: number): Outcome {
    if (!result || result.status === "PENDING") return "pending";
    if (result.status !== "WINNER") return "void";
    if (!result.winnerFighterId) return "pending";
    return result.winnerFighterId === ids[index] ? "winner" : "loser";
  }
  const rows: { value: CommunityPickUser["method"]; label: string }[] = [...METHODS];
  if (teams.some((team) => team.some((user) => !user.method))) rows.push({ value: null, label: "Method not selected" });

  return <section className={styles.panel} aria-label={`Community picks: ${fighterAName} vs ${fighterBName}`}>
    {total ? <>
      <div className={styles.score}>{teams.map((team, index) => <div className={styles.team} key={ids[index]} data-side={index} data-outcome={outcome(index)}>
        <div className={styles.teamMeta}><span>{team.length} {team.length === 1 ? "pick" : "picks"}</span>{team.length > 0 && getRarityMultiplier({ winnerPickCount: team.length, totalPickCount: total }) > 1 && <span className={styles.extraPoints} title="10 extra points for a correct winner picked by fewer than 35% of players">+10 if won</span>}{outcome(index) !== "pending" && <span className={styles.outcome} data-outcome={outcome(index)}>{outcomeLabel(outcome(index))}</span>}</div><strong>{percentage(index)}</strong>
      </div>)}</div>
      <div className={styles.split} role="img" aria-label={`${fighterAName}: ${percentage(0)}. ${fighterBName}: ${percentage(1)}.`}>{shares.map((share, index) => <span key={ids[index]} data-side={index} data-outcome={outcome(index)} style={{ width: `${share}%` }} />)}</div>
      <div className={styles.methods}>{rows.map((method) => <section className={styles.method} key={method.value ?? "unspecified"} data-empty={!teams.some((team) => team.some((user) => (user.method ?? null) === method.value))} aria-label={method.label}>
        <h3 className={styles.methodTitle}><span>{method.label}</span></h3>
        {teams.map((team, index) => <PickGroup key={ids[index]} users={team.filter((user) => (user.method ?? null) === method.value)} name={names[index]} method={method.label} side={index} outcome={outcome(index)} result={result} />)}
      </section>)}</div>
    </> : null}
  </section>;
}

function outcomeLabel(outcome: Outcome) {
  return { pending: "Pending", winner: "Won", loser: "Lost", void: "No winner" }[outcome];
}
function formatPrediction(user: CommunityPickUser) {
  if (!user.method) return "Method not selected";
  const method = user.method === "KO_TKO" ? "KO/TKO" : user.method === "SUBMISSION" ? "SUB" : "DEC";
  return `${method}${user.method !== "DECISION" && user.round ? ` · R${user.round}` : ""}`;
}
function PickGroup({ users, name, method, side, outcome, result }: {
  users: CommunityPickUser[];
  name: string;
  method: string;
  side: number;
  outcome: Outcome;
  result?: PicksFight["result"];
}) {
  const sorted = [...users].sort((a, b) => Number(b.isYou) - Number(a.isYou) || a.name.localeCompare(b.name));
  function list(people: CommunityPickUser[]) {
    return <ul className={styles.list}>{people.map((user) => <li key={user.id}><UserPick user={user} fighter={name} side={side} outcome={outcome} result={result} /></li>)}</ul>;
  }
  return <div className={styles.group} data-side={side} data-outcome={outcome} aria-label={`${name} · ${method}`}>
    {users.length ? <>{list(sorted.slice(0, 4))}{sorted.length > 4 && <details className={styles.more}><summary><span className={styles.show}>Show {sorted.length - 4} more</span><span className={styles.hide}>Show fewer</span></summary>{list(sorted.slice(4))}</details>}</> : null}
  </div>;
}
function UserPick({ user, fighter, side, outcome, result }: { user: CommunityPickUser; fighter: string; side: number; outcome: Outcome; result?: PicksFight["result"] }) {
  const correctMethod = outcome === "winner" && !!user.method && user.method === result?.method;
  const accuracy = correctMethod && user.method !== "DECISION" && user.round != null && user.round === result?.round ? "exact" : correctMethod ? "method" : outcome;
  const initials = user.name.trim().split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "?";
  return <div className={styles.user} data-you={user.isYou} data-accuracy={accuracy} data-outcome={outcome} data-side={side} aria-label={`${user.name}${user.isYou ? " (You)" : ""}: ${fighter}, ${formatPrediction(user)}. ${outcomeLabel(outcome)}`}>
    <span className={styles.avatar} aria-hidden="true"><span>{initials}</span>{user.imageUrl && <img src={user.imageUrl} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}</span>
    <span className={styles.userName}><span>{user.name}</span>{user.isYou && <i>You</i>}</span>
    {user.method !== "DECISION" && user.round != null && <span className={styles.prediction}>R{user.round}</span>}
    <span className={styles.marker} aria-hidden="true">{outcome === "winner" ? "✓" : outcome === "loser" ? "×" : outcome === "void" ? "—" : ""}</span>
  </div>;
}
