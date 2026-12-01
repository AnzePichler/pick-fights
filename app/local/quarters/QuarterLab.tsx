"use client";
import { useState } from "react";
import s from "./quarters.module.css";
const ranges = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"];
const current = 2026 * 4 + 3;
function Version({ variant, title, description }: { variant: number; title: string; description: string }) {
  const [period, setPeriod] = useState(current);
  const year = Math.floor(period / 4);
  const quarter = period % 4;
  const change = (value: number) => setPeriod(Math.max(2024 * 4, Math.min(current, value)));
  const arrow = (direction: number, annual = false) => <button type="button" className={s.arrow} aria-label={`${direction < 0 ? "Previous" : "Next"} ${annual ? "year" : "quarter"}`} disabled={direction < 0 ? period <= 2024 * 4 : annual ? year >= 2026 : period >= current} onClick={() => change(period + direction * (annual ? 4 : 1))}>{direction < 0 ? "←" : "→"}</button>;
  return <section className={s.card}>
    <div className={s.caption}>0{variant} / {title}</div><p>{description}</p>
    <div className={s.stage}>
      {variant === 1 && <div className={s.group}>{arrow(-1)}<label className={s.selectLabel}><span className={s.sr}>Choose quarter</span><select value={period} onChange={e => change(Number(e.target.value))}>{Array.from({length: 12}, (_, i) => current - i).map(value => <option key={value} value={value}>Q{value % 4 + 1} {Math.floor(value / 4)}</option>)}</select><small>{ranges[quarter]}</small></label>{arrow(1)}</div>}
      {variant === 2 && <div className={s.segmented}><div className={s.year}>{arrow(-1, true)}<strong>{year}</strong>{arrow(1, true)}</div><div className={s.tabs} role="group" aria-label="Quarter">{ranges.map((range, i) => <button type="button" key={range} aria-pressed={quarter === i} onClick={() => change(year * 4 + i)}><b>Q{i + 1}</b><small>{range}</small></button>)}</div></div>}
      {variant === 3 && <div className={s.dateControl}>{arrow(-1)}<div><strong>{ranges[quarter]} {year}</strong><small>Quarter {quarter + 1}</small></div>{arrow(1)}</div>}
    </div>
    <div className={s.footer}><span aria-live="polite">Q{quarter + 1} {year}</span>{period !== current ? <button type="button" onClick={() => setPeriod(current)}>Current quarter ↗</button> : <span>Current quarter</span>}</div>
  </section>;
}
export default function QuarterLab() {
  const [mobile, setMobile] = useState(false);
  return <main className={s.lab}><div className={s.header}><span>LOCAL DESIGN LAB</span><h1>A better quarter picker.</h1><p>Three directions. Try changing quarters, jumping years and returning to the current period.</p><button type="button" className={s.mode} aria-pressed={mobile} onClick={() => setMobile(!mobile)}>{mobile ? "Show full width" : "Test narrow layout"}</button></div><div className={`${s.grid} ${mobile ? s.narrow : ""}`}><Version variant={1} title="Compact picker" description="Familiar arrows, with a dropdown for jumping directly to any quarter."/><Version variant={2} title="Quarter tabs" description="All four quarters visible. Switch years separately."/><Version variant={3} title="Dates first" description="Plain month ranges, with the quarter as secondary context."/></div><p className={s.note}>Demo period: November 2026 · Available history: 2024–2026 · Each version works independently.</p></main>;
}
