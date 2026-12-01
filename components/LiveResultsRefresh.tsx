"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

type Status = { eventId: string; version: number; startsAt: string; lastSyncAt: string | null; enabled: boolean; needsReview: boolean; completed: boolean };

export default function LiveResultsRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const version = useRef<string | null>(null);
  const relevant = ["/picks", "/leaderboard", "/events", "/my-picks"].includes(pathname) || pathname.startsWith("/users/");

  useEffect(() => {
    if (!relevant) return;
    const controller = new AbortController();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 60 * 60_000;
    async function check() {
      try {
        if (document.visibilityState === "hidden") return;
        const response = await fetch("/api/events/live", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: { event: Status | null } = await response.json();
        if (stopped) return;
        const untilStart = data.event ? new Date(data.event.startsAt).getTime() - Date.now() : 0;
        delay = !data.event || data.event.completed || !data.event.enabled ? 60 * 60_000
          : untilStart > 0 ? Math.min(untilStart, 60 * 60_000) : 6 * 60_000;
        if (data.event) {
          const current = `${data.event.eventId}:${data.event.version}`;
          const stored = version.current ?? sessionStorage.getItem("pickfights-result-version");
          if (stored && stored !== current) router.refresh();
          version.current = current;
          sessionStorage.setItem("pickfights-result-version", current);
        }
      } catch {
        // Keep the last saved results until the next successful refresh.
      } finally {
        if (!stopped) timer = setTimeout(check, delay);
      }
    }
    void check();
    return () => { stopped = true; controller.abort(); clearTimeout(timer); };
  }, [relevant, router]);

  return null;
}
