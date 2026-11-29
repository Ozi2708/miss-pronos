import React from "react";
import { Icon } from "../core/Icon.jsx";
// autoComplete, inputMode et name passent au champ (gestionnaire de mots de passe, clavier e-mail du téléphone).
export function TextField({ label, placeholder, value, onChange, icon, hint, error, type = "text", autoComplete, inputMode, name, autoFocus }) {
  const [focus, setFocus] = React.useState(false);
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {label && <span style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--ls-eyebrow)", textTransform: "uppercase", color: "var(--text-gold)" }}>{label}</span>}
      <span style={{ display: "flex", alignItems: "center", gap: 10, height: 50, padding: "0 16px", borderRadius: "var(--r-md)", background: "rgba(247,241,230,.05)", border: "1px solid " + (error ? "var(--rouge-500)" : focus ? "var(--or-400)" : "rgba(247,241,230,.16)"), boxShadow: focus ? "0 0 0 4px rgba(201,165,90,.15)" : "none", transition: "border-color var(--dur-fast) ease, box-shadow var(--dur-fast) ease" }}>
        {icon && <Icon name={icon} size={18} color="var(--text-on-dark-3)" />}
        <input type={type} name={name} autoComplete={autoComplete} inputMode={inputMode} autoFocus={autoFocus} value={value} placeholder={placeholder} onChange={e => onChange && onChange(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none", color: "var(--text-on-dark)", font: "500 16px/1 var(--font-ui)" }} />
      </span>
      {(hint || error) && <span style={{ font: "var(--text-small)", color: error ? "#F28B9A" : "var(--text-on-dark-3)" }}>{error || hint}</span>}
    </label>
  );
}