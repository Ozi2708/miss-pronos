import React from "react";
import { MissPortrait, missLabel } from "../miss/MissPortrait.jsx";
import { Icon } from "../core/Icon.jsx";
// Duel de deux Miss : toucher une photo la choisit. Avec onZoom, une loupe sur chaque photo ouvre la vue agrandie
// (pour bien voir avant de choisir). Avec showNames, le nom s'affiche sous chaque photo.
export function DuelArena({ left, right, onPick, round, total, width = 340, gap = 14, aspect = "3 / 4", showNames = false, onZoom }) {
  const [picked, setPicked] = React.useState(null);
  const pw = Math.floor((width - gap) / 2);
  const [aw, ah] = String(aspect).split("/").map(Number);
  const ph = pw * (ah / aw || 4 / 3);
  const pick = side => { if (picked) return; setPicked(side); setTimeout(() => { setPicked(null); onPick && onPick(side === "left" ? left : right, side === "left" ? right : left); }, 380); };
  const st = side => ({ position: "relative", transition: "transform var(--dur-slow) var(--ease-spring), opacity var(--dur-base)", transform: picked === side ? "scale(1.04)" : picked ? "scale(.94)" : "none", opacity: picked && picked !== side ? 0.35 : 1 });
  const one = (side, miss) => (
    <div style={st(side)}>
      <MissPortrait miss={miss} width={pw} aspect={aspect} selected={picked === side} onClick={() => pick(side)} />
      {onZoom && <button type="button" aria-label={"Agrandir la photo de " + missLabel(miss)} onClick={e => { e.stopPropagation(); onZoom(side); }} className="mp-press"
        style={{ position: "absolute", top: 4, right: 4, width: 48, height: 48, padding: 0, border: "none", background: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
        <span style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(6,10,28,.62)", boxShadow: "0 0 0 1px rgba(233,214,168,.35)", color: "var(--or-300)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="magnifying-glass-plus" size={19} /></span>
      </button>}
      {showNames && <div style={{ marginTop: 8, textAlign: "center", font: "500 16px/1.15 var(--font-display)", color: "var(--text-on-dark)", textWrap: "balance" }}>{missLabel(miss)}</div>}
    </div>
  );
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
      {round != null && <div style={{ font: "var(--text-mono)", letterSpacing: ".14em", color: "var(--text-on-dark-3)" }}>DUEL {round}{total ? " / " + total : ""}</div>}
      <div style={{ position: "relative", display: "flex", gap, alignItems: "flex-start" }}>
        {one("left", left)}
        {one("right", right)}
        <div style={{ position: "absolute", left: "50%", top: ph / 2, transform: "translate(-50%,-50%)", width: 52, height: 52, borderRadius: "50%", background: "var(--nuit-950)", border: "1.5px solid var(--or-500)", display: "flex", alignItems: "center", justifyContent: "center", font: "italic 600 20px/1 var(--font-display)", color: "var(--or-300)", boxShadow: "0 6px 18px rgba(0,0,0,.5)", pointerEvents: "none" }}>vs</div>
      </div>
    </div>
  );
}
