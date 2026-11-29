import React from "react";
import { IconButton } from "../core/IconButton.jsx";
import { Button } from "../core/Button.jsx";

// Intro « Comment ça marche ? » : la vidéo plein écran, jouée d'office à la première ouverture et rejouable depuis l'accueil.
// Le son part si le navigateur l'autorise ; sinon la vidéo démarre muette avec « Activer le son ».
// On la quitte par « Passer », par Échap, par le geste retour d'Android (une entrée d'historique est posée à l'ouverture)
// ou, à la fin, par « Faire mes pronos ». onClose(reason) reçoit "skip" | "back" | "cta" | "close".
const LETTERBOX = "linear-gradient(180deg,#1B2654 0%,#0D1538 45%,#0A112E 100%)";
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

export function IntroVideo({ src, poster, onClose, ctaLabel = "Faire mes pronos", title = "Comment ça marche ?" }) {
  const video = React.useRef(null);
  const closed = React.useRef(false);
  const inHistory = React.useRef(false);
  const [muted, setMuted] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [ended, setEnded] = React.useState(false);
  const [time, setTime] = React.useState({ t: 0, d: 0 });
  const [leaving, setLeaving] = React.useState(false);

  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const close = React.useCallback(reason => {
    if (closed.current) return;
    closed.current = true;
    if (video.current) video.current.pause();
    if (inHistory.current && reason !== "back") { inHistory.current = false; try { window.history.back(); } catch (e) {} }
    // Fondu de sortie court (la réponse du système est plus rapide que l'entrée), puis on rend la main.
    setLeaving(true);
    setTimeout(() => onCloseRef.current && onCloseRef.current(reason), 200);
  }, []);

  // Geste retour Android / bouton précédent : ferme l'intro au lieu de quitter l'app.
  React.useEffect(() => {
    try { window.history.pushState({ missPronosIntro: true }, ""); inHistory.current = true; } catch (e) {}
    const onPop = () => { inHistory.current = false; close("back"); };
    const onKey = e => { if (e.key === "Escape") close("skip"); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("popstate", onPop); window.removeEventListener("keydown", onKey); };
  }, [close]);

  // Lecture avec le son si possible, sinon muette.
  React.useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.muted = false;
    const p = el.play();
    if (p && p.catch) p.catch(() => { el.muted = true; setMuted(true); el.play().catch(() => setPaused(true)); });
    // À la fermeture, on coupe le téléchargement de la vidéo.
    return () => { el.pause(); el.removeAttribute("src"); el.load(); };
  }, [src]);

  const toggleSound = e => { e.stopPropagation(); const el = video.current; el.muted = !el.muted; setMuted(el.muted); if (el.paused && !ended) el.play(); };
  const togglePlay = () => { const el = video.current; if (ended) return; if (el.paused) el.play(); else el.pause(); };
  const replay = () => { const el = video.current; setEnded(false); el.currentTime = 0; el.play(); };
  const progress = time.d ? time.t / time.d : 0;

  return (
    <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "absolute", inset: 0, zIndex: 50, background: LETTERBOX, overflow: "hidden", opacity: leaving ? 0 : 1, transition: "opacity 200ms var(--ease-out)", animation: "mp-fade 320ms var(--ease-out) backwards" }}>
      <video ref={video} src={src} poster={poster} playsInline preload="auto" aria-label={title}
        onClick={togglePlay} onPlay={() => setPaused(false)} onPause={() => setPaused(true)}
        onEnded={() => { setEnded(true); setPaused(false); }}
        onTimeUpdate={e => setTime({ t: e.currentTarget.currentTime, d: e.currentTarget.duration || 0 })}
        onLoadedMetadata={e => setTime({ t: 0, d: e.currentTarget.duration || 0 })}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", display: "block", cursor: ended ? "default" : "pointer" }} />

      <div style={{ position: "absolute", left: 16, right: 16, top: "calc(env(safe-area-inset-top, 0px) + 14px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        {muted
          ? <Button variant="secondary" size="sm" icon="speaker-slash" onClick={toggleSound} style={{ background: "rgba(11,18,48,.72)", backdropFilter: "blur(8px)" }}>Activer le son</Button>
          : <IconButton icon="speaker-high" label="Couper le son" size={36} onClick={toggleSound} />}
        <Button variant="secondary" size="sm" iconRight={ended ? "x" : "caret-right"} onClick={() => close(ended ? "close" : "skip")} style={{ background: "rgba(11,18,48,.72)", backdropFilter: "blur(8px)" }}>{ended ? "Fermer" : "Passer"}</Button>
      </div>

      {paused && !ended && <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)" }}><IconButton icon="play" label="Reprendre" variant="gold" size={72} onClick={togglePlay} /></div>}

      {ended
        ? <div className="mp-rise" style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "56px var(--gutter, 20px) calc(env(safe-area-inset-bottom, 0px) + 22px)", background: "linear-gradient(180deg,rgba(10,17,46,0) 0%,rgba(10,17,46,.92) 38%)", display: "flex", flexDirection: "column", gap: 10 }}>
            <Button block icon="envelope-simple" onClick={() => close("cta")}>{ctaLabel}</Button>
            <Button block variant="ghost" size="sm" icon="arrow-counter-clockwise" onClick={replay}>Revoir l’intro</Button>
          </div>
        : <div style={{ position: "absolute", left: 20, right: 20, bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(247,241,230,.18)", overflow: "hidden" }}>
              <div style={{ width: "100%", height: "100%", background: "var(--grad-gold)", transform: "scaleX(" + progress + ")", transformOrigin: "left", transition: "transform .25s linear" }}></div>
            </div>
            <span style={{ font: "var(--text-mono)", color: "var(--text-on-dark-3)", minWidth: 34, textAlign: "right" }}>{fmt(time.d - time.t)}</span>
          </div>}
    </div>
  );
}
