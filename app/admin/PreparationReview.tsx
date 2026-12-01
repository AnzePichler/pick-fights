"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import FighterManagement from "./FighterManagement";
import ProviderBoutAdditions from "./ProviderBoutAdditions";
import ManualBoutAddition from "./ManualBoutAddition";

type Fight = {
  id: string; fighterA: string; fighterB: string; fighterAOdds: number | null; fighterBOdds: number | null;
  providerFightId: string; swap: boolean; status: "ACTIVE" | "CANCELLED"; cancellationReason: string; additionReason?: string;
};
type Entry = Omit<Fight, "fighterAOdds" | "fighterBOdds"> & { fighterAOdds: string; fighterBOdds: string };

export default function PreparationReview({ eventId, preparationId, version: initialVersion, savedAt: initialSavedAt, name, startsAt, lockAt, sourceUrl, warnings, scrapedAt, fights, providerFights }: {
  eventId: string; preparationId: string; version: number; savedAt: string | null; name: string; startsAt: string; lockAt: string; sourceUrl: string; warnings: string[]; scrapedAt: string;
  fights: Fight[]; providerFights: { id: string; fighterA: string; fighterB: string; status: string | null }[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>(fights.map((fight) => ({ ...fight, fighterAOdds: fight.fighterAOdds?.toString() ?? "", fighterBOdds: fight.fighterBOdds?.toString() ?? "" })));
  const [deadline, setDeadline] = useState(lockAt.slice(0, 16));
  const [version, setVersion] = useState(initialVersion);
  const [savedAt, setSavedAt] = useState(initialSavedAt);
  const [dirty, setDirty] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const activeCount = entries.filter((fight) => fight.status === "ACTIVE").length;
  const validOdds = (value: string) => value.trim() !== "" && Number.isInteger(Number(value)) && Math.abs(Number(value)) >= 100 && Math.abs(Number(value)) <= 2147483647;
  const issues = entries.flatMap((fight) => fight.status === "CANCELLED"
    ? fight.cancellationReason.trim().length < 3 ? [`Add a cancellation reason/source for ${fight.fighterA} vs ${fight.fighterB}.`] : []
    : [!validOdds(fight.fighterAOdds) || !validOdds(fight.fighterBOdds) ? `Both American odds are needed for ${fight.fighterA} vs ${fight.fighterB}.` : ""].filter(Boolean));
  if (activeCount < 5) issues.push("At least five active bouts are required for Fantasy.");

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function updateEntry(index: number, patch: Partial<Entry>) {
    setEntries((current) => current.map((entry, position) => position === index ? { ...entry, ...patch } : entry));
    setDirty(true); setReviewed(false); setMessage("");
  }

  async function submit(publish: boolean) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/preparations", { method: publish ? "POST" : "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preparationId, version, reviewed: publish ? reviewed : undefined, lockAt: new Date(`${deadline}:00Z`).toISOString(), fights: entries.map((fight) => ({
          fightId: fight.id, providerFightId: fight.providerFightId, swap: fight.swap, status: fight.status, cancellationReason: fight.cancellationReason,
          fighterAOdds: fight.status === "CANCELLED" && !validOdds(fight.fighterAOdds) ? null : fight.fighterAOdds.trim() ? Number(fight.fighterAOdds) : null,
          fighterBOdds: fight.status === "CANCELLED" && !validOdds(fight.fighterBOdds) ? null : fight.fighterBOdds.trim() ? Number(fight.fighterBOdds) : null,
        })) }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save this review.");
      setDirty(false);
      if (publish) {
        setMessage("Approved. Only active bouts are open for Picks and Fantasy; automatic results require complete provider mappings.");
        router.refresh();
      } else {
        setVersion(body.version); setSavedAt(body.savedAt); setReviewed(false);
        setMessage("Draft saved. Odds, mappings and cancellations are stored; this event is still unpublished.");
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this review."); }
    finally { setBusy(false); }
  }

  return <div className="mt-4 space-y-4">
    <h3 className="text-lg font-black">{name}</h3>
    <p className="text-sm"><a href={sourceUrl} target="_blank" rel="noreferrer" className="underline">Official UFC card</a> · First prelim: {startsAt} · Scraped: {scrapedAt}</p>
    <p className="text-xs text-neutral-500">Existing profiles are preserved. New fighters get event portraits, country and ranking; detailed stats can be enriched separately.</p>
    <p className="text-sm font-semibold">{activeCount} active · {entries.length - activeCount} cancelled · {dirty ? "Unsaved changes — save before leaving" : savedAt ? `Draft saved ${savedAt}` : "Imported draft — not yet reviewed"}</p>
    <p className="text-sm text-neutral-600">Provider mappings are optional for publishing. Automatic results stay disabled when mappings are incomplete. Save draft stores incomplete reviews without publishing or calling UFCalendar. Confirmed cancellations are excluded even if UFC still lists the bout. Cancelled bouts do not need odds.</p>
    <fieldset disabled={dirty || busy} className="disabled:opacity-50">
      {dirty && <p className="text-sm text-amber-800">Save draft before editing or replacing fighters to preserve your review changes.</p>}
      <FighterManagement events={[{ id: eventId, name }]} draftQueue />
      <ProviderBoutAdditions preparationId={preparationId} version={version} />
      <ManualBoutAddition preparationId={preparationId} version={version} />
    </fieldset>
    {warnings.length > 0 && <details className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><summary className="cursor-pointer font-bold">Original import warnings (may already be resolved below)</summary><ul className="mt-2 list-inside list-disc">{warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></details>}
    <label className="block text-sm font-semibold">Pick deadline (UTC)<input type="datetime-local" value={deadline} disabled={busy} onChange={(event) => { setDeadline(event.target.value); setDirty(true); setReviewed(false); }} className="ml-3 rounded-lg border p-2" /></label>
    {entries.map((fight, index) => <fieldset key={fight.id} disabled={busy} className={`space-y-3 rounded-xl border p-3 ${fight.status === "CANCELLED" ? "border-amber-300 bg-amber-50" : "border-neutral-200"}`}>
      <legend className="px-2 text-sm font-bold">{fight.fighterA} vs {fight.fighterB}{fight.status === "CANCELLED" ? " · CANCELLED" : ""}</legend>
      {fight.additionReason && <p className="text-xs text-amber-800">Reviewed UFCalendar addition · {fight.additionReason}</p>}
      <label className="flex gap-2 text-sm font-semibold"><input type="checkbox" checked={fight.status === "CANCELLED"} onChange={(event) => updateEntry(index, { status: event.target.checked ? "CANCELLED" : "ACTIVE" })} />Confirmed cancelled — exclude both fighters from Picks and Fantasy</label>
      {fight.status === "CANCELLED" && <label className="block text-xs">Cancellation reason / source (required)<input type="text" maxLength={500} value={fight.cancellationReason} onChange={(event) => updateEntry(index, { cancellationReason: event.target.value })} placeholder="Where was the cancellation confirmed?" className="mt-1 block w-full rounded-lg border bg-white p-2" /></label>}
      <div className="flex flex-wrap gap-3">
        {(["fighterAOdds", "fighterBOdds"] as const).map((field) => <label key={field} className="text-xs">{field === "fighterAOdds" ? fight.fighterA : fight.fighterB} odds
          <input type="number" step="1" disabled={fight.status === "CANCELLED"} value={fight[field]} onChange={(event) => updateEntry(index, { [field]: event.target.value })} className="ml-2 w-24 rounded-lg border p-2 disabled:opacity-50" /></label>)}
      </div>
      <label className="block text-xs">Provider fight{fight.status === "CANCELLED" ? " (optional; keep a known match if available)" : ""}<select value={fight.providerFightId} onChange={(event) => updateEntry(index, { providerFightId: event.target.value, swap: false })} className="mt-1 block w-full rounded-lg border p-2">
        <option value="">Choose a verified match</option>{providerFights.map((remote) => <option key={remote.id} value={remote.id}>A: {remote.fighterA} · B: {remote.fighterB}{remote.status === "cancelled" ? " · CANCELLED" : ""}</option>)}
      </select></label>
      <label className="flex gap-2 text-xs"><input type="checkbox" checked={fight.swap} onChange={(event) => updateEntry(index, { swap: event.target.checked })} />Swap provider corners: local A is provider B</label>
    </fieldset>)}
    {issues.length > 0 && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><p className="font-bold">Before approval:</p><ul className="mt-2 list-inside list-disc">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul><p className="mt-2">You can still save an incomplete draft. A cancelled bout must have a reason.</p></div>}
    <button type="button" disabled={busy} onClick={() => submit(false)} className="rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm font-bold disabled:opacity-50">{busy ? "Saving / verifying…" : "Save draft"}</button>
    <label className="flex gap-2 text-sm"><input type="checkbox" disabled={busy} checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />I verified every active fighter, corner, odds value, cancellation and UTC deadline. Open only active bouts for Picks and Fantasy.</label>
    <button type="button" disabled={busy || !reviewed || issues.length > 0} onClick={() => submit(true)} className="rounded-xl bg-neutral-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving / verifying…" : "Approve and open event"}</button>
    {message && <p role="status" className="text-sm font-semibold">{message}</p>}
  </div>;
}
