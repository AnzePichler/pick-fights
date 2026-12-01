"use client";
import { useState } from "react";
import FightCard from "@/components/picks/FightCard";
import type { PicksFight, PicksFighter } from "@/components/picks/types";
import { FIGHTERS } from "../view-others/demo";
import s from "./odds.module.css";
const fighter = (i: number): PicksFighter => ({ id: FIGHTERS[i].id, name: FIGHTERS[i].name, imageUrl: FIGHTERS[i].image, record: i ? "22-9-0" : "15-2-0", country: i ? "Brazil" : "Dominican Republic", countryFlagUrl: i ? "https://flagcdn.com/w80/br.png" : "https://flagcdn.com/w80/do.png", ranking: null, age: null, height: null, reach: null, winsByKo: null, winsBySub: null, winsByDec: null });
const fight: PicksFight = { id: "odds-demo", order: 1, weightClass: "Heavyweight", fighterA: fighter(0), fighterB: fighter(1), result: null };
const concepts = [
  ["Plain line", "A quiet label and price, directly under the record."],
  ["Price only", "Just the number, bold and easy to scan."],
  ["Soft badge", "A small neutral pill separates the odds from the record."],
  ["Corner colour", "A subtle blue or red accent ties the price to its corner."],
  ["Market label", "Favourite or underdog context alongside the price."],
];
export default function OddsLab() {
  const [mobile, setMobile] = useState(false);
  const [scenario, setScenario] = useState("standard");
  const [selected, setSelected] = useState<Record<number, string>>({});
  const odds: (number | null)[] = scenario === "missing" ? [null, null] : scenario === "even" ? [-110, -110] : [-185, 155];
  const price = (n: number | null) => n === null ? "—" : n > 0 ? `+${n}` : String(n);
  const belowRecord = (k: number, variant: number) => {
    const n = odds[k];
    const label = n === null ? "Odds unavailable" : odds[0] === odds[1] ? "Even market" : n > 100 ? "Underdog" : "Favourite";
    return <p className={`${s.belowRecord} ${s[`under${variant}`]}`} data-corner={k}>
      {variant !== 1 && <span>{variant === 4 ? label : "Odds"}</span>}
      <strong aria-label={variant === 1 ? `Odds ${price(n)}` : undefined}>{price(n)}</strong>
    </p>;
  };
  return <main className={s.page}><header><p className={s.kicker}>PICKFIGHTS / LOCAL DESIGN LAB</p><h1>Odds on the cards<span>.</span></h1><p>Five variations beneath the record on the existing fighter card. Synthetic odds and records for comparison.</p><div className={s.controls}><button aria-pressed={mobile} onClick={() => setMobile(!mobile)}>Mobile width</button><label>Example <select value={scenario} onChange={e => setScenario(e.target.value)}><option value="standard">Favourite / underdog</option><option value="even">Even market</option><option value="missing">Missing odds</option></select></label></div></header><div className={s.grid} data-mobile={mobile}>{concepts.map(([title, description], i) => <section key={title}><div className={s.heading}><span>0{i + 1}</span><div><h2>{title}</h2><p>{description}</p></div></div><div className={s.card}><FightCard fight={fight} selectedFighterId={selected[i]} belowRecord={{ fighterA: belowRecord(0, i), fighterB: belowRecord(1, i) }} onSelectFighter={(_, id) => setSelected(v => ({...v, [i]: id}))} /></div></section>)}</div><p className={s.note}>Demo only · American odds · Tap a fighter to preview selection. No picks are saved.</p></main>;
}
