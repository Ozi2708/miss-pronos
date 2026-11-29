import React from "react";
import { Icon } from "./Icon.jsx";
export function Chip({ selected, icon, count, children, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={!!selected} className="mp-press"
      style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: "var(--r-pill)", cursor: "pointer", font: "600 13px/1 var(--font-ui)", whiteSpace: "nowrap", transition: "transform var(--dur-press) var(--ease-out), background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast)",
        background: selected ? "var(--ivoire-50)" : "rgba(247,241,230,.05)", color: selected ? "var(--nuit-900)" : "var(--text-on-dark-2)", border: selected ? "1px solid var(--ivoire-50)" : "1px solid rgba(247,241,230,.14)" }}>
      {icon && <Icon name={icon} size={15} weight={selected ? "fill" : "regular"} />}
      {children}
      {count != null && <span style={{ font: "var(--text-mono)", opacity: 0.6 }}>{count}</span>}
    </button>
  );
}