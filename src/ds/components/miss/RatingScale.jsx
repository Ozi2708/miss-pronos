import React from "react";
import { Icon } from "../core/Icon.jsx";
export function RatingScale({ label, icon, value = 0, max = 5, onChange, size = 26 }) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48 }}>
      {label && <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, font: "600 14px/1.2 var(--font-ui)", color: "var(--text-on-dark)" }}>{icon && <Icon name={icon} size={18} color="var(--text-on-dark-3)" />}{label}</span>}
      <div style={{ display: "flex", gap: 0, flexShrink: 0 }} onMouseLeave={() => setHover(0)}>
        {Array.from({ length: max }, (_, i) => {
          const on = i < shown;
          return (
            <button key={i} type="button" className="mp-press" aria-label={(label ? label + " " : "Note ") + (i + 1) + "/" + max} onPointerEnter={e => e.pointerType === "mouse" && setHover(i + 1)} onClick={() => onChange && onChange(value === i + 1 ? 0 : i + 1)}
              style={{ width: Math.max(size + 8, 40), height: 48, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", padding: 0, cursor: "pointer", color: on ? "var(--or-400)" : "rgba(247,241,230,.18)", transform: on && hover === i + 1 ? "scale(1.12)" : undefined, transition: "transform var(--dur-press) var(--ease-out), color var(--dur-fast)" }}>
              <Icon name="crown-simple" weight={on ? "fill" : "regular"} size={size} />
            </button>
          );
        })}
      </div>
    </div>
  );
}