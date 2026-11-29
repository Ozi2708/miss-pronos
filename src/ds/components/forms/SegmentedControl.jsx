import React from "react";
import { useReducedMotion } from "../core/Motion.jsx";
// Onglets segmentés. L'état actif est une copie de la rangée (fond + texte actifs) découpée en clip-path sur l'option choisie :
// posée au-dessus : fond et couleur du texte changent ensemble, sans fondu de couleur décalé. Transition interruptible (on peut changer d'onglet en plein mouvement).
export function SegmentedControl({ options, value, onChange, tone = "dark" }) {
  const paper = tone === "paper";
  const reduced = useReducedMotion();
  const n = options.length, i = Math.max(0, options.findIndex(o => o.value === value));
  const W = "((100% - 8px - " + (n - 1) * 4 + "px) / " + n + ")";
  const left = "calc(4px + " + i + " * (" + W + " + 4px))", right = "calc(100% - 4px - " + (i + 1) + " * " + W + " - " + i * 4 + "px)";
  const row = { position: "absolute", inset: 0, display: "flex", gap: 4, padding: 4, borderRadius: "var(--r-pill)" };
  const label = on => ({ flex: 1, minWidth: 0, height: 40, padding: "0 10px", display: "flex", alignItems: "center", justifyContent: "center", font: "700 13px/1 var(--font-ui)", whiteSpace: "nowrap", color: on ? (paper ? "var(--ivoire-50)" : "var(--on-accent)") : (paper ? "var(--ivoire-700)" : "var(--text-on-dark-2)") });
  return (
    <div role="tablist" style={{ position: "relative", display: "flex", gap: 4, padding: 4, borderRadius: "var(--r-pill)", background: paper ? "var(--ivoire-200)" : "rgba(247,241,230,.06)", border: paper ? "none" : "1px solid rgba(247,241,230,.1)" }}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange && onChange(o.value)} className="mp-press"
            style={{ ...label(false), position: "relative", border: "none", borderRadius: "var(--r-pill)", cursor: "pointer", background: "transparent" }}>
            {o.label}
          </button>
        );
      })}
      <div aria-hidden="true" style={{ ...row, zIndex: 3, pointerEvents: "none", clipPath: "inset(4px " + right + " 4px " + left + " round 999px)", transition: reduced ? "none" : "clip-path 250ms var(--ease-in-out)" }}>
        {options.map(o => <span key={o.value} style={{ ...label(true), borderRadius: "var(--r-pill)", background: paper ? "var(--nuit-900)" : "var(--grad-gold)" }}>{o.label}</span>)}
      </div>
    </div>
  );
}
