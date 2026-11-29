import React from "react";
import { Icon } from "../core/Icon.jsx";
// Carton d'invitation au défilé — l'objet « pari » de la DA « Les Miss et la mode ». Nom technique BoardingPass conservé.
const ST = { open: ["Sur invitation", "var(--poudre-700)"], locked: ["Rideau baissé", "var(--ivoire-700)"], won: ["Gagné", "var(--success-500)"], lost: ["Raté", "var(--rouge-500)"] };
// print : le carton sort de l'imprimante (révélé du haut vers le bas) — quand l'invitation vient d'être complétée.
export function BoardingPass({ title, from = "T31", to, pick, points, code, gate, status = "open", passenger, print }) {
  const [stLabel, stColor] = ST[status] || ST.open;
  const notch = { position: "absolute", width: 22, height: 22, borderRadius: "50%", background: "var(--bg-app)", left: "calc(70% - 11px)" };
  const field = { font: "500 10px/1 var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ivoire-500)", marginBottom: 4 };
  return (
    <div className={print ? "mp-print" : undefined} style={{ position: "relative", display: "flex", borderRadius: "var(--r-md)", background: "var(--surface-paper)", color: "var(--text-on-paper)", boxShadow: "var(--sh-paper)", overflow: "hidden", minHeight: 132 }}>
      <div style={{ position: "relative", flex: "0 0 70%", minWidth: 0, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, borderRight: "2px dashed var(--ivoire-300)" }}>
        <span style={{ position: "absolute", inset: 6, border: "1px solid rgba(201,165,90,.55)", borderRadius: 8, pointerEvents: "none" }}></span>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 8, rowGap: 4 }}>
          <span style={{ font: "var(--text-eyebrow)", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--or-700)", whiteSpace: "nowrap" }}>{title}</span>
          <span style={{ font: "var(--text-eyebrow)", letterSpacing: ".1em", textTransform: "uppercase", color: stColor, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", flexShrink: 0 }}><span style={{ width: 6, height: 6, borderRadius: 3, background: stColor }}></span>{stLabel}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ font: "italic 500 26px/1 var(--font-display)", letterSpacing: ".02em" }}>{from}</span>
          <span style={{ flex: 1, display: "flex", alignItems: "center", gap: 4, color: "var(--ivoire-500)" }}><span style={{ flex: 1, borderTop: "1px solid currentColor" }}></span><Icon name="high-heel" weight="fill" size={16} color="var(--poudre-700)" /><span style={{ flex: 1, borderTop: "1px solid currentColor" }}></span></span>
          <span style={{ font: "italic 500 26px/1 var(--font-display)", letterSpacing: ".02em" }}>{to}</span>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <div style={{ minWidth: 0, flex: 1 }}><div style={field}>Mon choix</div><div style={{ font: "700 14px/1.2 var(--font-ui)", textWrap: "balance" }}>{pick}</div></div>
          {passenger && <div><div style={field}>Invité·e</div><div style={{ font: "700 14px/1.2 var(--font-ui)" }}>{passenger}</div></div>}
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: "14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center", textAlign: "center", background: "var(--surface-paper-2)" }}>
        <div style={{ font: "500 10px/1 var(--font-mono)", letterSpacing: ".1em", color: "var(--ivoire-500)" }}>{gate ? "RANG " + gate : "GAIN"}</div>
        <div style={{ font: "600 30px/1 var(--font-display)", color: status === "lost" ? "var(--ivoire-500)" : "var(--or-700)", textDecoration: status === "lost" ? "line-through" : "none" }}>+{points}</div>
        <div style={{ font: "500 10px/1 var(--font-mono)", letterSpacing: ".12em", color: "var(--ivoire-700)" }}>{code}</div>
      </div>
      <span style={{ ...notch, top: -11 }}></span><span style={{ ...notch, bottom: -11 }}></span>
    </div>
  );
}
