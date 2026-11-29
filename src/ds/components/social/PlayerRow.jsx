import React from "react";
import { Avatar } from "./Avatar.jsx";
import { Icon } from "../core/Icon.jsx";
import { RollingNumber } from "../core/Motion.jsx";
// Une ligne du classement. Avec `max`, une barre montre la course au titre : points acquis (or), points encore possibles
// (or pâle) et le score du 1er (trait). `tag` : un mot d'état (« Ex aequo », « Hors course »…). `out` estompe la ligne.
export function PlayerRow({ rank, name, avatar, points, delta, me, detail, max, potential = 0, lead, tag, out, onClick, crownPop }) {
  const podium = rank <= 3;
  const pct = v => Math.max(0, Math.min(100, (v / max) * 100));
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} className={onClick ? "mp-press-soft" : undefined} aria-label={onClick ? name + ", " + rank + (rank === 1 ? "er" : "e") + ", " + points + " points" : undefined}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, padding: "9px 14px", borderRadius: "var(--r-md)", background: me ? "rgba(201,165,90,.12)" : "transparent", border: me ? "1px solid var(--line-dark-strong)" : "1px solid transparent", textAlign: "left", color: "inherit", font: "inherit", cursor: onClick ? "pointer" : "default", opacity: out ? 0.62 : 1 }}>
      <span style={{ width: 26, flexShrink: 0, textAlign: "center", font: (podium ? "600 20px/1 var(--font-display)" : "500 14px/1 var(--font-mono)"), color: podium ? "var(--or-400)" : "var(--text-on-dark-3)" }}>{rank}</span>
      <Avatar name={name} src={avatar} size={38} crown={rank === 1} crownPop={crownPop} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ font: "700 15px/1.2 var(--font-ui)", color: "var(--text-on-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}{me ? " · toi" : ""}</span>
          {tag && <span style={{ flexShrink: 0, padding: "2px 7px", borderRadius: "var(--r-pill)", border: "1px solid rgba(247,241,230,.16)", font: "600 10px/1.3 var(--font-ui)", letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-on-dark-3)" }}>{tag}</span>}
        </div>
        {detail && <div style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)", marginTop: 3 }}>{detail}</div>}
        {max ? <div aria-hidden="true" style={{ position: "relative", height: 4, marginTop: 7, borderRadius: 2, background: "rgba(247,241,230,.08)" }}>
          <span style={{ position: "absolute", inset: 0, borderRadius: 2, background: "rgba(201,165,90,.26)", clipPath: "inset(0 " + (100 - pct(points + potential)) + "% 0 " + pct(points) + "% round 2px)", transition: "clip-path var(--dur-move) var(--ease-out)" }}></span>
          <span style={{ position: "absolute", inset: 0, borderRadius: 2, background: "var(--grad-gold)", clipPath: "inset(0 " + (100 - pct(points)) + "% 0 0 round 2px)", transition: "clip-path var(--dur-move) var(--ease-out)" }}></span>
          <span style={{ position: "absolute", inset: "-3px 0", transform: "translateX(" + pct(lead == null ? 0 : lead) + "%)", opacity: lead == null ? 0 : 1, transition: "transform var(--dur-move) var(--ease-out), opacity var(--dur-base)" }}><span style={{ position: "absolute", left: -1, top: 0, bottom: 0, width: 2, borderRadius: 1, background: "var(--ivoire-50)", opacity: .7 }}></span></span>
        </div> : null}
      </div>
      {delta ? <span key={"d" + delta} className="mp-pop" style={{ display: "inline-flex", alignItems: "center", gap: 2, flexShrink: 0, font: "var(--text-mono)", color: delta > 0 ? "#7FD6AA" : "#F28B9A" }} aria-label={(delta > 0 ? "gagne " : "perd ") + Math.abs(delta) + " place" + (Math.abs(delta) > 1 ? "s" : "")}><Icon name={delta > 0 ? "caret-up" : "caret-down"} weight="fill" size={12} />{Math.abs(delta)}</span> : null}
      <span style={{ font: "700 16px/1 var(--font-ui)", color: "var(--or-300)", fontVariantNumeric: "tabular-nums", minWidth: 40, flexShrink: 0, textAlign: "right" }}><RollingNumber value={points} /></span>
    </Tag>
  );
}
