import React from "react";
import { Icon } from "./Icon.jsx";
import { useReducedMotion } from "./Motion.jsx";
// Panneau du bas (fiche, notation…). Monte avec la courbe des tiroirs (480 ms), repart par le bas, plus vite (300 ms).
// Transitions (pas de keyframes) : on peut le refermer en pleine ouverture. Se ferme par la croix, le fond, Échap,
// un glissé de la poignée (une pichenette suffit : vitesse > 0,11 px/ms) ou le geste retour d'Android (entrée d'historique).
// À rendre dans un conteneur positionné (l'écran de l'app).
export function Sheet({ label, onClose, children, maxHeight = "90%" }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = React.useState("enter"); // enter → open → closing
  const [dy, setDy] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [settling, setSettling] = React.useState(false);
  const panel = React.useRef(null), start = React.useRef(null);
  const done = React.useRef(false), inHistory = React.useRef(false);
  const onCloseRef = React.useRef(onClose); onCloseRef.current = onClose;
  const reducedRef = React.useRef(reduced); reducedRef.current = reduced;
  const close = React.useCallback(fromBack => {
    if (done.current) return;
    done.current = true;
    if (!fromBack && inHistory.current) { inHistory.current = false; try { window.history.back(); } catch (e) {} }
    setPhase("closing");
    setTimeout(() => onCloseRef.current && onCloseRef.current(), reducedRef.current ? 200 : 300);
  }, []);
  const host = React.useRef(null), box = React.useRef(null);
  React.useEffect(() => { box.current = host.current && host.current.parentElement; return () => { if (box.current) box.current.removeAttribute("data-sheet"); }; }, []);
  React.useEffect(() => { if (box.current && phase !== "enter") box.current.setAttribute("data-sheet", phase === "open" ? "open" : "closing"); }, [phase]);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setPhase(p => (p === "enter" ? "open" : p))));
    try { window.history.pushState({ missPronosSheet: true }, ""); inHistory.current = true; } catch (e) {}
    const onPop = () => { inHistory.current = false; close(true); };
    const onKey = e => { if (e.key === "Escape") close(false); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(id); window.removeEventListener("popstate", onPop); window.removeEventListener("keydown", onKey); if (inHistory.current) { inHistory.current = false; try { window.history.back(); } catch (e) {} } };
  }, [close]);

  // Glisser la poignée : suit le doigt, résiste au-delà du haut, se ferme sur une pichenette ou au quart de la hauteur.
  const down = e => { if (start.current || phase === "closing") return; start.current = { y: e.clientY, t: performance.now(), id: e.pointerId }; setDragging(true); e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { if (!start.current || e.pointerId !== start.current.id) return; const raw = e.clientY - start.current.y; setDy(raw >= 0 ? raw : -Math.min(24, Math.sqrt(-raw) * 2)); };
  const up = e => {
    if (!start.current || e.pointerId !== start.current.id) return;
    const d = Math.max(0, e.clientY - start.current.y), v = d / Math.max(1, performance.now() - start.current.t);
    const h = panel.current ? panel.current.offsetHeight : 600;
    start.current = null; setDragging(false);
    if ((v > 0.11 && d > 12) || d > h * 0.25) close(false); else { setSettling(true); setDy(0); setTimeout(() => setSettling(false), 650); }
  };

  const hidden = phase !== "open";
  const h = panel.current ? panel.current.offsetHeight : 600;
  const transform = reduced ? "none" : hidden ? "translateY(100%)" : "translateY(" + dy + "px)";
  const opacity = reduced && hidden ? 0 : 1;
  const backdrop = hidden ? 0 : Math.max(0, 1 - dy / h);
  const dur = phase === "closing" ? 300 : 480;
  return (
    <div ref={host} style={{ position: "absolute", inset: 0, zIndex: 20, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={() => close(false)} style={{ position: "absolute", inset: 0, background: "rgba(3,6,20,.62)", opacity: backdrop, transition: dragging ? "none" : "opacity " + dur + "ms var(--ease-out)" }}></div>
      <div ref={panel} role="dialog" aria-modal="true" aria-label={label} className="scroll"
        style={{ position: "relative", maxHeight, overflowY: "auto", borderRadius: "24px 24px 0 0", background: "var(--nuit-900)", boxShadow: "0 -1px 0 var(--line-dark-strong), 0 -20px 40px rgba(0,0,0,.45)", padding: "0 var(--gutter) calc(env(safe-area-inset-bottom, 0px) + 28px)",
          transform, opacity, transition: dragging ? "none" : reduced ? "opacity 200ms ease" : settling ? "transform var(--dur-spring-soft) var(--ease-spring-soft)" : "transform " + dur + "ms var(--ease-drawer)" }}>
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          style={{ position: "sticky", top: 0, zIndex: 2, display: "flex", alignItems: "center", justifyContent: "center", height: 44, margin: "0 calc(-1 * var(--gutter))", background: "var(--nuit-900)", touchAction: "none", cursor: dragging ? "grabbing" : "grab" }}>
          <span style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(247,241,230,.25)" }}></span>
          <button type="button" aria-label="Fermer" onPointerDown={e => e.stopPropagation()} onClick={() => close(false)} className="mp-press"
            style={{ position: "absolute", right: 6, top: 0, width: 48, height: 44, border: "none", background: "none", color: "var(--text-on-dark-2)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ width: 34, height: 34, borderRadius: 17, border: "1px solid var(--line-dark)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="x" size={15} /></span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
