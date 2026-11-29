import React from "react";
// Compte à rebours « programme du défilé » : chiffres Didone or, filet or sous chaque chiffre ; chaque chiffre qui change monte en place, à peine (220 ms).
function Cell({ v, u, size }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ display: "flex", gap: 2 }}>
        {String(v).padStart(2, "0").split("").map((d, i) => (
          <span key={i} style={{ width: size * 0.6, height: size, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--or-300)", font: "500 " + Math.round(size * 0.82) + "px/1 var(--font-display)", fontVariantNumeric: "lining-nums tabular-nums", borderBottom: "1px solid var(--or-600)" }}><span key={d} className="mp-digit" style={{ display: "inline-block" }}>{d}</span></span>
        ))}
      </div>
      <span style={{ font: "500 10px/1 var(--font-mono)", letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text-on-dark-3)" }}>{u}</span>
    </div>
  );
}
export function Countdown({ target, seconds, size = 44, showDays = true }) {
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const [start] = React.useState(Date.now());
  let left = seconds != null ? Math.max(0, seconds - Math.floor((now - start) / 1000)) : Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), s = left % 60;
  const sep = <span style={{ font: "italic 400 " + Math.round(size * 0.5) + "px/" + size + "px var(--font-display)", color: "var(--or-600)" }}>·</span>;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
      {showDays && <><Cell v={d} u="jours" size={size} />{sep}</>}
      <Cell v={h} u="h" size={size} />{sep}<Cell v={m} u="min" size={size} />{sep}<Cell v={s} u="s" size={size} />
    </div>
  );
}
