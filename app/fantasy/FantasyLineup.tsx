"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FANTASY_SLOTS, eligibleFantasyFighters, scoreFantasyChoice,
  type FantasyChoice, type FantasyFight, type FantasyFighter, type FantasySlotId,
} from "@/lib/fantasy";
import FighterPicker from "./FighterPicker";
import FighterPortrait from "./FighterPortrait";
import styles from "./lineup.module.css";
import headerStyles from "@/components/event-header.module.css";

const DISPLAY_SLOTS = [FANTASY_SLOTS[1], FANTASY_SLOTS[2], FANTASY_SLOTS[0], FANTASY_SLOTS[3], FANTASY_SLOTS[4]];
function roleLabel(id: FantasySlotId) {
  return id === "FINISH_ONE" ? "Finish 1" : id === "FINISH_TWO" ? "Finish 2" : FANTASY_SLOTS.find((slot) => slot.id === id)!.label;
}

function lineupKey(choices: FantasyChoice[]) {
  return JSON.stringify(FANTASY_SLOTS.map((slot) => {
    const choice = choices.find((item) => item.slot === slot.id);
    return choice ? [choice.fightId, choice.fighterId] : null;
  }));
}

export default function FantasyLineup({ event, initialNow, initialChoices, fighters, fights }: {
  event: { id: string; name: string; status: string; lockAt: string };
  initialNow: number;
  initialChoices: FantasyChoice[];
  fighters: FantasyFighter[];
  fights: FantasyFight[];
}) {
  const router = useRouter();
  const [choices, setChoices] = useState(initialChoices);
  const [savedChoices, setSavedChoices] = useState(initialChoices);
  const [now, setNow] = useState(initialNow);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pickingSlot, setPickingSlot] = useState<FantasySlotId | null>(null);
  const pickerDialog = useRef<HTMLDialogElement>(null);
  const remaining = Math.max(0, new Date(event.lockAt).getTime() - now);
  const closed = event.status !== "OPEN" || remaining === 0;
  const displayedChoices = closed ? savedChoices : choices;
  const dirty = lineupKey(choices) !== lineupKey(savedChoices);
  const activeFightIds = new Set(fights.filter((fight) => fight.status === "ACTIVE").map((fight) => fight.id));
  const activeFighters = fighters.filter((fighter) => activeFightIds.has(fighter.fightId));
  const total = savedChoices.reduce((points, choice) => points + (scoreFantasyChoice(choice, fights.find((fight) => fight.id === choice.fightId)) ?? 0), 0);
  const settledSlots = savedChoices.filter((choice) => scoreFantasyChoice(choice, fights.find((fight) => fight.id === choice.fightId)) !== null).length;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (pickingSlot && !closed) pickerDialog.current?.showModal();
    else pickerDialog.current?.close();
  }, [pickingSlot, closed]);

  useEffect(() => {
    const refreshOnFocus = () => {
      if (document.visibilityState !== "hidden") router.refresh();
    };
    const timer = closed && event.status !== "COMPLETED" && settledSlots < 5
      ? setInterval(refreshOnFocus, 6 * 60_000) : null;
    window.addEventListener("focus", refreshOnFocus);
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, [router, closed, event.status, settledSlots]);

  function selectFighter(slot: FantasySlotId, fighterId: string) {
    if (closed || saving) return;
    const fighter = eligibleFantasyFighters(slot, activeFighters, choices).find((item) => item.id === fighterId);
    if (fighterId && !fighter) return;
    setChoices((current) => [
      ...current.filter((choice) => choice.slot !== slot),
      ...(fighter ? [{ slot, fightId: fighter.fightId, fighterId: fighter.id }] : []),
    ]);
    setError("");
    setPickingSlot(null);
    document.getElementById(`${slot}-choose`)?.focus();
  }

  function closePicker(slot: FantasySlotId) {
    setPickingSlot(null);
    document.getElementById(`${slot}-choose`)?.focus();
  }

  async function saveLineup() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/fantasy", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, choices }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your lineup.");
      setSavedChoices(choices);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your lineup.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className={headerStyles.pageHeader}>
        <div className={headerStyles.heading}>
          <p className={headerStyles.eyebrow}>Fantasy</p>
          <h1 className={headerStyles.eventTitle}>{event.name}</h1>
        </div>
        <div className={headerStyles.eventMeta}>
          <p className={headerStyles.lockStatus}><span className={`${headerStyles.statusDot} ${!closed ? headerStyles.statusOpen : ""}`} aria-hidden="true" />{event.status === "COMPLETED" ? "Event complete" : closed ? "Lineup locked" : `Locks in ${Math.floor(remaining / 3600000)}h ${Math.floor(remaining / 60000) % 60}m ${Math.floor(remaining / 1000) % 60}s`}</p>
          {closed && savedChoices.length > 0 && <p className={headerStyles.totalScore}>{total}<span> / 300 pts</span><small>{settledSlots}/{savedChoices.length} settled</small></p>}
        </div>
        {closed && dirty && <p className="mt-2 text-sm text-red-700">Unsaved changes did not enter. Showing your last saved lineup.</p>}
      </header>

      <div className={styles.field} aria-label="Fantasy lineup">
        <div className={styles.fieldTop}><span>PF / FANTASY</span><span>{closed ? "LINEUP LOCKED" : "YOUR LINEUP"}</span></div>
        {DISPLAY_SLOTS.map((slot) => {
          const choice = displayedChoices.find((item) => item.slot === slot.id);
          const selected = fighters.find((fighter) => fighter.id === choice?.fighterId && fighter.fightId === choice?.fightId);
          const score = choice ? scoreFantasyChoice(choice, fights.find((fight) => fight.id === choice.fightId)) : null;
          return <section key={slot.id} className={`${styles.slot} ${slot.id === "CAPTAIN" ? styles.captainSlot : ""}`}>
            <button id={`${slot.id}-choose`} type="button" className={styles.choose} disabled={closed || saving}
              aria-label={`${roleLabel(slot.id)}: ${selected?.name ?? "Add fighter"}`}
              aria-haspopup="dialog" aria-expanded={pickingSlot === slot.id}
              title={`${slot.condition} · ${slot.points} pts`}
              onClick={() => setPickingSlot(slot.id)}>
              <span className={styles.role}>{roleLabel(slot.id)}</span>
              <span key={selected?.id ?? "empty"} className={`${styles.figure} ${!selected ? styles.empty : ""}`}>
                {selected ? <FighterPortrait key={selected.id + (selected.imageUrl ?? "")} fighter={selected} /> : <svg viewBox="0 0 180 240" fill="currentColor" aria-hidden="true"><circle cx="90" cy="53" r="32" /><path d="M53 96Q90 82 127 96L153 139 166 225H14l13-86 26-43Z" /></svg>}
              </span>
              <span className={styles.namePlate}>
                <span className={styles.name}>{selected?.name ?? (closed ? "Not entered" : "+ Add fighter")}</span>
                <span className={`${styles.detail} ${closed && choice && score !== null ? score > 0 ? styles.scored : styles.missed : ""}`}>
                  {closed && choice ? score === null ? "Pending" : `${score} pts` : `${slot.points} pts`}
                </span>
              </span>
            </button>
            {!closed && choice && <button type="button" className={styles.remove} disabled={saving} aria-label={`Remove ${selected?.name ?? "fighter"} from ${slot.label}`} onClick={() => selectFighter(slot.id, "")}>Remove</button>}
          </section>;
        })}
      </div>

      <dialog ref={pickerDialog} className={styles.dialog} aria-label="Choose a fantasy fighter"
        onCancel={() => setPickingSlot(null)} onClose={() => setPickingSlot(null)}
        onClick={(event) => { if (event.target === event.currentTarget && pickingSlot) closePicker(pickingSlot); }}>
        {pickingSlot && !closed && <div className="p-4">
          <h2 className="px-3 pt-2 text-xl font-black">Choose {roleLabel(pickingSlot)}</h2>
          <p className="px-3 pt-2 text-xs text-neutral-500">One fighter per fight. Underdog requires odds greater than +100.</p>
          <FighterPicker key={pickingSlot} slotLabel={roleLabel(pickingSlot)}
            fighters={eligibleFantasyFighters(pickingSlot, activeFighters, choices)}
            selectedId={choices.find((choice) => choice.slot === pickingSlot)?.fighterId} disabled={saving}
            onSelect={(fighterId) => selectFighter(pickingSlot, fighterId)} onClose={() => closePicker(pickingSlot)} />
        </div>}
      </dialog>

      {!closed && <footer className={styles.lineupFooter}>
        <div className={styles.lineupActions}>
          <div role="status" className={styles.lineupSummary}>
            <span className={`${styles.progressBadge} ${!dirty && savedChoices.length === 5 ? styles.savedBadge : ""}`} aria-hidden="true">{!dirty && savedChoices.length === 5 ? "✓" : `${choices.length}/5`}</span>
            <div>
              <p className={styles.statusTitle}>{saving ? "Saving your lineup…" : !dirty && savedChoices.length === 5 ? "Lineup saved" : choices.length === 5 ? "Your lineup is ready" : "Build your lineup"}</p>
              <p className={styles.statusDetail}>{!dirty && savedChoices.length === 5 ? "All five fighters are in. You can still make changes before lock." : choices.length === 5 ? "Save your five fighters to enter this event." : `Choose ${5 - choices.length} more ${choices.length === 4 ? "fighter" : "fighters"} to complete your team.`}</p>
            </div>
          </div>
          {(dirty || savedChoices.length !== 5) && <button type="button" disabled={saving || choices.length !== 5 || !dirty} onClick={saveLineup}
            aria-busy={saving}
            className={`${styles.saveButton} pf-action`}>{saving && <span className="pf-spinner" aria-hidden="true" />}{saving ? "Saving…" : "Save lineup"}</button>}
        </div>
        {error && <p role="alert" className={`${styles.feedback} mt-3 text-sm font-semibold text-red-700`}>{error}</p>}
      </footer>}
      {closed && error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </>
  );
}
