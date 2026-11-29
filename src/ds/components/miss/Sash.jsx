import React from "react";
export function Sash({ region, size = "md", angle = -4, style }) {
  const base = { xs: 6, sm: 7.5, md: 9.5, lg: 12 }[size] || 9.5;
  const len = ("Miss " + region).length;
  const fs = Math.max(6, base * Math.min(1, 14 / len));
  const ls = len > 16 ? ".06em" : ".16em";
  return (
    <div style={{ background: "linear-gradient(180deg,#FFFFFF 0%,var(--ivoire-100) 55%,var(--ivoire-200) 100%)", borderTop: "1px solid var(--or-500)", borderBottom: "1px solid var(--or-500)", padding: (fs * 0.4) + "px 8px", transform: "rotate(" + angle + "deg)", boxShadow: "0 2px 6px rgba(3,6,20,.3)", opacity: 0.94, textAlign: "center", ...style }}>
      <span style={{ font: "600 " + fs + "px/1 var(--font-display)", letterSpacing: ls, textTransform: "uppercase", color: "var(--nuit-800)", whiteSpace: "nowrap" }}>Miss{"\u00a0"}{region}</span>
    </div>
  );
}