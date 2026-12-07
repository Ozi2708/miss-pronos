// Navigation adossée à l'historique du navigateur.
// Sur Android, le bouton retour et le swipe depuis le bord déclenchent `popstate` : chaque écran est une entrée
// d'historique, donc le retour système revient à l'écran précédent et ne quitte l'app que depuis l'accueil.
// Les panneaux du bas (Sheet) et l'intro du design system posent leur propre entrée et se ferment au retour.
import { useEffect, useState } from 'react';

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const depth = () => history.state?.mp ?? 0;
const onOverlay = () => Boolean(history.state?.missPronosSheet || history.state?.missPronosIntro);
let pendingReset = null;
let pendingNav = null;

if (typeof window !== 'undefined') {
  // Rechargement pendant qu'un panneau était ouvert : l'entrée du panneau n'a plus de panneau.
  if (onOverlay() || history.state?.mp === undefined) history.replaceState({ mp: 0 }, '');
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    if (onOverlay()) return;
    if (pendingReset !== null && depth() === 0) {
      const path = pendingReset;
      pendingReset = null;
      history.replaceState({ mp: 0 }, '', path);
    }
    if (pendingNav) {
      const next = pendingNav;
      pendingNav = null;
      // Après les autres écouteurs : le panneau qu'on referme doit d'abord voir son propre retour. Sinon, s'il
      // appartient à l'écran quitté, il serait démonté avant et reculerait une seconde fois.
      setTimeout(() => { if (next.reset) doReset(next.reset); else apply(next.path, next.opts); }, 0);
      return;
    }
    emit();
  });
}

function apply(path, { replace = false } = {}) {
  if (path === location.pathname + location.search) return emit();
  if (replace) history.replaceState({ mp: depth() }, '', path);
  else history.pushState({ mp: depth() + 1 }, '', path);
  emit();
}

/** Change d'écran. Depuis un panneau ouvert, on le referme d'abord (son entrée d'historique s'en va). */
export function navigate(path, opts) {
  if (onOverlay()) {
    pendingNav = { path, opts };
    history.back();
    return;
  }
  apply(path, opts);
}

/** Bouton retour de l'interface : revient en arrière si l'écran précédent est dans l'app. */
export function back(fallback = '/') {
  if (depth() > 0) history.back();
  else navigate(fallback, { replace: true });
}

/** Repart de la racine : le retour ne ramène pas à l'écran quitté. */
export function reset(path) {
  if (onOverlay()) {
    pendingNav = { reset: path };
    history.back();
    return;
  }
  doReset(path);
}

function doReset(path) {
  const d = depth();
  if (d === 0) return apply(path, { replace: true });
  pendingReset = path;
  history.go(-d);
}

/** Onglets : depuis l'accueil on empile (le retour y revient), entre onglets on remplace. */
export function goTab(path) {
  if (location.pathname === path && !onOverlay()) return;
  if (path === '/') return depth() > 0 ? reset('/') : navigate('/', { replace: true });
  navigate(path, { replace: location.pathname !== '/' && depth() > 0 });
}

export function useRoute() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  const parts = location.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  return { path: '/' + parts.join('/'), page: parts[0] || '', sub: parts[1] };
}
