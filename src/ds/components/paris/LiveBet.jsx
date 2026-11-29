import React from "react";
import { Icon } from "../core/Icon.jsx";
import { Badge } from "../core/Badge.jsx";
export function LiveBet({ question, segment, options, selected, onSelect, points = 10, status = "open", endsIn, answer }) {
  const locked = status !== "open";
  return (
    <div style={{ borderRadius: "var(--r-lg)", padding: 18, background: "var(--surface-1)", boxShadow: status === "open" ? "var(--glow-live)" : "var(--sh-card)", display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {status === "open" ? <Badge tone="live" dot>En direct</Badge> : status === "won" ? <Badge tone="success">Gagné</Badge> : status === "lost" ? <Badge tone="neutral">Raté</Badge> : <Badge tone="neutral">Fermé</Badge>}
        {segment && <span style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)" }}>{segment}</span>}
        <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, font: "var(--text-mono)", color: "var(--or-300)" }}>{endsIn != null && status === "open" ? <><Icon name="timer" size={14} />{endsIn}s</> : null}<span style={{ marginLeft: 6 }}>+{points} pts</span></span>
      </div>
      <div style={{ font: "500 22px/1.2 var(--font-display)", color: "var(--text-on-dark)", textWrap: "pretty" }}>{question}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {options.map(o => {
          const on = selected === o.id, right = answer === o.id;
          return (
            <button key={o.id} disabled={locked} onClick={() => onSelect && onSelect(o.id)}
              style={{ position: "relative", overflow: "hidden", minHeight: 48, padding: "0 14px", display: "flex", alignItems: "center", gap: 10, borderRadius: "var(--r-md)", cursor: locked ? "default" : "pointer", textAlign: "left", font: "700 15px/1.2 var(--font-ui)",
                background: on ? "rgba(201,165,90,.14)" : "rgba(247,241,230,.04)", color: "var(--text-on-dark)", border: "1px solid " + (right ? "#5CC795" : on ? "var(--or-400)" : "rgba(247,241,230,.12)") }}>
              {o.pct != null && locked && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: o.pct + "%", background: right ? "rgba(46,158,106,.2)" : "rgba(247,241,230,.06)" }}></span>}
              <span style={{ position: "relative", width: 20, height: 20, borderRadius: 10, border: "2px solid " + (on ? "var(--or-400)" : "rgba(247,241,230,.3)"), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{on && <span style={{ width: 10, height: 10, borderRadius: 5, background: "var(--or-400)" }}></span>}</span>
              <span style={{ position: "relative", flex: 1 }}>{o.label}</span>
              {o.pct != null && locked && <span style={{ position: "relative", font: "var(--text-mono)", color: "var(--text-on-dark-2)" }}>{o.pct}%</span>}
              {right && <Icon name="check-circle" weight="fill" size={18} color="#5CC795" style={{ position: "relative" }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}