"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const messages: Record<string, string> = {
  review: "Draft ready for review below. Nothing has been published.",
  "not-due": "Save the current event as completed and settle every active fight first. The event also needs a provider mapping.",
  disabled: "Event preparation is disabled.",
  running: "An import is already running. Refresh shortly to see its result.",
  failed: "Import failed or is waiting for its retry time. Check the queue below for details.",
  approved: "This event’s next draft has already been approved.",
  pending: "Import is queued. Another request may be starting it; refresh shortly.",
};

export default function ImportNextEvent() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/preparations/run", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Import failed.");
      setMessage(messages[body.state] ?? "Check the import queue for the latest status.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-4">
    <button type="button" onClick={run} disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
      {busy ? "Importing…" : "Import now"}
    </button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </div>;
}
