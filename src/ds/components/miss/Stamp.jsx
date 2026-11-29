import React from "react";
// Griffe couture (étiquette tissée, surpiqûre en pointillés) — résultats et étapes. Nom technique Stamp conservé.
const T = { gold: "var(--or-400)", live: "var(--rouge-500)", poudre: "var(--poudre-400)", sky: "var(--poudre-400)", ink: "var(--nuit-700)", success: "#5CC795" };
// slam : la griffe s'appose d'un coup (ressort), pour un résultat qui vient de tomber.
export function Stamp({ label, sub, tone = "gold", rotate = -6, size = 92, slam, delay = 0 }) {
  const c = T[tone] || tone;
  return (
    <div className={slam ? "mp-stamp" : undefined} style={{ animationDelay: slam ? delay + "ms" : undefined, width: size, height: Math.round(size * 0.62), borderRadius: 4, border: "2px solid " + c, padding: 3, transform: "rotate(" + rotate + "deg)", color: c, flexShrink: 0, opacity: 0.92 }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 2, border: "1px dashed " + c, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, textAlign: "center" }}>
        <span style={{ font: "700 " + Math.round(size * 0.17) + "px/1 var(--font-display)", letterSpacing: ".08em", textTransform: "uppercase" }}>{label}</span>
        {sub && <span style={{ font: "500 " + Math.max(8, Math.round(size * 0.095)) + "px/1 var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase" }}>{sub}</span>}
      </div>
    </div>
  );
}
