import React from "react";
const T = {
  gold: { background: "rgba(201,165,90,.16)", color: "var(--or-300)", border: "1px solid rgba(201,165,90,.4)" },
  live: { background: "var(--rouge-500)", color: "#fff", border: "1px solid var(--rouge-500)" },
  poudre: { background: "rgba(235,179,194,.14)", color: "var(--poudre-400)", border: "1px solid rgba(235,179,194,.4)" },
  sky: { background: "rgba(235,179,194,.14)", color: "var(--poudre-400)", border: "1px solid rgba(235,179,194,.4)" },
  success: { background: "rgba(46,158,106,.16)", color: "#7FD6AA", border: "1px solid rgba(46,158,106,.45)" },
  neutral: { background: "rgba(247,241,230,.06)", color: "var(--text-on-dark-2)", border: "1px solid rgba(247,241,230,.14)" },
  paper: { background: "var(--nuit-900)", color: "var(--ivoire-50)", border: "1px solid var(--nuit-900)" }
};
export function Badge({ tone = "gold", dot, children }) {
  return (
    <span style={{ ...T[tone], display: "inline-flex", alignItems: "center", gap: 6, height: 22, padding: "0 9px", borderRadius: "var(--r-pill)", font: "var(--text-eyebrow)", letterSpacing: ".12em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: 3, background: "currentColor", boxShadow: tone === "live" ? "0 0 0 3px rgba(255,255,255,.25)" : "none" }}></span>}
      {children}
    </span>
  );
}