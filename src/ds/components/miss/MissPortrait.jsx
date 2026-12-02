import React from "react";
import { Sash } from "./Sash.jsx";
import { Icon } from "../core/Icon.jsx";
// « Miss Région » sans coupure entre « Miss » et la région, ni avant « & ».
export function missLabel(miss) { return "Miss\u00a0" + String((miss && miss.region) || "").replace(" & ", "\u00a0& "); }
const W = { sm: 96, md: 160, lg: 260 };
export function MissPortrait({ miss, size = "md", width, aspect = "3 / 4", showSash, showName = false, showNumber = false, rank, status, selected, onClick }) {
  const w = width || W[size] || 160;
  const out = status === "out";
  // La photo officielle montre déjà l'écharpe : la bande « Miss Région » ne sert qu'au portrait sans photo.
  const sash = showSash != null ? showSash : !miss.photo;
  const initials = (miss.region || "").split(/[\s-]+/).filter(Boolean).slice(0, 2).map(s => s[0]).join("");
  return (
    <div onClick={onClick} style={{ position: "relative", width: w, aspectRatio: aspect, borderRadius: w < 120 ? "var(--r-md)" : "var(--r-lg)", overflow: "hidden", flexShrink: 0, cursor: onClick ? "pointer" : undefined,
      background: "radial-gradient(90% 60% at 50% 30%,var(--nuit-600),var(--nuit-800) 70%)", boxShadow: selected ? "var(--glow-gold)" : "0 0 0 1px var(--line-dark)", filter: out ? "grayscale(1) brightness(.6)" : "none", transition: "box-shadow var(--dur-base), transform var(--dur-base) var(--ease-out)", transform: selected ? "translateY(-3px)" : "none" }}>
      {miss.photo
        ? <img src={miss.photo} alt={missLabel(miss)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%" }} />
        : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: "18%", font: "italic 500 " + Math.round(w * 0.3) + "px/1 var(--font-display)", color: "rgba(233,214,168,.28)" }}>{initials}</div>}
      {(sash || showName) && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(6,10,28,0) 72%,rgba(6,10,28,.55) 100%)" }}></div>}
      {showNumber && miss.number != null && w >= 120 && <div style={{ position: "absolute", font: "500 10px/1 var(--font-mono)", letterSpacing: "var(--ls-mono)", color: "var(--or-300)", background: "rgba(6,10,28,.5)", padding: "3px 5px", borderRadius: 5, top: 8, left: 8 }}>N°{String(miss.number).padStart(2, "0")}</div>}
      {rank != null && <div style={{ position: "absolute", top: 8, right: 8, width: w < 120 ? 26 : 34, height: w < 120 ? 26 : 34, borderRadius: "50%", background: "var(--grad-gold)", color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center", font: "700 " + (w < 120 ? 13 : 16) + "px/1 var(--font-display)", boxShadow: "0 3px 10px rgba(0,0,0,.4)" }}>{rank}</div>}
      {status === "qualified" && <div style={{ position: "absolute", top: 8, right: 8, color: "var(--or-400)" }}><Icon name="crown-simple" weight="fill" size={22} /></div>}
      {sash && <Sash region={miss.region} size={w < 80 ? "xs" : w < 120 ? "sm" : w > 220 ? "lg" : "md"} style={{ position: "absolute", left: "-6%", right: "-6%", bottom: showName && w >= 120 ? (w > 220 ? 34 : 26) : (w < 120 ? 6 : 10) }} />}
      {showName && miss.name && w >= 120 && <div style={{ position: "absolute", left: 10, right: 10, bottom: 7, font: "600 " + (w > 220 ? 12 : 10.5) + "px/1.2 var(--font-ui)", color: "var(--ivoire-50)", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{miss.name}</div>}
    </div>
  );
}