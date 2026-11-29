import React from "react";
export function ProgressBar({ value, max = 100, label, valueLabel, tone = "gold" }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill = { gold: "var(--grad-gold)", poudre: "var(--poudre-400)", sky: "var(--poudre-400)", live: "var(--rouge-500)" }[tone];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {(label || valueLabel) && <div style={{ display: "flex", justifyContent: "space-between", font: "var(--text-caption)", color: "var(--text-on-dark-2)" }}><span>{label}</span><span style={{ font: "var(--text-mono)", color: "var(--or-300)" }}>{valueLabel}</span></div>}
      <div style={{ height: 8, borderRadius: 4, background: "rgba(247,241,230,.08)", overflow: "hidden" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 4, background: fill, clipPath: "inset(0 " + (100 - pct) + "% 0 0 round 4px)", transition: "clip-path var(--dur-slow) var(--ease-out)" }}></div>
      </div>
    </div>
  );
}