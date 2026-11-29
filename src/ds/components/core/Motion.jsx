import React from "react";
// Outils de mouvement partagés. Tout respecte « réduire les animations » : plus de déplacement ni de décompte, valeurs finales tout de suite.
const RM = "(prefers-reduced-motion: reduce)";
// WAAPI ne lit pas var() : ces deux constantes reprennent exactement --ease-out et --ease-in-out (tokens/effects.css).
const EASE_OUT = "cubic-bezier(.23,1,.32,1)", EASE_IN_OUT = "cubic-bezier(.77,0,.175,1)";
export function useReducedMotion() {
  const get = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(RM).matches;
  const [reduced, setReduced] = React.useState(get);
  React.useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(RM), f = () => setReduced(m.matches);
    m.addEventListener ? m.addEventListener("change", f) : m.addListener(f);
    return () => { m.removeEventListener ? m.removeEventListener("change", f) : m.removeListener(f); };
  }, []);
  return reduced;
}

// Un nombre qui défile jusqu'à sa nouvelle valeur (ease-out), sans animation au premier affichage.
// Interruptible : un nouveau changement repart de la valeur affichée.
export function AnimatedNumber({ value, duration = 600, format }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(value);
  const cur = React.useRef(value), raf = React.useRef(0);
  React.useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = cur.current, to = Number(value) || 0;
    if (reduced || from === to) { cur.current = to; setShown(to); return; }
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / duration), e = 1 - Math.pow(1 - p, 4);
      cur.current = from + (to - from) * e;
      setShown(cur.current);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, reduced, duration]);
  const n = Math.round(shown);
  return <span style={{ fontVariantNumeric: "tabular-nums" }}>{format ? format(n) : n.toLocaleString("fr-FR")}</span>;
}

// FLIP : quand `key` change, les enfants marqués data-flip glissent de leur ancienne place à la nouvelle (ease-in-out, 500 ms).
export function useFlip(ref, key) {
  const reduced = useReducedMotion();
  const prev = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll("[data-flip]"));
    const next = new Map(items.map(n => [n.getAttribute("data-flip"), n.offsetTop]));
    if (prev.current && !reduced && items[0] && items[0].animate) {
      items.forEach(n => {
        const was = prev.current.get(n.getAttribute("data-flip")), now = next.get(n.getAttribute("data-flip"));
        if (was == null || was === now) return;
        const up = was > now;
        n.style.position = "relative"; n.style.zIndex = up ? "2" : "1";
        // Une ligne qui remonte passe au-dessus des autres, comme une carte qu'on soulève (fond opaque le temps du passage).
        if (up) { n.style.background = "var(--nuit-800)"; n.style.borderRadius = "var(--r-md)"; n.style.boxShadow = "0 14px 30px rgba(3,6,20,.55), 0 0 0 1px var(--line-dark-strong)"; }
        const a = n.animate(up
          ? [{ transform: "translateY(" + (was - now) + "px) scale(1)" }, { transform: "translateY(" + (was - now) * 0.45 + "px) scale(1.035)", offset: 0.5 }, { transform: "translateY(0) scale(1)" }]
          : [{ transform: "translateY(" + (was - now) + "px)" }, { transform: "translateY(0)" }], { duration: up ? 620 : 520, easing: EASE_IN_OUT });
        a.onfinish = a.oncancel = () => { n.style.zIndex = ""; n.style.background = ""; n.style.boxShadow = ""; };
      });
    }
    prev.current = next;
  }, [key]);
}

