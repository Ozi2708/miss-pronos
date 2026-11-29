import React from "react";
import { Icon } from "../core/Icon.jsx";
import { RollingNumber } from "../core/Motion.jsx";
// Score du joueur : compteur à rouleaux quand il change ; à chaque gain, la pastille s'illumine une fois et le gain apparaît.
export function PointsPill({ points, delta, size = "md" }) {
  const big = size === "lg";
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 6, height: big ? 40 : 32, padding: big ? "0 14px 0 8px" : "0 12px 0 6px", borderRadius: "var(--r-pill)", background: "rgba(201,165,90,.12)", border: "1px solid var(--line-dark-strong)", color: "var(--or-300)", whiteSpace: "nowrap" }}>
      <span style={{ width: big ? 26 : 22, height: big ? 26 : 22, borderRadius: "50%", background: "var(--grad-gold)", color: "var(--on-accent)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="star-four" weight="fill" size={big ? 14 : 12} /></span>
      <span style={{ font: "700 " + (big ? 17 : 14) + "px/1 var(--font-ui)", fontVariantNumeric: "tabular-nums" }}><RollingNumber value={points} /></span>
      {delta ? <span key={"f" + delta + ":" + points} aria-hidden="true" style={{ position: "absolute", inset: -1, borderRadius: "var(--r-pill)", boxShadow: "0 0 0 1px var(--or-400), 0 0 22px rgba(201,165,90,.55)", pointerEvents: "none", opacity: 0, animation: "mp-flash 1100ms var(--ease-out) 250ms" }}></span> : null}
      {delta ? <span key={delta + ":" + points} className="mp-pop" style={{ display: "inline-block", font: "var(--text-mono)", color: delta > 0 ? "#7FD6AA" : "#F28B9A" }}>{delta > 0 ? "+" : ""}{delta}</span> : null}
    </span>
  );
}