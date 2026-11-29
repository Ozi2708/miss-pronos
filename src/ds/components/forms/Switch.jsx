import React from "react";
export function Switch({ checked, onChange, label, hint, disabled }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 12, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1, minHeight: 44 }}>
      <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {label && <span style={{ font: "600 15px/1.3 var(--font-ui)", color: "var(--text-on-dark)" }}>{label}</span>}
        {hint && <span style={{ font: "var(--text-small)", color: "var(--text-on-dark-3)" }}>{hint}</span>}
      </span>
      <input type="checkbox" checked={!!checked} disabled={disabled} onChange={e => onChange && onChange(e.target.checked)} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
      <span style={{ width: 50, height: 30, borderRadius: 15, padding: 3, flexShrink: 0, background: checked ? "var(--grad-gold)" : "rgba(247,241,230,.14)", transition: "background var(--dur-base)" }}>
        <span style={{ display: "block", width: 24, height: 24, borderRadius: 12, background: checked ? "var(--nuit-900)" : "var(--ivoire-50)", transform: checked ? "translateX(20px)" : "none", transition: "transform var(--dur-base) var(--ease-out)" }}></span>
      </span>
    </label>
  );
}