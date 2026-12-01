"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PreparationRetry({ preparationId }: { preparationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function retry() {
    if (!window.confirm("Discard this unpublished draft and queue a fresh import? This permanently discards saved odds, mappings and draft cancellations. Entries and protected results are never deleted.")) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/preparations", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preparationId }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setMessage("Queued. The next idle cron invocation will prepare a fresh draft.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Retry failed."); }
    finally { setBusy(false); }
  }
  return <div className="mt-4"><button type="button" disabled={busy} onClick={retry} className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50">{busy ? "Queuing…" : "Refresh / retry import"}</button>{message && <p role="status" className="mt-2 text-sm">{message}</p>}</div>;
}
