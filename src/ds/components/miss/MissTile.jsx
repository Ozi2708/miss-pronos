import React from "react";
import { Icon } from "../core/Icon.jsx";
// Vignette de sélection rapide : visage carré + région en dessous, pour retrouver une Miss en un coup d'œil (grilles de 4).
export function MissTile({ miss, width = 80, selected, note, dim, onClick }) {
  const fr = n => n.toFixed(1).replace(".", ",");
  const initials = (miss.region || "").split(/[\s-]+/).filter(Boolean).slice(0, 2).map(s => s[0]).join("");
  return (
    <button type="button" onClick={onClick} aria-pressed={selected ? true : undefined} aria-label={"Miss " + miss.region} className={onClick ? "mp-press" : undefined}
      style={{ width, padding: 0, background: "none", border: "none", cursor: onClick ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", gap: 5, opacity: dim ? 0.35 : 1, transition: "opacity var(--dur-base) var(--ease-out), transform var(--dur-press) var(--ease-out)" }}>
      <span style={{ position: "relative", width, height: width, flexShrink: 0 }}>
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "var(--r-md)", boxShadow: "0 0 0 2px var(--or-400), var(--glow-gold)", opacity: selected ? 1 : 0, transform: selected ? "none" : "scale(1.08)", transition: "opacity 180ms var(--ease-out), transform 180ms var(--ease-out)", pointerEvents: "none" }}></span>
      <span style={{ position: "absolute", inset: 0, borderRadius: "var(--r-md)", overflow: "hidden", background: "radial-gradient(90% 60% at 50% 30%,var(--nuit-600),var(--nuit-800) 70%)", boxShadow: "0 0 0 1px var(--line-dark)" }}>
        {miss.photo
          ? <img src={miss.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 6%" }} />
          : <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", font: "italic 500 " + Math.round(width * 0.36) + "px/1 var(--font-display)", color: "rgba(233,214,168,.28)" }}>{initials}</span>}
        {note != null && <span style={{ position: "absolute", left: 4, bottom: 4, display: "inline-flex", alignItems: "center", gap: 3, padding: "3px 5px", borderRadius: 7, background: "rgba(6,10,28,.8)", color: "var(--or-300)", font: "700 11px/1 var(--font-ui)" }}><Icon name="crown-simple" weight="fill" size={10} />{fr(note)}</span>}
        {(onClick || selected) && <span aria-hidden="true" style={{ position: "absolute", right: 4, bottom: 4, width: 22, height: 22, borderRadius: "50%", background: "var(--grad-gold)", color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 6px rgba(0,0,0,.4)", opacity: selected ? 1 : 0, transform: selected ? "none" : "scale(.9)", transition: "opacity 160ms var(--ease-out), transform 160ms var(--ease-out)" }}><Icon name="check" size={13} /></span>}
      </span>
      </span>
      <span style={{ width: "100%", font: "700 11.5px/1.15 var(--font-ui)", color: selected ? "var(--or-300)" : "var(--text-on-dark)", transition: "color var(--dur-base) ease", textAlign: "center", textWrap: "balance", overflowWrap: "anywhere" }}>{String(miss.region || "").replace(" & ", "\u00a0& ")}</span>
    </button>
  );
}
