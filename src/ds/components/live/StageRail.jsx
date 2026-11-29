import React from "react";
import { Icon } from "../core/Icon.jsx";
// Fil de la soirée : les étapes de la compétition (pas l'ordre des tableaux, qui n'est pas connu à l'avance).
export function StageRail({ stages, current = 0, onSelect }) {
  const ref = React.useRef(null);
  React.useEffect(() => { const el = ref.current && ref.current.querySelector("[aria-current]"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); }, [current]);
  return (
    <div ref={ref} className="scroll" style={{ display: "flex", alignItems: "center", gap: 6, overflowX: "auto" }}>
      {stages.map((s, i) => {
        const done = i < current, live = i === current, onAir = live && s.live !== false;
        return (
          <React.Fragment key={s.id}>
            {i > 0 && <span style={{ flex: "0 0 8px", height: 1, background: i <= current ? "var(--or-600)" : "rgba(247,241,230,.18)", transition: "background var(--dur-base) ease" }}></span>}
            <button type="button" onClick={onSelect ? () => onSelect(i) : undefined} aria-current={live ? "step" : undefined} className={onSelect ? "mp-press" : undefined}
              style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 6, height: 32, padding: "0 11px", borderRadius: 999, cursor: onSelect ? "pointer" : "default", font: "700 12px/1 var(--font-ui)", whiteSpace: "nowrap", transition: "transform var(--dur-press) var(--ease-out), background var(--dur-base) ease, color var(--dur-base) ease, border-color var(--dur-base) ease",
                background: onAir ? "var(--rouge-500)" : live ? "rgba(201,165,90,.16)" : done ? "rgba(201,165,90,.12)" : "transparent", color: onAir ? "#fff" : live || done ? "var(--or-300)" : "var(--text-on-dark-2)",
                border: "1px solid " + (onAir ? "var(--rouge-500)" : live ? "var(--or-500)" : done ? "var(--line-dark-strong)" : "rgba(247,241,230,.16)") }}>
              {live ? <span className={onAir ? "mp-pulse" : undefined} style={{ color: onAir ? "#fff" : "var(--or-400)", width: 6, height: 6, borderRadius: 3, background: onAir ? "#fff" : "var(--or-400)", boxShadow: onAir ? "0 0 0 3px rgba(255,255,255,.25)" : "0 0 0 3px rgba(201,165,90,.25)" }}></span> : done ? <Icon name="check" size={12} /> : null}
              {s.label}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
