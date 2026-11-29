import React from "react";
const T = {
  dark: { background: "var(--surface-1)", color: "var(--text-on-dark)", boxShadow: "var(--sh-card)" },
  glow: { background: "linear-gradient(180deg,var(--nuit-700),var(--nuit-800))", color: "var(--text-on-dark)", boxShadow: "var(--glow-gold)" },
  paper: { background: "var(--surface-paper)", color: "var(--text-on-paper)", boxShadow: "var(--sh-paper)" },
  outline: { background: "transparent", color: "var(--text-on-dark)", boxShadow: "inset 0 0 0 1px var(--line-dark)" }
};
export function Card({ tone = "dark", padding = 20, radius = "var(--r-lg)", children, onClick, style }) {
  return <div onClick={onClick} className={onClick ? "mp-press-soft" : undefined} style={{ ...T[tone], borderRadius: radius, padding, cursor: onClick ? "pointer" : undefined, ...style }}>{children}</div>;
}