"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminFighterFields } from "@/lib/admin-fighter-schema";

type Fighter = AdminFighterFields & { id: string; updatedAt: string };
type Fight = { id: string; fighterA: Fighter; fighterB: Fighter };
export const labels = { name: "Full fighter name", nickname: "Nickname", record: "Record (wins-losses-draws)", age: "Age", height: "Height (inches)", reach: "Reach (inches)", country: "Country", ranking: "Ranking", winsByKo: "KO/TKO wins", winsBySub: "Submission wins", winsByDec: "Decision wins", imageUrl: "Portrait image URL", countryFlagUrl: "Flag image URL", profileUrl: "Official UFC athlete URL" };
export const numeric = new Set(["age", "ranking", "winsByKo", "winsBySub", "winsByDec"]);
export const empty = Object.fromEntries(Object.keys(labels).map((key) => [key, ""])) as Record<keyof AdminFighterFields, string>;

const displayFields = (fighter?: Fighter, mode = "edit") => mode === "replace" || !fighter ? { ...empty } : Object.fromEntries(Object.keys(labels).map((key) => [key, String(fighter[key as keyof AdminFighterFields] ?? "")])) as typeof empty;

export default function FighterManagement({ events, draftQueue = false }: { events: { id: string; name: string }[]; draftQueue?: boolean }) {
  const router = useRouter();
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [fights, setFights] = useState<Fight[]>([]);
  const [fightId, setFightId] = useState("");
  const [corner, setCorner] = useState<"A" | "B">("A");
  const [mode, setMode] = useState<"edit" | "replace">("edit");
  const [fields, setFields] = useState({ ...empty });
  const [reason, setReason] = useState("");
  const [oddsA, setOddsA] = useState("");
  const [oddsB, setOddsB] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selected = fights.find((fight) => fight.id === fightId);
  const fighter = corner === "A" ? selected?.fighterA : selected?.fighterB;

  async function load(event: string) {
    const response = await fetch(`/api/admin/fighters?eventId=${encodeURIComponent(event)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    setFights(data.fights); setFightId(data.fights[0]?.id ?? ""); setCorner("A"); setMode("edit"); setFields(displayFields(data.fights[0]?.fighterA));
  }
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/fighters?eventId=${encodeURIComponent(eventId)}`, { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (!cancelled) { setFights(data.fights); setFightId(data.fights[0]?.id ?? ""); setCorner("A"); setMode("edit"); setFields(displayFields(data.fights[0]?.fighterA)); }
    }).catch((error) => { if (!cancelled) setMessage(error.message); });
    return () => { cancelled = true; };
  }, [eventId]);
  function resetForm(nextFightId = fightId, nextCorner = corner, nextMode = mode) {
    const fight = fights.find((entry) => entry.id === nextFightId);
    setFields(displayFields(nextCorner === "A" ? fight?.fighterA : fight?.fighterB, nextMode));
    setReason(""); setOddsA(""); setOddsB(""); setMessage("");
  }

  async function submit(preview: boolean) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/fighters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(preview
        ? { action: "preview", url: fields.profileUrl, name: fields.name }
        : { eventId, fightId, corner, mode, reason, expectedFighterId: fighter?.id, expectedUpdatedAt: fighter?.updatedAt,
          fighterAOdds: oddsA.trim() ? Number(oddsA) : null, fighterBOdds: oddsB.trim() ? Number(oddsB) : null,
          fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim() ? numeric.has(key) ? Number(value) : value.trim() : null])) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (preview) {
        setFields((current) => ({ ...current, ...Object.fromEntries(Object.entries(data.profile).map(([key, value]) => [key, String(value)])), profileUrl: data.profileUrl }));
        setMessage("UFC details loaded for review. Missing fields were preserved. Check all values, then save.");
      } else { setMessage(draftQueue && mode === "replace" ? "Draft replacement saved. Review the replacement’s odds and provider mapping before approval." : data.message); await load(eventId); setMode("edit"); router.refresh(); }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Request failed."); }
    finally { setBusy(false); }
  }

  return <details className="mb-6 rounded-3xl bg-white p-6">
    <summary className="cursor-pointer text-xl font-black">{draftQueue ? "Replace a withdrawn fighter / edit draft fighter details" : "Fighters · Edit details or replace a withdrawn fighter"}</summary>
    <fieldset disabled={busy} className="mt-4 space-y-4 disabled:opacity-60">
      <label className="block text-sm font-semibold">Event<select aria-label="Event" value={eventId} onChange={(e) => { setEventId(e.target.value); setFights([]); setFightId(""); setFields({ ...empty }); setMessage(""); }} className="mt-1 block w-full rounded-lg border p-2">{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label>
      <label className="block text-sm font-semibold">Fight<select aria-label="Fight" value={fightId} onChange={(e) => { setFightId(e.target.value); resetForm(e.target.value); }} className="mt-1 block w-full rounded-lg border p-2">{fights.map((fight) => <option key={fight.id} value={fight.id}>{fight.fighterA.name} vs {fight.fighterB.name}</option>)}</select></label>
      <label className="block text-sm font-semibold">Fighter<select aria-label="Fighter" value={corner} onChange={(e) => { setCorner(e.target.value as "A" | "B"); resetForm(fightId, e.target.value as "A" | "B"); }} className="mt-1 block w-full rounded-lg border p-2"><option value="A">{selected?.fighterA.name ?? "Corner A"}</option><option value="B">{selected?.fighterB.name ?? "Corner B"}</option></select></label>
      <label className="block text-sm font-semibold">Action<select aria-label="Action" value={mode} onChange={(e) => { setMode(e.target.value as "edit" | "replace"); resetForm(fightId, corner, e.target.value as "edit" | "replace"); }} className="mt-1 block w-full rounded-lg border p-2"><option value="edit">Edit this fighter’s details</option><option value="replace">Replace this fighter after a withdrawal</option></select></label>
      <p className="text-sm text-neutral-600">Enter details manually, or enter the fighter’s full name and UFC athlete link and load their profile. Editing details updates this fighter across events.</p>
      {draftQueue && <p className="rounded-lg bg-blue-50 p-3 text-sm">Choose the bout and the fighter who withdrew, then select Replace this fighter. Enter the replacement’s full name and details, add a reason/source and save. This updates only the draft; review the new odds and provider mapping below before approving.</p>}
      {!draftQueue && mode === "replace" && <p className="rounded-lg bg-amber-50 p-3 text-sm">For a published card, the original bout is cancelled and a new bout is added. Saved picks and teams stay on the original bout; users must choose again before the existing deadline. Replacement pauses sync until mappings are reviewed. A settled win or protected pending result cannot be replaced. After the deadline, only a bout already recorded as cancelled can be replaced; picks stay closed.</p>}
      <div className="grid gap-3 sm:grid-cols-2">{Object.entries(labels).map(([key, label]) => <label key={key} className="text-sm">{label}<input type={numeric.has(key) ? "number" : "text"} value={fields[key as keyof typeof empty]} onChange={(e) => setFields((current) => ({ ...current, [key]: e.target.value }))} className="mt-1 block w-full rounded-lg border p-2" /></label>)}</div>
      <button type="button" disabled={!fields.profileUrl || !fields.name} onClick={() => submit(true)} className="rounded-xl border px-4 py-2 font-bold disabled:opacity-50">Load UFC profile for review</button>
      {mode === "replace" && <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Corner A American odds<input type="number" value={oddsA} onChange={(e) => setOddsA(e.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label><label className="text-sm">Corner B American odds<input type="number" value={oddsB} onChange={(e) => setOddsB(e.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label></div>}
      <label className="block text-sm">Reason / source (required)<input value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
      <button type="button" disabled={!fighter || reason.trim().length < 5 || !fields.name} onClick={() => submit(false)} className="rounded-xl bg-blue-600 px-4 py-3 font-bold text-white disabled:opacity-50">{busy ? "Saving / loading…" : mode === "replace" ? "Save replacement fighter" : "Save fighter details"}</button>
      {message && <p role="status" className="text-sm font-semibold">{message}</p>}
    </fieldset>
  </details>;
}
