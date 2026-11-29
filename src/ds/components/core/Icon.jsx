import React from "react";
export function Icon({ name, weight = "regular", size = 20, color, style, label }) {
  return <i aria-hidden={label ? undefined : true} aria-label={label} className={(weight === "fill" ? "ph-fill" : "ph") + " ph-" + name} style={{ fontSize: size, color, lineHeight: 1, display: "inline-block", flexShrink: 0, ...style }}></i>;
}