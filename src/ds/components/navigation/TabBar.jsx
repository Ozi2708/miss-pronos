import React from "react";
import { Icon } from "../core/Icon.jsx";
import { useReducedMotion } from "../core/Motion.jsx";
// Barre d'onglets : un filet doré glisse d'un onglet à l'autre (transform seul, ease-in-out, interruptible) ;
// le point « direct » reste fixe (seule l'étape en cours du fil pulse, pendant le show).
export function TabBar({ items, active, onChange }) {
  const reduced = useReducedMotion();
  const n = items.length, i = Math.max(0, items.findIndex(it => it.id === active));
  return (
    <nav style={{ position: "relative", display: "flex", justifyContent: "space-around", alignItems: "stretch", height: "var(--tabbar-h)", padding: "8px 8px 18px", background: "rgba(6,10,28,.82)", backdropFilter: "var(--blur-bar)", WebkitBackdropFilter: "var(--blur-bar)", borderTop: "1px solid var(--line-dark)" }}>
      <span aria-hidden="true" style={{ position: "absolute", top: -1, left: 8, width: "calc((100% - 16px) / " + n + ")", height: 3, display: "flex", justifyContent: "center", transform: "translateX(" + i * 100 + "%)", transition: reduced ? "none" : "transform 250ms var(--ease-in-out)", pointerEvents: "none" }}>
        <span style={{ width: 28, height: 3, borderRadius: "0 0 3px 3px", background: "var(--grad-gold)", boxShadow: "0 0 14px rgba(201,165,90,.7)" }}></span>
      </span>
      {items.map(it => {
        const on = it.id === active;
        return (
          <button key={it.id} type="button" onClick={() => onChange && onChange(it.id)} aria-current={on ? "page" : undefined} className="mp-press"
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, background: "none", border: "none", cursor: "pointer", color: on ? "var(--or-400)" : "var(--text-on-dark-3)", font: "700 10.5px/1 var(--font-ui)", letterSpacing: ".02em", position: "relative", transition: "transform var(--dur-press) var(--ease-out), color var(--dur-base) ease" }}>
            {it.live && <span style={{ position: "absolute", top: 2, left: "calc(50% + 8px)", width: 8, height: 8, borderRadius: 4, color: "var(--rouge-500)", background: "var(--rouge-500)", boxShadow: "0 0 0 2px var(--nuit-950)" }}></span>}
            <Icon name={it.icon} size={24} weight={on ? "fill" : "regular"} />
            {it.label}
          </button>
        );
      })}
    </nav>
  );
}
