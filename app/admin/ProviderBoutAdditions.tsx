"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Candidate = { providerFightId: string; fighterA: { id: string; name: string }; fighterB: { id: string; name: string } };
export default function ProviderBoutAdditions({ preparationId, version }: { preparationId: string; version: number }) {
  const router = useRouter();
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function load() {
    setBusy(true); setMessage(""); setSelected([]); setReviewed(false); setCandidates(null);
    try {
      const response = await fetch(`/api/admin/preparations/bouts?${new URLSearchParams({ preparationId, version: String(version) })}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setCandidates(body.fights);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not preview missing fights."); }
    finally { setBusy(false); }
  }
  async function add() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/preparations/bouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        preparationId, version, reason, reviewed, fights: candidates?.filter((fight) => selected.includes(fight.providerFightId)),
      }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setCandidates(null); setSelected([]); setReviewed(false);
      setMessage(`${body.added} fight(s) added to this draft. Enter both odds and review fighter details before approval.`);
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not add missing fights."); }
    finally { setBusy(false); }
  }
  return <details className="rounded-xl border border-neutral-200 p-4">
    <summary className="cursor-pointer font-bold">Add missing fights from UFCalendar</summary>
    <p className="mt-2 text-sm text-neutral-600">Use this when UFCalendar lists a bout that UFC has not published yet. Add only confirmed identities. New profiles and odds remain blank until reviewed; adding fights does not open the event.</p>
    <fieldset disabled={busy} className="mt-3 space-y-3 disabled:opacity-50">
      <button type="button" onClick={load} className="rounded-lg border px-3 py-2 text-sm font-semibold">{busy ? "Checking…" : "Check UFCalendar for missing fights"}</button>
      {candidates?.length === 0 && <p className="text-sm">No additional upcoming bouts with two named fighters were found. Bouts involving fighters already on this card need a replacement review.</p>}
      {candidates && candidates.length > 0 && <>
        {candidates.map((fight) => <label key={fight.providerFightId} className="flex items-start gap-2 rounded-lg bg-neutral-50 p-3 text-sm">
          <input type="checkbox" checked={selected.includes(fight.providerFightId)} onChange={(event) => {
            setSelected((current) => event.target.checked ? [...current, fight.providerFightId] : current.filter((id) => id !== fight.providerFightId)); setReviewed(false);
          }} />
          <span>A: {fight.fighterA.name} · B: {fight.fighterB.name}<span className="block text-xs text-neutral-500">UFCalendar bout {fight.providerFightId}</span></span>
        </label>)}
        <label className="block text-sm font-semibold">Reason / supporting source<input value={reason} maxLength={500} onChange={(event) => { setReason(event.target.value); setReviewed(false); }} placeholder="Confirmed on UFCalendar; not yet listed on UFC…" className="mt-1 block w-full rounded-lg border p-2 font-normal" /></label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />I verified the selected bouts belong to this event and both fighter identities and corners are correct.</label>
        <button type="button" disabled={!reviewed || !selected.length || reason.trim().length < 5} onClick={add} className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Add selected fights to draft</button>
      </>}
    </fieldset>
    {message && <p role="status" className="mt-3 text-sm font-semibold">{message}</p>}
  </details>;
}
