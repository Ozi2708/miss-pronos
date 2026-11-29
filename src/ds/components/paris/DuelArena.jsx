import React from "react";
import { MissPortrait } from "../miss/MissPortrait.jsx";
export function DuelArena({ left, right, onPick, round, total, width = 340 }) {
  const [picked, setPicked] = React.useState(null);
  const pw = Math.floor((width - 14) / 2);
  const pick = side => { if (picked) return; setPicked(side); setTimeout(() => { setPicked(null); onPick && onPick(side === "left" ? left : right, side === "left" ? right : left); }, 380); };
  const st = side => ({ transition: "transform var(--dur-slow) var(--ease-spring), opacity var(--dur-base)", transform: picked === side ? "scale(1.04)" : picked ? "scale(.94)" : "none", opacity: picked && picked !== side ? 0.35 : 1 });
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 14, alignItems: "center" }}>
      {round != null && <div style={{ font: "var(--text-mono)", letterSpacing: ".14em", color: "var(--text-on-dark-3)" }}>DUEL {round}{total ? " / " + total : ""}</div>}
      <div style={{ position: "relative", display: "flex", gap: 14 }}>
        <div style={st("left")}><MissPortrait miss={left} width={pw} selected={picked === "left"} onClick={() => pick("left")} /></div>
        <div style={st("right")}><MissPortrait miss={right} width={pw} selected={picked === "right"} onClick={() => pick("right")} /></div>
        <div style={{ position: "absolute", left: "50%", top: "42%", transform: "translate(-50%,-50%)", width: 52, height: 52, borderRadius: "50%", background: "var(--nuit-950)", border: "1.5px solid var(--or-500)", display: "flex", alignItems: "center", justifyContent: "center", font: "italic 600 20px/1 var(--font-display)", color: "var(--or-300)", boxShadow: "0 6px 18px rgba(0,0,0,.5)", pointerEvents: "none" }}>vs</div>
      </div>
    </div>
  );
}