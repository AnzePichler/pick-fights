"use client";

import { useState } from "react";
import CommunityPicks from "@/components/picks/CommunityPicks";
import { DEMO_PICKS, FIGHTERS } from "../demo";
import styles from "./buttons.module.css";

const VERSIONS = [
  { id: "compact", name: "Jasen poziv", description: "Krajše besedilo, ikona ljudi in jasna vrnitev na tvoje napovedi. Najmanjša sprememba obstoječega gumba." },
  { id: "switch", name: "Dva pogleda", description: "Oba pogleda sta vedno vidna. Aktivni pogled je označen, preklop nazaj pa je na istem mestu." },
  { id: "social", name: "Ljudje v ospredju", description: "Avatarji in število napovedi pojasnijo, kaj te čaka. Večja klikljiva površina za mobilni prikaz." },
] as const;
type Version = typeof VERSIONS[number]["id"];

const mockPicks = Object.fromEntries(FIGHTERS.map((fighter, index) => [index === 0 ? "fighterA" : "fighterB", DEMO_PICKS.filter((pick) => pick.fighter === fighter.id).map((pick) => ({
  id: pick.id, name: pick.name, imageUrl: null, isYou: pick.you,
  method: pick.method === "KO" ? "KO_TKO" as const : pick.method === "SUB" ? "SUBMISSION" as const : pick.method === "DEC" ? "DECISION" as const : null,
  round: pick.round,
}))])) as Parameters<typeof CommunityPicks>[0]["picks"];

export default function ButtonLab() {
  const [mobile, setMobile] = useState(false);
  const [locked, setLocked] = useState(true);
  return <main className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href="/local/view-others">PICK<span>FIGHTS</span>.</a>
      <span>LOCAL / BUTTON LAB</span>
    </header>
    <div className={styles.intro}><p>EVERYONE’S PICKS / 3 VERSIONS</p><h1>En klik do ostalih.</h1><span>Primerjaj gumbe v istem kontekstu. Vsak deluje v obe smeri.</span></div>
    <div className={styles.controls}>
      <div role="group" aria-label="Širina predogleda"><button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</button><button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>Mobile · 390 px</button></div>
      <label><input type="checkbox" checked={locked} onChange={(event) => setLocked(event.target.checked)} /> Napovedi so zaklenjene</label>
    </div>
    <div className={styles.versions} data-mobile={mobile}>
      {VERSIONS.map((version, index) => <section key={version.id} className={styles.version}>
        <div className={styles.versionHeading}><span>0{index + 1}</span><div><h2>{version.name}</h2><p>{version.description}</p></div></div>
        <ButtonPreview version={version.id} locked={locked} />
      </section>)}
    </div>
    <footer className={styles.footer}>Izmišljene napovedi · samo lokalna primerjava. <a href="/local/view-others">Nazaj na koncepte prikaza ↗</a></footer>
  </main>;
}

export function ButtonPreview({ version, locked }: { version: Version; locked: boolean }) {
  const [others, setOthers] = useState(false);
  const showOthers = locked && others;
  const panelId = `picks-preview-${version}`;
  return <div className={styles.preview}>
    <div className={styles.previewTop}><span>PICKS</span><span>{locked ? "Picks locked" : "Picks open"}</span></div>
    <div className={styles.fight}><span>HEAVYWEIGHT · DEMO FIGHT</span><div><strong>Cortes Acosta</strong><span>VS</span><strong>Walker</strong></div></div>
    <div className={styles.content} id={panelId}>
      {showOthers ? <CommunityPicks fighterAId="acosta" fighterBId="walker" fighterAName="Cortes Acosta" fighterBName="Walker" picks={mockPicks} /> : <div className={styles.myPick}><span>YOUR PICK</span><strong>Cortes Acosta <i>✓</i></strong><div><span>KO/TKO</span><span>Round 2</span></div><p>{locked ? "Your pick is locked in." : "You can edit your pick until the deadline."}</p></div>}
    </div>
    <div className={styles.dock} data-version={version}>
      {version === "switch" ? <div className={styles.segmented} role="group" aria-label="Picks view">
        <button type="button" aria-pressed={!showOthers} aria-controls={panelId} onClick={() => setOthers(false)}>My picks</button>
        <button type="button" disabled={!locked} aria-pressed={showOthers} aria-controls={panelId} onClick={() => setOthers(true)}><PeopleIcon /> Everyone’s picks</button>
      </div> : <button type="button" className={version === "compact" ? styles.compact : styles.social} disabled={!locked} aria-expanded={showOthers} aria-controls={panelId} onClick={() => setOthers(!showOthers)}>
        {version === "social" && !showOthers ? <span className={styles.avatars} aria-hidden="true"><span>AN</span><span>LU</span><span>MA</span></span> : <PeopleIcon />}
        <span className={styles.buttonText}><strong>{showOthers ? "Back to my picks" : version === "social" ? "See everyone’s picks" : "Everyone’s picks"}</strong>{version === "social" && <small>{!locked ? "Available after picks lock" : showOthers ? "Return to your predictions" : "24 picks · see who’s backing whom"}</small>}</span>
        <span className={styles.arrow} aria-hidden="true">{showOthers ? "←" : "→"}</span>
      </button>}
      {!locked && version !== "social" && <p className={styles.lockHint}>Everyone’s picks unlock after the deadline.</p>}
    </div>
  </div>;
}

function PeopleIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 20v-2a6 6 0 0 0-3-5" /></svg>;
}
