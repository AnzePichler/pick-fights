"use client";

import { useEffect, useState } from "react";
import { CONCEPTS, ORIGINAL_CORNER_VARIANTS, HYBRID_VARIANTS, FACE_OFF_VARIANTS, DEMO_PICKS, FIGHTERS, groupPicks, pickOutcome, prediction, type ConceptId, type CornerVariantId, type DemoPick, type FighterId, type Method, type Scenario } from "./demo";
import styles from "./playground.module.css";

type ConceptProps = { picks: DemoPick[]; scenario: Scenario; person: string | null; onPerson: (id: string) => void };
const STORAGE_KEY = "pickfights-local-community-favorite-v1";

export default function Playground({ initialConcept = "corners" }: { initialConcept?: ConceptId }) {
  const [concept, setConcept] = useState<ConceptId>(initialConcept);
  const [favorite, setFavorite] = useState<ConceptId | null>(null);
  const [search, setSearch] = useState("");
  const [count, setCount] = useState("8");
  const [scenario, setScenario] = useState<Scenario>("pending");
  const [mobile, setMobile] = useState(false);
  const [compare, setCompare] = useState(false);
  const [person, setPerson] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [cornerVariant, setCornerVariant] = useState<CornerVariantId>("faceoff-classic");
  const [compareCorners, setCompareCorners] = useState(true);
  const [collection, setCollection] = useState<"original" | "hybrids" | "faceoff">("faceoff");
  const hybrids = collection !== "original";

  useEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch { return; }
    const frame = requestAnimationFrame(() => {
      if (CONCEPTS.some((item) => item.id === stored)) setFavorite(stored as ConceptId);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const available = DEMO_PICKS.slice(0, Number(count));
  const picks = available.filter((pick) => `${pick.name} ${FIGHTERS.find((fighter) => fighter.id === pick.fighter)!.name} ${prediction(pick)}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const selectedPerson = picks.find((pick) => pick.id === person);
  const active = CONCEPTS.find((item) => item.id === concept)!;
  const cornersMode = concept === "corners" && !compare;
  const cornerOptions = collection === "faceoff" ? FACE_OFF_VARIANTS : hybrids ? HYBRID_VARIANTS : ORIGINAL_CORNER_VARIANTS;
  const collectionNumber = collection === "faceoff" ? "3" : hybrids ? "2" : "1";
  const previews = compare
    ? CONCEPTS.map((item) => ({ item, variant: null }))
    : cornersMode
      ? cornerOptions.filter((variant) => compareCorners || variant.id === cornerVariant).map((variant) => ({ item: active, variant }))
      : [{ item: active, variant: null }];

  function chooseFavorite(id: ConceptId) {
    const next = favorite === id ? null : id;
    setFavorite(next);
    try {
      if (next) localStorage.setItem(STORAGE_KEY, next);
      else localStorage.removeItem(STORAGE_KEY);
      setNotice(next ? `Favorit: ${CONCEPTS.find((item) => item.id === next)!.name}. Shranjeno samo v tem brskalniku.` : "Favorit odstranjen.");
    } catch { setNotice("Izbira je označena za ta ogled; brskalnik ne dovoli lokalnega shranjevanja."); }
  }

  const shared: ConceptProps = { picks, scenario, person, onPerson: (id) => setPerson((current) => current === id ? null : id) };
  return <main className={styles.page}>
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <a href="/picks" className={styles.brand}>PICK<span>FIGHTS</span><i>.</i></a>
        <span className={styles.local}>LOCAL DESIGN LAB <span> / 05</span></span>
      </header>
      <section className={styles.intro}>
        <p className={styles.eyebrow}>THE SAME PICKS. FIVE DIFFERENT PERSPECTIVES.</p>
        <h1>Kdo je izbral <span>kaj?</span></h1>
        <p>Pet različnih odgovorov. Preklapljaj, klikaj in poišči način, ki ti je najbolj naraven.</p>
        <p><a href="/local/view-others/buttons">See everyone’s picks · 3 različice gumba →</a></p>
      </section>

      <nav className={styles.conceptNav} aria-label="Izberi koncept">
        {CONCEPTS.map((item, index) => <button key={item.id} type="button" className={styles.conceptButton} data-active={concept === item.id} aria-pressed={concept === item.id} onClick={() => { setConcept(item.id); setCompare(false); }}>
          <span className={styles.conceptNumber}>0{index + 1}{favorite === item.id && <span aria-label="Tvoj favorit"> ★</span>}</span>
          <span className={styles.conceptIcon} aria-hidden="true">{item.icon}</span>
          <strong>{item.name}</strong><span>{item.label}</span>
        </button>)}
      </nav>

      {cornersMode && <section className={styles.variantPanel} aria-label="Različice Two corners">
        <div className={styles.collectionSwitch} role="group" aria-label="Zbirka različic"><button type="button" aria-pressed={collection === "faceoff"} onClick={() => { setCollection("faceoff"); setCornerVariant("faceoff-classic"); setCompareCorners(true); }}>Method face-off · 3 različice</button><button type="button" aria-pressed={collection === "hybrids"} onClick={() => { setCollection("hybrids"); setCornerVariant("hybrid-split"); setCompareCorners(true); }}>3 združitve · Aisle × Ways to win</button><button type="button" aria-pressed={collection === "original"} onClick={() => { setCollection("original"); setCornerVariant("club"); setCompareCorners(true); }}>Prejšnjih 5 različic</button></div>
        <div className={styles.variantIntro}><div><span className={styles.eyebrow}>{collection === "faceoff" ? "METHOD FACE-OFF / THREE VERSIONS" : hybrids ? "ACROSS THE AISLE × WAYS TO WIN" : "TWO CORNERS / FIVE VERSIONS"}</span><h2>{collection === "faceoff" ? "Iste metode. Trije obrazi." : hybrids ? "Odstotki in črta. Imena in picki." : "Isti ekipi. Pet različnih stilov."}</h2></div><label><input type="checkbox" checked={compareCorners} onChange={(event) => setCompareCorners(event.target.checked)} /> Primerjaj vse {cornerOptions.length} različice</label></div>
        <div className={styles.variantNav} data-count={cornerOptions.length}>{cornerOptions.map((variant, index) => <button key={variant.id} type="button" aria-pressed={!compareCorners && cornerVariant === variant.id} onClick={() => { setCornerVariant(variant.id); setCompareCorners(false); }}><span>{collectionNumber}.{index + 1}</span><strong>{variant.name}</strong><small>{variant.label}</small></button>)}</div>
      </section>}

      <section className={styles.controls} aria-label="Testni podatki in prikaz">
        <label className={styles.search}><span aria-hidden="true">⌕</span><input aria-label="Poišči osebo, borca ali metodo" placeholder="Poišči osebo, borca, metodo…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className={styles.controlLabel}>Ljudje<select value={count} onChange={(event) => setCount(event.target.value)}><option value="8">8 prijateljev</option><option value="24">24 prijateljev</option><option value="0">Prazen prikaz</option></select></label>
        <label className={styles.controlLabel}>Rezultat<select value={scenario} onChange={(event) => setScenario(event.target.value as Scenario)}><option value="pending">Pred borbo</option><option value="acosta">Acosta · KO · R2</option><option value="walker">Walker · Decision</option><option value="draw">Draw / No contest</option></select></label>
        <div className={styles.previewSwitch} role="group" aria-label="Širina predogleda"><button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</button><button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>Mobile</button></div>
      </section>

      <div className={styles.description}>
        <div><span className={styles.eyebrow}>CONCEPT 0{CONCEPTS.indexOf(active) + 1}</span><h2>{cornersMode ? collection === "faceoff" ? "Method face-off · 3 različice" : `The two corners · ${cornerOptions.length} ${hybrids ? "združitve" : "različic"}` : compare ? "Vseh pet, drug za drugim." : active.name}</h2><p>{cornersMode ? "Primerjaj postavitve z istimi ljudmi, filtri in rezultatom. Klik na ime odpre celotno napoved." : compare ? "Isti podatki in filtri veljajo za vse koncepte. Vsakega lahko označiš za favorita." : active.description}</p></div>
        <div className={styles.descriptionActions}><label><input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} /> Prikaži vseh 5</label><button type="button" className={styles.favorite} aria-pressed={favorite === concept} onClick={() => chooseFavorite(concept)}>{favorite === concept ? "★ Tvoj favorit" : "☆ Izberi favorita"}</button></div>
      </div>

      <div className={styles.liveStatus} role="status">{notice || `${picks.length} testnih pickov · ${mobile ? "390 px mobilni okvir" : "Prilagodljiv prikaz"} · klikni osebo za podrobnosti`}</div>
      <div className={styles.previews}>
        {previews.map(({ item, variant }, index) => <section key={variant?.id ?? item.id} className={styles.previewSection} aria-label={variant?.name ?? item.name}>
          {variant && <div className={styles.variantHeading}><span>{collectionNumber}.{cornerOptions.findIndex((option) => option.id === variant.id) + 1}</span><div><h2>{variant.name}</h2><p>{variant.description}</p></div></div>}
          {compare && <div className={styles.compareHeading}><h2>0{index + 1} / {item.name}</h2><button type="button" className={styles.favorite} aria-pressed={favorite === item.id} onClick={() => chooseFavorite(item.id)}>{favorite === item.id ? "★ Favorit" : "☆ Izberi"}</button></div>}
          <div className={styles.canvas} data-mobile={mobile}>
            <div className={styles.canvasTop}><span>PF / COMMUNITY</span><span>DEMO FIGHT · MOCK PICKS</span></div>
            <Matchup scenario={scenario} />
            {picks.length === 0 ? <div className={styles.empty}><span aria-hidden="true">◎</span><h3>{available.length ? "Ni zadetkov." : "Prvi pick še čaka."}</h3><p>{available.length ? "Poskusi drugo ime, borca ali metodo." : "Ko prijatelji oddajo napovedi, se pojavijo tukaj."}</p></div> : <>
              {item.id === "corners" && (variant ? <CornerVariation {...shared} variant={variant.id} /> : <Corners {...shared} />)}
              {item.id === "matrix" && <Matrix {...shared} />}
              {item.id === "timeline" && <Timeline {...shared} />}
              {item.id === "tickets" && <Tickets {...shared} />}
              {item.id === "consensus" && <Consensus {...shared} />}
            </>}
            {selectedPerson && <aside className={styles.spotlight} aria-label="Izbrana napoved" role="status">
              <Avatar pick={selectedPerson} /><div><strong>{selectedPerson.name}{selectedPerson.you ? " · You" : ""}</strong><p>{FIGHTERS.find((fighter) => fighter.id === selectedPerson.fighter)!.name} · {prediction(selectedPerson)}</p></div>
              <span className={styles.resultPill} data-outcome={pickOutcome(selectedPerson, scenario)}>{outcomeLabel(selectedPerson, scenario)}</span>
              <button type="button" onClick={() => setPerson(null)} aria-label="Zapri podrobnosti napovedi">×</button>
            </aside>}
            <div className={styles.canvasFoot}><span>{item.interaction}</span></div>
          </div>
        </section>)}
      </div>
      <footer className={styles.footer}><p><strong>Samo lokalni prototipi.</strong> Osebe, picki in rezultati so izmišljeni testni podatki; borca sta zgolj primer. Noben klic v bazo ali API.</p><p>Favorit se shrani samo v tvojem brskalniku. Produkcijski Picks in Fantasy ostaneta nespremenjena.</p></footer>
    </div>
  </main>;
}

function Matchup({ scenario }: { scenario: Scenario }) {
  return <header className={styles.matchup}>
    {FIGHTERS.map((fighter, index) => <div className={styles.fighter} key={fighter.id} data-side={index}>
      <div className={styles.fighterPortrait}><span aria-hidden="true">{fighter.initials}</span><img src={fighter.image} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /></div>
      <div><span className={styles.cornerLabel}>{index === 0 ? "CORNER A" : "CORNER B"}</span><h3>{fighter.short}</h3><p>{scenario === fighter.id ? "SIMULATED WINNER" : "Heavyweight"}</p></div>
    </div>)}
    <div className={styles.vs}>VS<span>{scenario === "pending" ? "PRE-FIGHT" : "DEMO RESULT"}</span></div>
  </header>;
}

function Avatar({ pick }: { pick: DemoPick }) {
  return <span className={styles.avatar} data-you={pick.you} data-side={pick.fighter} aria-hidden="true">{pick.name.slice(0, 2).toUpperCase()}</span>;
}

function outcomeLabel(pick: DemoPick, scenario: Scenario) {
  return { pending: "Pending", void: "No winner", miss: "Wrong winner", winner: "Winner correct", exact: "Exact pick" }[pickOutcome(pick, scenario)];
}

function Person({ pick, scenario, person, onPerson }: Omit<ConceptProps, "picks"> & { pick: DemoPick }) {
  return <button type="button" className={styles.person} data-selected={person === pick.id} data-outcome={pickOutcome(pick, scenario)} aria-pressed={person === pick.id} onClick={() => onPerson(pick.id)} aria-label={`${pick.name}: ${FIGHTERS.find((fighter) => fighter.id === pick.fighter)!.short}, ${prediction(pick)}. ${outcomeLabel(pick, scenario)}`}>
    <Avatar pick={pick} /><span><strong>{pick.name}{pick.you && <i>You</i>}</strong><small>{prediction(pick)}</small></span><span className={styles.personDot} aria-hidden="true" />
  </button>;
}

export function Corners(props: ConceptProps) {
  return <div className={styles.corners}>
    {FIGHTERS.map((fighter, index) => {
      const team = props.picks.filter((pick) => pick.fighter === fighter.id);
      return <section key={fighter.id} className={styles.corner} data-side={index}>
        <div className={styles.cornerStats}><span>TEAM {fighter.short.toUpperCase()}</span><strong>{Math.round(team.length / props.picks.length * 100)}<small>%</small></strong><p>{team.length} {team.length === 1 ? "person in this corner" : "people in this corner"}</p></div>
        <div className={styles.teamMeter}><span style={{ width: `${team.length / props.picks.length * 100}%` }} /></div>
        <div className={styles.teamPeople}>{team.map((pick) => <Person key={pick.id} pick={pick} {...props} />)}{team.length === 0 && <p className={styles.muted}>No picks in this corner.</p>}</div>
      </section>;
    })}
  </div>;
}

function CornerVariation(props: ConceptProps & { variant: CornerVariantId }) {
  const teams = FIGHTERS.map((fighter) => props.picks.filter((pick) => pick.fighter === fighter.id).sort((a, b) => Number(b.you) - Number(a.you)));
  const shares = teams.map((team) => team.length / props.picks.length * 100);
  const shareLabel = (index: number) => `${Number(shares[index].toFixed(1))}%`;

  function member(pick: DemoPick) {
    return <button key={pick.id} type="button" className={styles.cornerMember} data-selected={props.person === pick.id} data-outcome={pickOutcome(pick, props.scenario)} aria-pressed={props.person === pick.id} aria-label={`${pick.name}: ${FIGHTERS.find((fighter) => fighter.id === pick.fighter)!.short}, ${prediction(pick)}. ${outcomeLabel(pick, props.scenario)}`} onClick={() => props.onPerson(pick.id)}>
      <Avatar pick={pick} /><span className={styles.memberName}>{pick.name}{pick.you && <i>You</i>}</span><span className={styles.memberPrediction}>{prediction(pick)}</span><span className={styles.memberResult}>{props.scenario === "pending" ? "↗" : props.scenario === "draw" ? "—" : pickOutcome(pick, props.scenario) === "miss" ? "×" : "✓"}</span>
    </button>;
  }

  function teamHeader(index: number) {
    return <header className={styles.variantTeamHeader}><div><span>CORNER {index === 0 ? "A" : "B"}</span><h3>{FIGHTERS[index].short}</h3><p>{teams[index].length} {teams[index].length === 1 ? "person" : "people"} · {props.picks.length} picks</p></div><strong>{shareLabel(index)}</strong></header>;
  }

  const score = <>
    <div className={styles.duelScore}>{FIGHTERS.map((fighter, index) => <div key={fighter.id}><span>{fighter.short}</span><strong>{shareLabel(index)}</strong><small>{teams[index].length} picks</small></div>)}</div>
    <div className={styles.duelBar} role="img" aria-label={`${FIGHTERS[0].short}: ${shareLabel(0)}, ${FIGHTERS[1].short}: ${shareLabel(1)}. Deleži prikazanih pickov.`}><span style={{ width: `${shares[0]}%` }} /><span style={{ width: `${shares[1]}%` }} /></div>
  </>;
  const methods = ["KO", "SUB", "DEC"] as const;
  const methodName = (method: Method) => ({ KO: "KO / TKO", SUB: "Submission", DEC: "Decision" })[method];

  function lanePeople(index: number, method: Method) {
    const people = teams[index].filter((pick) => pick.method === method);
    return <div className={styles.hybridPeople} data-side={index}>{people.map(member)}{!people.length && <p className={styles.laneEmpty}>No picks</p>}</div>;
  }

  if (props.variant.startsWith("faceoff-")) return <div className={`${styles.cornerVariation} ${styles.hybrid} ${styles.faceoff}`} data-variant={props.variant}>
    {score}
    <div className={styles.faceoffMethods}>{methods.map((method) => <section className={styles.faceoffMethod} key={method} aria-label={methodName(method)}>
      <h3 className={styles.faceoffTitle}><span>{methodName(method)}</span><small>{props.picks.filter((pick) => pick.method === method).length} picks</small></h3>
      <div className={styles.hybridPair}>{FIGHTERS.map((fighter, index) => {
        const people = teams[index].filter((pick) => pick.method === method);
        const rounds = [...new Set(people.map((pick) => pick.round))].sort((a, b) => (a ?? 0) - (b ?? 0));
        return <div className={styles.hybridSide} data-side={index} key={fighter.id} aria-label={`${fighter.short} · ${methodName(method)}`}>
          <h4>{fighter.short}<span>{people.length}</span></h4>
          {props.variant === "faceoff-rounds" ? <div className={styles.roundGroups}>{rounds.map((round) => <div className={styles.roundGroup} key={round ?? "decision"}><h5>{round ? `Round ${round}` : "Decision"}<span>{people.filter((pick) => pick.round === round).length}</span></h5><div className={styles.hybridPeople}>{people.filter((pick) => pick.round === round).map(member)}</div></div>)}{!people.length && <p className={styles.laneEmpty}>No picks</p>}</div> : lanePeople(index, method)}
        </div>;
      })}</div>
    </section>)}</div>
    <p className={styles.shareNote}>Deleži prikazanih pickov · {props.picks.length} skupaj</p>
  </div>;

  if (props.variant.startsWith("hybrid-")) return <div className={`${styles.cornerVariation} ${styles.hybrid}`} data-variant={props.variant}>
    {score}
    {props.variant === "hybrid-split" && <div className={styles.hybridSplit}>{FIGHTERS.map((fighter, index) => <section className={styles.hybridSide} data-side={index} key={fighter.id} aria-label={`Team ${fighter.short}`}><h3 className={styles.hybridTeamLabel}>TEAM {fighter.short.toUpperCase()}</h3><div className={styles.methodLanes}>{methods.map((method) => <section className={styles.methodLane} key={method}><h4><span>{methodName(method)}</span><small>{teams[index].filter((pick) => pick.method === method).length}</small></h4>{lanePeople(index, method)}</section>)}</div></section>)}</div>}
    {props.variant === "hybrid-rows" && <div className={styles.hybridRows}>{methods.map((method) => <section className={styles.hybridMethodRow} key={method} aria-label={methodName(method)}><h3><span>{methodName(method)}</span><small>{props.picks.filter((pick) => pick.method === method).length} picks</small></h3><div className={styles.hybridPair}>{FIGHTERS.map((fighter, index) => <div className={styles.hybridSide} data-side={index} key={fighter.id}><h4>{fighter.short} <span>{teams[index].filter((pick) => pick.method === method).length}</span></h4>{lanePeople(index, method)}</div>)}</div></section>)}</div>}
    {props.variant === "hybrid-cards" && <div className={styles.hybridBoards}>{methods.map((method) => <section className={styles.hybridBoard} key={method} aria-label={methodName(method)}><header><h3>{methodName(method)}</h3><span>{props.picks.filter((pick) => pick.method === method).length} picks</span></header><div className={styles.hybridPair}>{FIGHTERS.map((fighter, index) => <div className={styles.hybridSide} data-side={index} key={fighter.id}><h4>{fighter.short} <span>{teams[index].filter((pick) => pick.method === method).length}</span></h4>{lanePeople(index, method)}</div>)}</div></section>)}</div>}
    <p className={styles.shareNote}>Deleži prikazanih pickov · {props.picks.length} skupaj</p>
  </div>;

  if (props.variant === "duel") return <div className={styles.cornerVariation} data-variant="duel">
    {score}
    <div className={styles.duelRows}>{Array.from({ length: Math.max(...teams.map((team) => team.length)) }, (_, index) => <div className={styles.duelRow} key={index}><div>{teams[0][index] && member(teams[0][index])}</div><span className={styles.duelSpine} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><div>{teams[1][index] && member(teams[1][index])}</div></div>)}</div>
  </div>;

  return <div className={styles.cornerVariation} data-variant={props.variant}>
    <div className={styles.variantTeams}>{FIGHTERS.map((fighter, index) => <section key={fighter.id} className={styles.variantTeam} data-side={index} aria-label={`Team ${fighter.short}`}>
      {teamHeader(index)}
      {props.variant === "club" && <><div className={styles.clubMeter} aria-hidden="true"><span style={{ width: `${shares[index]}%` }} /></div><div className={styles.clubPeople}>{teams[index].map(member)}</div></>}
      {props.variant === "roster" && <><div className={styles.rosterLegend}><span>PERSON</span><span>PREDICTION</span></div><div className={styles.rosterPeople}>{teams[index].map(member)}</div></>}
      {props.variant === "lanes" && <div className={styles.methodLanes}>{(["KO", "SUB", "DEC"] as const).map((method) => {
        const people = teams[index].filter((pick) => pick.method === method);
        return <section key={method} className={styles.methodLane}><h4><span>{method === "KO" ? "KO / TKO" : method === "DEC" ? "Decision" : "Submission"}</span><small>{people.length}</small></h4><div>{people.map(member)}{!people.length && <p className={styles.laneEmpty}>No picks</p>}</div></section>;
      })}</div>}
      {props.variant === "stands" && <><div className={styles.standCaption}>IN THIS CORNER <span>↓</span></div><div className={styles.standPeople}>{teams[index].map(member)}</div><div className={styles.standBase}>TEAM {fighter.short.toUpperCase()}</div></>}
      {!teams[index].length && props.variant !== "lanes" && <p className={styles.muted}>No picks in this corner.</p>}
    </section>)}</div>
  </div>;
}

export function Matrix(props: ConceptProps) {
  const [fighter, setFighter] = useState<FighterId>("acosta");
  const [cell, setCell] = useState<string | null>(null);
  const team = props.picks.filter((pick) => pick.fighter === fighter);
  const cellPicks = team.filter((pick) => `${pick.method}-${pick.round}` === cell);
  return <section className={styles.matrix}>
    <div className={styles.sectionTop}><div><span className={styles.eyebrow}>WHERE DOES IT END?</span><h3>Find the crowd’s prediction.</h3></div><FighterSwitch value={fighter} onChange={(id) => { setFighter(id as FighterId); setCell(null); }} /></div>
    <div className={styles.scroll}><table className={styles.matrixTable}><caption className={styles.srOnly}>Predicted finishes for {FIGHTERS.find((item) => item.id === fighter)!.name}</caption><thead><tr><th scope="col">METHOD</th>{[1, 2, 3, 4, 5].map((round) => <th key={round} scope="col">R{round}</th>)}</tr></thead><tbody>
      {(["KO", "SUB"] as const).map((method) => <tr key={method}><th scope="row">{method === "KO" ? "KO / TKO" : "SUB"}</th>{[1, 2, 3, 4, 5].map((round) => {
        const people = team.filter((pick) => pick.method === method && pick.round === round);
        const key = `${method}-${round}`;
        return <td key={round}><button type="button" className={styles.cell} data-filled={people.length > 0} data-selected={cell === key} aria-pressed={cell === key} onClick={() => setCell(cell === key ? null : key)} aria-label={`${method}, round ${round}: ${people.length} picks`}>
          <span className={styles.cellCount}>{people.length || "—"}</span><span className={styles.cellAvatars}>{people.slice(0, 2).map((pick) => <Avatar key={pick.id} pick={pick} />)}{people.length > 2 && <small>+{people.length - 2}</small>}</span>
        </button></td>;
      })}</tr>)}
    </tbody></table></div>
    {cell && <div className={styles.cellDetail}><h4>{cell.split("-")[0]} · Round {cell.split("-")[1]} <span>{cellPicks.length} picks</span></h4><div className={styles.inlinePeople}>{cellPicks.map((pick) => <Person key={pick.id} pick={pick} {...props} />)}{!cellPicks.length && <p className={styles.muted}>No one picked this finish.</p>}</div></div>}
    <div className={styles.specialLanes}>{(["DEC"] as const).map((method) => <div key={method}><h4>{"Goes the distance"}<span>{team.filter((pick) => pick.method === method).length}</span></h4><div className={styles.inlinePeople}>{team.filter((pick) => pick.method === method).map((pick) => <Person key={pick.id} pick={pick} {...props} />)}{!team.some((pick) => pick.method === method) && <span className={styles.muted}>No picks</span>}</div></div>)}</div>
  </section>;
}

export function Timeline(props: ConceptProps) {
  const [round, setRound] = useState<number | "DEC" | null>(null);
  const stops = [1, 2, 3, 4, 5, "DEC"] as const;
  return <section className={styles.timelineSection}>
    <div className={styles.sectionTop}><div><span className={styles.eyebrow}>THE NEXT FIVE ROUNDS</span><h3>How do your friends see it ending?</h3></div><div className={styles.legend}><span>● Acosta</span><span>● Walker</span></div></div>
    <div className={styles.scroll}><div className={styles.timeline}>
      {stops.map((stop) => <div key={stop} className={styles.timeColumn} data-active={round === stop}>
        {FIGHTERS.map((fighter, index) => <div className={index === 0 ? styles.above : styles.below} key={fighter.id}>
          {props.picks.filter((pick) => pick.fighter === fighter.id && (stop === "DEC" ? pick.method === "DEC" : pick.round === stop)).map((pick) => <Person key={pick.id} pick={pick} {...props} />)}
        </div>)}
        <button type="button" className={styles.timeNode} aria-pressed={round === stop} onClick={() => setRound(round === stop ? null : stop)}><span>{stop === "DEC" ? "D" : stop}</span>{stop === "DEC" ? "Decision" : `Round ${stop}`}</button>
      </div>)}
    </div></div>
    {round !== null && <div className={styles.roundInsight} role="status"><strong>{round === "DEC" ? "Decision" : `Round ${round}`}</strong><span>{props.picks.filter((pick) => round === "DEC" ? pick.method === "DEC" : pick.round === round).length} friends chose this ending. {round === "DEC" ? "No round is predicted for a decision." : "Their methods and fighters appear above and below the line."}</span></div>}
  </section>;
}

export function Tickets(props: ConceptProps) {
  const [method, setMethod] = useState<Method | "ALL">("ALL");
  const filtered = props.picks.filter((pick) => method === "ALL" || pick.method === method);
  return <section className={styles.ticketsSection}>
    <div className={styles.sectionTop}><div><span className={styles.eyebrow}>THE PEOPLE BEHIND THE PICKS</span><h3>Everyone has a fight script.</h3></div><span className={styles.muted}>{filtered.length} slips</span></div>
    <div className={styles.methodFilters} role="group" aria-label="Filter slips by method">{(["ALL", "KO", "SUB", "DEC"] as const).map((item) => <button key={item} type="button" aria-pressed={method === item} onClick={() => setMethod(item)}>{item === "ALL" ? "All picks" : item === "DEC" ? "Decision" : item}</button>)}</div>
    <div className={styles.tickets}>{filtered.map((pick) => <button type="button" key={pick.id} className={styles.ticket} data-selected={props.person === pick.id} data-outcome={pickOutcome(pick, props.scenario)} aria-pressed={props.person === pick.id} onClick={() => props.onPerson(pick.id)}>
      <span className={styles.ticketPerson}><Avatar pick={pick} /><strong>{pick.name}{pick.you && <i>You</i>}</strong><span>PF / {String(Number(pick.id.slice(5)) + 1).padStart(2, "0")}</span></span>
      <span className={styles.ticketFighter}><small>PICKS TO WIN</small><strong>{FIGHTERS.find((fighter) => fighter.id === pick.fighter)!.short}</strong></span>
      <span className={styles.ticketPrediction}><span><small>METHOD</small><strong>{prediction({ ...pick, round: null })}</strong></span><span><small>ROUND</small><strong>{pick.round ? `0${pick.round}` : "—"}</strong></span></span>
      <span className={styles.ticketFoot}><span>{props.picks.filter((other) => other.fighter === pick.fighter && other.method === pick.method && other.round === pick.round).length} share this pick</span><span>{outcomeLabel(pick, props.scenario)}</span></span>
    </button>)}</div>
    {!filtered.length && <p className={styles.muted}>No slips for this method.</p>}
  </section>;
}

function FighterSwitch({ value, onChange, all = false }: { value: FighterId | "all"; onChange: (id: FighterId | "all") => void; all?: boolean }) {
  return <div className={styles.fighterSwitch} role="group" aria-label="Filter by fighter">{all && <button type="button" aria-pressed={value === "all"} onClick={() => onChange("all")}>Both</button>}{FIGHTERS.map((fighter) => <button key={fighter.id} type="button" aria-pressed={value === fighter.id} onClick={() => onChange(fighter.id)}>{fighter.short}</button>)}</div>;
}

export function Consensus(props: ConceptProps) {
  const [fighter, setFighter] = useState<FighterId | "all">("all");
  const filtered = props.picks.filter((pick) => fighter === "all" || pick.fighter === fighter);
  const groups = groupPicks(filtered);
  return <section className={styles.consensusSection}>
    <div className={styles.sectionTop}><div><span className={styles.eyebrow}>GREAT MINDS. SAME PICK.</span><h3>Where does the crowd agree?</h3><p className={styles.muted}>Same fighter. Same method. Same round.</p></div><FighterSwitch all value={fighter} onChange={setFighter} /></div>
    <div className={styles.consensusList}>{groups.map((group, index) => <details key={group.key} className={styles.consensusGroup}>
      <summary><span className={styles.rank}>{String(index + 1).padStart(2, "0")}</span><span className={styles.groupPrediction}><strong>{FIGHTERS.find((item) => item.id === group.fighter)!.short}</strong><span>{prediction(group)}</span></span><span className={styles.groupAvatars}>{group.people.slice(0, 3).map((pick) => <Avatar key={pick.id} pick={pick} />)}</span><span className={styles.groupCount}><strong>{group.people.length}</strong><small>{Math.round(group.people.length / filtered.length * 100)}%</small></span><span className={styles.expandIcon} aria-hidden="true">+</span><span className={styles.groupBar} style={{ width: `${group.people.length / filtered.length * 100}%` }} aria-hidden="true" /></summary>
      <div className={styles.expandedGroup}><p>{group.people.length} {group.people.length === 1 ? "person sees" : "people see"} exactly this happening.</p><div className={styles.inlinePeople}>{group.people.map((pick) => <Person key={pick.id} pick={pick} {...props} />)}</div></div>
    </details>)}</div>
    {!groups.length && <p className={styles.muted}>No predictions for this fighter.</p>}
  </section>;
}
