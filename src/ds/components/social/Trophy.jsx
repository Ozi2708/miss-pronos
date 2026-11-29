import React from "react";
import { Avatar } from "./Avatar.jsx";
import { Icon } from "../core/Icon.jsx";
// Un trophée de fin de soirée. state : "won" (attribué), "provisional" (tenant provisoire), "locked" (se dévoile plus tard), "empty" (personne).
export function Trophy({ icon = "trophy", title, rule, winners = [], value, state = "won", highlight, lockedLabel = "Se dévoile au couronnement", emptyLabel = "Personne cette fois" }) {
  const won = state === "won", locked = state === "locked";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14, borderRadius: "var(--r-md)", background: highlight ? "rgba(201,165,90,.12)" : "rgba(247,241,230,.03)", border: "1px solid " + (highlight ? "var(--or-500)" : "var(--line-dark)"), boxShadow: highlight && won ? "0 8px 24px rgba(201,165,90,.16)" : "none", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span key={state} className={won ? "mp-coin" : undefined} style={{ width: 40, height: 40, flexShrink: 0, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: won ? "var(--grad-gold)" : "transparent", border: won ? "none" : "1px solid " + (locked ? "rgba(247,241,230,.18)" : "var(--or-500)"), color: won ? "var(--on-accent)" : locked ? "var(--text-on-dark-3)" : "var(--or-300)" }}>
          <Icon name={locked ? "lock-simple" : icon} weight={won ? "fill" : "regular"} size={19} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ font: "500 17px/1.15 var(--font-display)", color: locked ? "var(--text-on-dark-2)" : "var(--text-on-dark)", textWrap: "balance" }}>{title}</div>
          {state === "provisional" && <div style={{ marginTop: 3, font: "600 10px/1.3 var(--font-ui)", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--or-300)" }}>Provisoire</div>}
        </div>
      </div>
      <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)", textWrap: "pretty" }}>{rule}</div>
      {locked ? <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)", display: "flex", alignItems: "center", gap: 6 }}><Icon name="clock" size={13} />{lockedLabel}</div>
        : winners.length ? <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <span style={{ display: "inline-flex" }}>{winners.slice(0, 3).map((n, i) => <span key={n} style={{ marginLeft: i ? -8 : 0, borderRadius: "50%", boxShadow: "0 0 0 2px var(--nuit-900)" }}><Avatar name={n} size={26} /></span>)}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: "700 13px/1.2 var(--font-ui)", color: "var(--text-on-dark)" }}>{winners.join(", ")}</div>
              {value && <div style={{ font: "var(--text-caption)", color: "var(--or-300)", marginTop: 2 }}>{value}</div>}
            </div>
          </div>
        : <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)" }}>{emptyLabel}</div>}
    </div>
  );
}