// Compteur à rouleaux : chaque chiffre est une colonne 0-9 qui glisse (transform seul, transition CSS : interruptible et fluide
// même quand la page travaille). Les unités partent en premier, puis les dizaines (40 ms d'écart).
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export function RollingNumber({ value, duration = 700 }) {
  const reduced = useReducedMotion();
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);
  const s = Math.round(Number(value) || 0).toLocaleString("fr-FR");
  const chars = s.split("");
  return (
    <span aria-label={s} style={{ display: "inline-flex", fontVariantNumeric: "tabular-nums", lineHeight: 1.15, height: "1.15em", overflow: "hidden", verticalAlign: "bottom" }}>
      {chars.map((c, i) => {
        const pos = chars.length - 1 - i;
        if (!/\d/.test(c)) return <span key={"s" + pos} aria-hidden="true">{c}</span>;
        return (
          <span key={"d" + pos} aria-hidden="true" style={{ display: "inline-block", height: "1.15em", overflow: "hidden" }}>
            <span style={{ display: "flex", flexDirection: "column", transform: "translateY(" + -Number(c) * 1.15 + "em)", transition: ready && !reduced ? "transform " + duration + "ms var(--ease-out) " + pos * 40 + "ms" : "none" }}>
              {DIGITS.map(n => <span key={n} style={{ height: "1.15em" }}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

// Reflet doré qui balaie une carte, une fois (moment rare : résultat, palmarès, invitation complète).
// La bande est découpée par un clip-path arrondi : l'ombre de la carte n'est pas rognée.
export function Shine({ children, radius = "var(--r-lg)", delay = 0, play = true, playKey }) {
  const reduced = useReducedMotion();
  return (
    <div style={{ position: "relative" }}>
      {children}
      {play && !reduced && <span key={playKey} aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", clipPath: "inset(0 round " + radius + ")", pointerEvents: "none" }}>
        <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "38%", background: "linear-gradient(90deg, rgba(233,214,168,0) 0%, rgba(233,214,168,.22) 45%, rgba(255,244,214,.38) 50%, rgba(233,214,168,.22) 55%, rgba(233,214,168,0) 100%)", transform: "translateX(-130%) skewX(-18deg)", animation: "mp-sheen 1100ms var(--ease-in-out) " + delay + "ms both" }}></span>
      </span>}
    </div>
  );
}

// Poussière d'or : des éclats qui jaillissent puis retombent en s'éteignant (WAAPI, transform + opacity, une seule fois).
// Réservé aux moments rares (couronnement, trophée gagné, invitation complète). Rien si « réduire les animations ».
export function GoldBurst({ count = 18, spread = 120, delay = 0, x = "50%", y = "50%", playKey }) {
  const reduced = useReducedMotion();
  const ref = React.useRef(null);
  React.useEffect(() => {
    const host = ref.current;
    if (!host || reduced || !host.animate) return;
    const parts = Array.from(host.children);
    const anims = parts.map((el, i) => {
      const a = (i / parts.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const r = spread * (0.55 + Math.random() * 0.45), dx = Math.cos(a) * r, dy = Math.sin(a) * r * 0.8 - spread * 0.25;
      const rot = (Math.random() - 0.5) * 220, s = 0.6 + Math.random() * 0.7;
      return el.animate([
        { transform: "translate(-50%,-50%) translate(0,0) rotate(45deg) scale(" + s * 0.4 + ")", opacity: 0 },
        { transform: "translate(-50%,-50%) translate(" + dx * 0.7 + "px," + dy * 0.7 + "px) rotate(" + (45 + rot * 0.6) + "deg) scale(" + s + ")", opacity: 1, offset: 0.35 },
        { transform: "translate(-50%,-50%) translate(" + dx + "px," + (dy + spread * 0.35) + "px) rotate(" + (45 + rot) + "deg) scale(" + s * 0.5 + ")", opacity: 0 }
      ], { duration: 1050 + Math.random() * 350, delay: delay + Math.random() * 90, easing: EASE_OUT, fill: "both" });
    });
    return () => anims.forEach(a => a.cancel());
  }, [playKey, reduced]);
  if (reduced) return null;
  return (
    <span ref={ref} aria-hidden="true" style={{ position: "absolute", left: x, top: y, width: 0, height: 0, pointerEvents: "none", zIndex: 4 }}>
      {Array.from({ length: count }, (_, i) => <span key={i} style={{ position: "absolute", left: 0, top: 0, width: i % 3 ? 7 : 10, height: i % 3 ? 7 : 10, borderRadius: 2, background: i % 4 ? "var(--grad-gold)" : "#FFF4D6", boxShadow: "0 0 10px rgba(233,214,168,.55)", opacity: 0 }}></span>)}
    </span>
  );
}
