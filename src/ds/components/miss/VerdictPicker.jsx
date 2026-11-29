import React from "react";
import { Icon } from "../core/Icon.jsx";
const OPTS = [
  { value: "loin", label: "Ira loin", icon: "crown-simple", c: "var(--or-500)", on: "var(--grad-gold)", ink: "var(--on-accent)" },
  { value: "peut-etre", label: "Peut-être", icon: "sparkle", c: "var(--poudre-400)", on: "var(--poudre-400)", ink: "var(--nuit-950)" },
  { value: "non", label: "Pas cette année", icon: "coat-hanger", c: "var(--ivoire-500)", on: "var(--ivoire-300)", ink: "var(--nuit-950)" }
];
export function VerdictPicker({ value, onChange, compact }) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {OPTS.map(o => {
        const on = value === o.value;
        return (
          <button key={o.value} onClick={() => onChange && onChange(on ? null : o.value)} aria-pressed={on}
            style={{ flex: 1, minHeight: 44, padding: compact ? "6px 6px" : "10px 8px", display: "flex", flexDirection: compact ? "row" : "column", alignItems: "center", justifyContent: "center", gap: compact ? 6 : 5, borderRadius: "var(--r-md)", cursor: "pointer", font: "700 12px/1.1 var(--font-ui)", transition: "all var(--dur-base) var(--ease-spring)",
              background: on ? o.on : "rgba(247,241,230,.04)", color: on ? o.ink : o.c, border: on ? "1px solid transparent" : "1px solid rgba(247,241,230,.12)", transform: on ? "scale(1.03)" : "none" }}>
            <Icon name={o.icon} size={compact ? 16 : 20} weight={on ? "fill" : "regular"} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}