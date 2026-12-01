"use client";

import { Switch } from "./ui/switch";
import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("pickfights-theme-change", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => { window.removeEventListener("pickfights-theme-change", callback); observer.disconnect(); };
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark", () => false);
  return <div className="pf-theme-toggle"><span aria-hidden="true">{dark ? "☾" : "☀"}</span><label className="pf-theme-label" htmlFor="dark-mode">Dark mode</label><Switch id="dark-mode" checked={dark} aria-label="Dark mode" onCheckedChange={(checked) => {
    const theme = checked ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("pickfights-theme", theme); } catch { /* Session preference still applies. */ }
    window.dispatchEvent(new Event("pickfights-theme-change"));
  }} /></div>;
}
