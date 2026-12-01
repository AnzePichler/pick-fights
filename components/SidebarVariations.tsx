"use client";

import { useEffect, useRef, useState } from "react";

const variants = [
  { id: "light", name: "01 Light", description: "Airy navigation · blue accents" },
  { id: "dark", name: "02 Dark", description: "Dark sidebar · bold active tab" },
  { id: "rail", name: "03 Compact", description: "Narrow rail · more room for fights" },
];

export default function SidebarVariations() {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("light");

  useEffect(() => {
    let value = "light";
    try {
      const saved = localStorage.getItem("pickfights-sidebar-variation");
      if (variants.some((variant) => variant.id === saved)) value = saved!;
    } catch { /* Storage may be disabled in private browsers. */ }
    root.current?.closest("header")?.setAttribute("data-sidebar-variant", value);
    // Restore the local design preference after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(value);
  }, []);

  function select(value: string) {
    setSelected(value);
    root.current?.closest("header")?.setAttribute("data-sidebar-variant", value);
    try { localStorage.setItem("pickfights-sidebar-variation", value); } catch { /* Optional preference only. */ }
  }

  return (
    <div ref={root} className="pf-sidebar-variations" aria-label="Local sidebar designs">
      <span>LOCAL DESIGN LAB</span>
      <div>
        {variants.map((variant) => (
          <button key={variant.id} type="button" aria-pressed={selected === variant.id} title={variant.description} onClick={() => select(variant.id)}>
            {variant.name}
          </button>
        ))}
      </div>
      <small>{variants.find((variant) => variant.id === selected)?.description}</small>
    </div>
  );
}
