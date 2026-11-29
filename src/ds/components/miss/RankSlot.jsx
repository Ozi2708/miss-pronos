import React from "react";
import { Icon } from "../core/Icon.jsx";
import { missLabel } from "./MissPortrait.jsx";
export function RankSlot({ rank, label, miss, onClick, onRemove, highlight }) {
  const crown = rank === 1;
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "8px 12px 8px 8px", borderRadius: "var(--r-md)", cursor: onClick ? "pointer" : undefined,
      background: miss ? (crown ? "linear-gradient(90deg,rgba(201,165,90,.22),rgba(201,165,90,.04))" : "var(--surface-1)") : "transparent",
      border: miss ? "1px solid " + (crown || highlight ? "var(--line-dark-strong)" : "var(--line-dark)") : "1px dashed rgba(247,241,230,.22)" }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: miss ? (crown ? "var(--grad-gold)" : "rgba(201,165,90,.12)") : "rgba(247,241,230,.04)", color: crown && miss ? "var(--on-accent)" : "var(--or-400)", font: "600 22px/1 var(--font-display)" }}>
        {crown ? <Icon name="crown-simple" weight="fill" size={22} /> : rank}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ font: "var(--text-eyebrow)", letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-on-dark-3)", marginBottom: 3 }}>{label}</div>
        {miss
          ? <div style={{ font: "500 18px/1.15 var(--font-display)", color: "var(--text-on-dark)", textWrap: "balance" }}>{missLabel(miss)}</div>
          : <div style={{ font: "600 14px/1.2 var(--font-ui)", color: "var(--text-on-dark-3)" }}>Choisir une Miss…</div>}
      </div>
      {miss && onRemove ? <button type="button" aria-label="Retirer" onClick={e => { e.stopPropagation(); onRemove(); }} style={{ background: "none", border: "none", color: "var(--text-on-dark-3)", cursor: "pointer", width: 48, height: 48, margin: "-8px -10px -8px 0", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="x" size={16} /></button>
        : <Icon name={miss ? "dots-six-vertical" : "plus"} size={18} color="var(--text-on-dark-3)" />}
    </div>
  );
}