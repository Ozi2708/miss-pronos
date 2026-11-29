import React from "react";
import { MissPortrait } from "./MissPortrait.jsx";
import { RatingScale } from "./RatingScale.jsx";
import { missLabel } from "./MissPortrait.jsx";
// Chaque critère n'apparaît qu'à l'étape où il devient observable (from : 0 défilés, 1 discours du Top 12, 2 question finale du Top 5).
export const DEFAULT_CRITERIA = [
  { id: "beaute", label: "Beauté", icon: "sparkle", from: 0 },
  { id: "charisme", label: "Charisme", icon: "star", from: 0 },
  { id: "prestance", label: "Prestance & défilé", icon: "person-simple-walk", from: 0 },
  { id: "elocution", label: "Élocution", icon: "microphone-stage", from: 1 },
  { id: "valeurs", label: "Valeurs", icon: "hand-heart", from: 1 },
  { id: "repartie", label: "Répartie", icon: "lightning", from: 2 }
];
const MOMENT = ["", "au discours du Top 12", "à la question finale du Top 5"];
export function Scorecard({ miss, criteria = DEFAULT_CRITERIA, stage = 2, scores = {}, onChange, segment }) {
  const shown = criteria.filter(c => (c.from || 0) <= stage);
  const next = criteria.filter(c => (c.from || 0) > stage);
  const vals = shown.map(c => scores[c.id] || 0).filter(Boolean);
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  return (
    <div style={{ borderRadius: "var(--r-lg)", padding: 16, background: "var(--surface-1)", boxShadow: "var(--sh-card)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <MissPortrait miss={miss} width={72} showSash={false} />
        <div style={{ flex: 1, minWidth: 0 }}>
          {segment && <div style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--ls-eyebrow)", textTransform: "uppercase", color: "var(--text-gold)", marginBottom: 6 }}>{segment}</div>}
          <div style={{ font: "500 " + ((miss.region || "").length > 22 ? 17 : 20) + "px/1.1 var(--font-display)", color: "var(--text-on-dark)", textWrap: "balance" }}>{missLabel(miss)}</div>
          {miss.name && <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)", marginTop: 3 }}>{miss.name}</div>}
        </div>
        <div style={{ textAlign: "center", flexShrink: 0 }}>
          <div style={{ font: "600 34px/1 var(--font-display)", color: avg ? "var(--or-300)" : "var(--text-on-dark-3)" }}>{avg ? avg.toFixed(1).replace(".", ",") : "–"}</div>
          <div style={{ font: "500 10px/1 var(--font-mono)", letterSpacing: ".1em", color: "var(--text-on-dark-3)", marginTop: 4 }}>/ 5</div>
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--line-dark)", paddingTop: 4 }}>
        {shown.map(c => <RatingScale key={c.id} label={c.label} icon={c.icon} size={22} value={scores[c.id] || 0} onChange={v => onChange && onChange({ ...scores, [c.id]: v })} />)}
      </div>
      {next.length > 0 && <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)" }}>{[...new Set(next.map(c => c.from))].map(f => next.filter(c => c.from === f).map(c => c.label).join(" et ") + " : " + MOMENT[f]).join(" · ")}</div>}
    </div>
  );
}