import React from "react";
import { Icon } from "./Icon.jsx";
const SIZES = { sm: { h: 36, px: 14, fs: 13 }, md: { h: 46, px: 20, fs: 15 }, lg: { h: 56, px: 26, fs: 16 } };
const VARIANTS = {
  primary: { background: "var(--grad-gold)", color: "var(--on-accent)", border: "none", boxShadow: "0 6px 18px rgba(201,165,90,.32), inset 0 1px 0 rgba(255,255,255,.55)" },
  secondary: { background: "rgba(201,165,90,.08)", color: "var(--or-300)", border: "1px solid var(--line-dark-strong)" },
  ghost: { background: "transparent", color: "var(--text-on-dark)", border: "1px solid transparent" },
  ink: { background: "var(--nuit-900)", color: "var(--ivoire-50)", border: "none" },
  live: { background: "var(--rouge-500)", color: "#fff", border: "none", boxShadow: "var(--glow-live)" }
};
export function Button({ variant = "primary", size = "md", icon, iconRight, block, disabled, children, onClick, type = "button", style }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const s = SIZES[size] || SIZES.md;
  return (
    <button type={type} disabled={disabled} onClick={onClick}
      onPointerEnter={e => e.pointerType === "mouse" && setHover(true)} onPointerLeave={() => { setHover(false); setPress(false); }}
      onPointerDown={() => setPress(true)} onPointerUp={() => setPress(false)} onPointerCancel={() => setPress(false)}
      style={{ ...VARIANTS[variant], height: s.h, padding: "0 " + s.px + "px", font: "700 " + s.fs + "px/1 var(--font-ui)", letterSpacing: ".01em", borderRadius: "var(--r-pill)", display: block ? "flex" : "inline-flex", width: block ? "100%" : undefined, alignItems: "center", justifyContent: "center", gap: 8, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1, whiteSpace: "nowrap", transform: press && !disabled ? "scale(.97)" : "none", filter: hover && !disabled ? "brightness(1.08)" : "none", background: variant === "ghost" && hover ? "rgba(247,241,230,.06)" : VARIANTS[variant].background, transition: "transform var(--dur-press) var(--ease-out), filter var(--dur-fast), background var(--dur-fast)", ...style }}>
      {icon && <Icon name={icon} size={s.fs + 3} weight={variant === "primary" ? "fill" : "regular"} />}
      {children}
      {iconRight && <Icon name={iconRight} size={s.fs + 3} />}
    </button>
  );
}