import React from "react";
export function TopBar({ eyebrow, title, left, right }) {
  return (
    <header style={{ display: "flex", alignItems: "center", gap: 12, minHeight: "var(--topbar-h)", padding: "8px var(--gutter)" }}>
      {left}
      <div style={{ flex: 1, minWidth: 0 }}>
        {eyebrow && <div style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--ls-eyebrow)", textTransform: "uppercase", color: "var(--text-gold)", marginBottom: 4 }}>{eyebrow}</div>}
        {title && <div style={{ font: "500 26px/1.1 var(--font-display)", color: "var(--text-on-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>}
      </div>
      {right && <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{right}</div>}
    </header>
  );
}