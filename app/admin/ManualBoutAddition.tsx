"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { labels, numeric, empty } from "./FighterManagement";

export default function ManualBoutAddition({ preparationId, version = 0, eventId }: { preparationId?: string; version?: number; eventId?: string }) {
  const router = useRouter();
  const [fighters, setFighters] = useState([{ ...empty }, { ...empty }]);
  const [odds, setOdds] = useState(["", ""]);
  const [reason, setReason] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [isTitleFight, setTitle] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function importProfile(index: number) {
    const fighter = fighters[index];
    if (!fighter.profileUrl.trim()) return;
    setBusy(true); setMessage(""); setReviewed(false);
    try {
      const response = await fetch("/api/admin/fighters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "preview", url: fighter.profileUrl.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setFighters((current) => current.map((entry, i) => i === index ? { ...entry, ...Object.fromEntries(Object.entries(data.profile).filter(([, value]) => value != null).map(([key, value]) => [key, String(value)])), profileUrl: data.profileUrl } : entry));
      setMessage(`Corner ${index === 0 ? "A" : "B"}: UFC details imported. Review the fighter identity and values before saving.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not import UFC profile."); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const fields = fighters.map((fighter) => Object.fromEntries(Object.entries(fighter).map(([key, value]) => [key, value.trim() ? numeric.has(key) ? Number(value) : value.trim() : null])));
      const response = await fetch("/api/admin/preparations/manual-bout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        preparationId, eventId, version, reviewed, reason, sourceUrl, isTitleFight, fighterA: fields[0], fighterB: fields[1],
        fighterAOdds: odds[0].trim() ? Number(odds[0]) : null, fighterBOdds: odds[1].trim() ? Number(odds[1]) : null,
      }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setFighters([{ ...empty }, { ...empty }]); setOdds(["", ""]); setReviewed(false); setReason(""); setSourceUrl(""); setTitle(false);
      setMessage(eventId ? "Fight added to the open event. Existing picks, teams and deadline are unchanged. Review its mapping in sync settings before results polling." : "Fight added to draft. Existing fighter profiles were reused without changes. Review details and provider mappings before approval.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not add fight."); }
    finally { setBusy(false); }
  }
  const missingRequirements = [
    ...fighters.flatMap((fighter, index) => fighter.name.trim() ? [] : [`Enter Corner ${index === 0 ? "A" : "B"}'s fighter name.`]),
    ...(!sourceUrl.trim() ? ["Enter a supporting source URL."] : []),
    ...(reason.trim().length < 5 ? ["Enter announcement details of at least 5 characters."] : []),
    ...(!reviewed ? ["Confirm the matchup verification above."] : []),
  ];
  return <details className="rounded-xl border border-neutral-200 p-4">
    <summary className="cursor-pointer font-bold">Add a fight manually</summary>
    <p className="mt-2 text-sm text-neutral-600">Paste each official UFC athlete URL to import their details when leaving the field. Review the imported identities and provide a supporting source, such as the official announcement. Only names are required for fighter profiles; leave unknown details blank. Existing profiles are reused without changes. {eventId ? "This adds the bout to the open event immediately. Existing picks, teams and the deadline stay unchanged. Review provider mapping in sync settings afterward." : "This saves an unpublished draft. Approval still requires fresh official-card and provider verification."}</p>
    <fieldset disabled={busy} className="mt-4 space-y-4" onChange={() => setReviewed(false)}>
      <div className="grid gap-4 lg:grid-cols-2">{fighters.map((fighter, index) => <fieldset key={index} className="min-w-0 space-y-3 rounded-xl bg-neutral-50 p-3">
        <legend className="font-bold">Corner {index === 0 ? "A" : "B"}</legend>
        {Object.entries(labels).map(([key, label]) => <label key={key} className="block text-sm">{label}{key === "name" ? " (required)" : ""}<input type={numeric.has(key) ? "number" : "text"} value={fighter[key as keyof typeof empty]} onBlur={key === "profileUrl" ? () => importProfile(index) : undefined} onChange={(e) => setFighters((current) => current.map((f, i) => i === index ? { ...f, [key]: e.target.value } : f))} className="mt-1 block w-full rounded-lg border p-2" /></label>)}
        <label className="block text-sm">American odds<input type="number" value={odds[index]} onChange={(e) => setOdds((current) => current.map((n, i) => i === index ? e.target.value : n))} className="mt-1 block w-full rounded-lg border p-2" /></label>
      </fieldset>)}</div>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={isTitleFight} onChange={(e) => setTitle(e.target.checked)} />Confirmed championship bout</label>
      <label className="block text-sm">Supporting source URL (required)<input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
      <label className="block text-sm">Reason / announcement details (required, at least 5 characters)<input value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
    </fieldset>
    <label className="mt-4 flex gap-2 text-sm"><input type="checkbox" disabled={busy} checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />I verified this matchup, event and both fighter identities and corners.</label>
    <button type="button" aria-describedby={missingRequirements.length ? "manual-bout-requirements" : undefined} disabled={busy || missingRequirements.length > 0} onClick={save} className="mt-3 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : eventId ? "Add fight to open event" : "Add fight to draft"}</button>
    {missingRequirements.length > 0 && <p id="manual-bout-requirements" className="mt-2 text-sm text-neutral-600">To add this fight: {missingRequirements.join(" ")}</p>}
    {message && <p role="status" className="mt-3 text-sm font-semibold">{message}</p>}
  </details>;
}
