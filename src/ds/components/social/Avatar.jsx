import React from "react";
import { Icon } from "../core/Icon.jsx";
const PALETTE = ["#C9A55A", "#EBB3C2", "#D2283F", "#8E9BD0", "#5CC795", "#E9D6A8"];
// crownPop : la couronne tombe sur la tête (ressort) — seulement quand la tête du classement change.
// src : la photo de profil du joueur ; sans photo (ou si elle ne charge pas), l'initiale sur sa couleur.
export function Avatar({ name = "", size = 40, color, crown, ring, crownPop, src }) {
  const [broken, setBroken] = React.useState(false);
  const c = color || PALETTE[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PALETTE.length];
  return (
    <span style={{ position: "relative", width: size, height: size, flexShrink: 0, display: "inline-block" }}>
      <span style={{ width: "100%", height: "100%", borderRadius: "50%", background: c, color: "var(--nuit-950)", display: "flex", alignItems: "center", justifyContent: "center", font: "700 " + Math.round(size * 0.4) + "px/1 var(--font-ui)", boxShadow: ring ? "0 0 0 2px var(--nuit-900), 0 0 0 4px var(--or-400)" : "none", overflow: "hidden" }}>{src && !broken ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : name.slice(0, 1).toUpperCase()}</span>
      {crown && <span className={crownPop ? "mp-crown" : undefined} style={{ position: "absolute", top: -Math.round(size * 0.32), left: "50%", transform: "translateX(-50%)", color: "var(--or-400)", filter: "drop-shadow(0 2px 6px rgba(201,165,90,.45))" }}><Icon name="crown-simple" weight="fill" size={Math.round(size * 0.45)} /></span>}
    </span>
  );
}