import React from "react";
import { Icon } from "../core/Icon.jsx";
import { Badge } from "../core/Badge.jsx";
import { Button } from "../core/Button.jsx";
import { Stamp } from "../miss/Stamp.jsx";
// Un revote de la soirée (Top 12, Top 5, podium) : ouvert jusqu'à l'annonce, verrouillé pendant l'annonce, puis résultat.
// celebrate : le résultat vient de tomber — titre révélé de gauche à droite, griffe apposée.
export function RevoteCard({ eyebrow, title, hint, status = "open", count, max, points, closes, saved, group, result, onEdit, editLabel = "Modifier", onSuggest, children, celebrate }) {
  const open = status === "open", revealed = status === "revealed";
  return (
    <div style={{ borderRadius: "var(--r-lg)", padding: 18, background: "var(--surface-1)", boxShadow: open ? "var(--glow-live)" : "var(--sh-card)", display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        {open ? <Badge tone="live" dot>Vote ouvert</Badge> : revealed ? <Badge tone="success">Résultat</Badge> : <Badge tone="neutral">Verrouillé</Badge>}
        {eyebrow && <span style={{ font: "var(--text-caption)", color: "var(--text-on-dark-3)" }}>{eyebrow}</span>}
        {points && <span style={{ marginLeft: "auto", font: "var(--text-mono)", color: "var(--or-300)", whiteSpace: "nowrap" }}>{points}</span>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={celebrate ? "mp-wipe" : undefined} style={{ font: "500 24px/1.15 var(--font-display)", color: "var(--text-on-dark)", textWrap: "balance" }}>{title}</div>
          {hint && <div className={celebrate ? "mp-rise" : undefined} style={{ animationDelay: celebrate ? "260ms" : undefined, font: "var(--text-small)", color: "var(--text-on-dark-2)", marginTop: 6, textWrap: "pretty" }}>{hint}</div>}
        </div>
        {revealed && result && <Stamp label={result.hits + "/" + result.max} sub={"+" + result.gained + " pts"} tone={result.hits ? "gold" : "live"} size={92} rotate={-6} slam={celebrate} delay={320} />}
      </div>
      {children}
      {open && saved && <div style={{ display: "flex", alignItems: "center", gap: 6, font: "var(--text-caption)", color: "var(--or-300)" }}><Icon name="check-circle" weight="fill" size={14} />{saved}</div>}
      {(max != null || group || closes) && !revealed && <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", font: "var(--text-caption)", color: "var(--text-on-dark-2)" }}>
        {max != null && <span style={{ font: "var(--text-mono)", color: count === max ? "var(--or-300)" : "var(--text-on-dark-2)" }}>{count}/{max} choisie{max > 1 ? "s" : ""}</span>}
        {closes && <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name={open ? "lock-simple-open" : "lock-simple"} size={14} />{closes}</span>}
        {group && <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name="users-three" size={14} />{group.done}/{group.total} ont voté</span>}
      </div>}
      {open && (onEdit || onSuggest) && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {onEdit && <Button block icon="check-square" onClick={onEdit}>{editLabel}</Button>}
        {onSuggest && <Button block variant="secondary" size="sm" icon="magic-wand" onClick={onSuggest}>Remplir d’après mes notes</Button>}
      </div>}
    </div>
  );
}
