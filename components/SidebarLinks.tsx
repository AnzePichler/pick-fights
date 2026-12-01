"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const sidebarStorageKey = "pickfights-sidebar-collapsed";
const sidebarChangeEvent = "pickfights-sidebar-change";
let collapsedPreference = false;

function subscribeSidebar(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(sidebarChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(sidebarChangeEvent, onChange);
  };
}

function getSidebarSnapshot() {
  try {
    collapsedPreference = window.localStorage.getItem(sidebarStorageKey) === "true";
  } catch {
    // Keep navigation working when browser storage is unavailable.
  }
  return collapsedPreference;
}

function toggleSidebar(collapsed: boolean) {
  collapsedPreference = !collapsed;
  try {
    window.localStorage.setItem(sidebarStorageKey, String(collapsedPreference));
  } catch {
    // The in-memory preference still survives client-side navigation.
  }
  window.dispatchEvent(new Event(sidebarChangeEvent));
}

const links = [
  ["/picks", "Picks"],
  ["/fantasy", "Fantasy"],
  ["/events", "Events"],
  ["/my-picks", "Pick history"],
  ["/leaderboard", "Leaderboard"],
];

export default function SidebarLinks({ admin, picksView, canViewOthers = false }: { admin: boolean; picksView?: "mine" | "others"; canViewOthers?: boolean }) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => false);
  return (
    <div className={`pf-sidebar-links${collapsed ? " is-collapsed" : ""}`}>
      <button className="pf-sidebar-toggle" type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => toggleSidebar(collapsed)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M9 4v16" />
          <path d={collapsed ? "m13 9 3 3-3 3" : "m16 9-3 3 3 3"} />
        </svg>
      </button>
      {(admin ? [...links, ["/admin", "Admin"]] : links).map(([href, label]) => (
        <div key={href} className="pf-nav-group"><Link href={href} title={label} data-admin-link={href === "/admin" || undefined} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
          <NavIcon href={href} />
          <span>{label}</span>
        </Link>
        {href === "/picks" && picksView && <div className="pf-picks-subnav" aria-label="Picks views">
          <Link href="/picks" aria-current={picksView === "mine" ? "page" : undefined}>Mine</Link>
          {canViewOthers && <Link href="/picks?view=others" aria-current={picksView === "others" ? "page" : undefined}>Others</Link>}
        </div>}
        </div>
      ))}
    </div>
  );
}

function NavIcon({ href }: { href: string }) {
  const paths: Record<string, string> = {
    // An octagon and tick for picks; a five-person formation for Fantasy.
    "/admin": "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1Z",
    "/picks": "M8 3h8l5 5v8l-5 5H8l-5-5V8Z M8 12l3 3 5-6",
    "/fantasy": "M10 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M18 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M6 15a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M14 15a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M22 15a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M5 10h6 M13 10h6 M1 20h6 M9 20h6 M17 20h6",
    "/events": "M7 2v4 M17 2v4 M3 9h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M8 13h2v2H8Z M14 13h2v2h-2Z",
    "/my-picks": "M4 7a9 9 0 1 1-1 9 M4 2v5h5 M12 7v5l3 2",
    "/leaderboard": "M3 21V11h6v10 M9 21V4h6v17 M15 21v-7h6v7 M1 21h22",
  };
  if (!paths[href]) return null;
  return <svg className="pf-mobile-nav-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[href]} /></svg>;
}
