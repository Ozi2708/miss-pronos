import React from "react";
import { Icon } from "./Icon.jsx";
const V = {
  glass: { background: "rgba(247,241,230,.08)", color: "var(--text-on-dark)", border: "1px solid rgba(247,241,230,.12)" },
  gold: { background: "var(--grad-gold)", color: "var(--on-accent)", border: "none" },
  paper: { background: "var(--ivoire-100)", color: "var(--nuit-900)", border: "1px solid var(--line-paper)" },
  plain: { background: "transparent", color: "var(--text-on-dark-2)", border: "none" }
};
export function IconButton({ icon, label, variant = "glass", size = 44, weight, badge, onClick, disabled }) {
  const [press, setPress] = React.useState(false);
  return (
    <button aria-label={label} title={label} onClick={onClick} disabled={disabled}
      onPointerDown={() => setPress(true)} onPointerUp={() => setPress(false)} onPointerLeave={() => setPress(false)} onPointerCancel={() => setPress(false)}
      style={{ ...V[variant], position: "relative", width: size, height: size, borderRadius: "var(--r-pill)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", opacity: disabled ? 0.4 : 1, transform: press && !disabled ? "scale(.95)" : "none", transition: "transform var(--dur-press) var(--ease-out)" }}>
      <Icon name={icon} size={Math.round(size * 0.46)} weight={weight || (variant === "gold" ? "fill" : "regular")} />
      {badge ? <span style={{ position: "absolute", top: 2, right: 2, minWidth: 16, height: 16, padding: "0 4px", borderRadius: 8, background: "var(--rouge-500)", color: "#fff", font: "700 10px/16px var(--font-ui)" }}>{badge}</span> : null}
    </button>
  );
}