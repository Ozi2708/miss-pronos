// Installation sur l'écran d'accueil : Chrome Android la propose en un geste ; sur iPhone, il faut passer par
// « Partager › Ajouter à l'écran d'accueil » (InstallSheet explique comment, selon le navigateur).
import { useEffect, useReducer } from 'react';

let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
  // Demande au navigateur de ne pas effacer les données de l'app quand le téléphone manque de place.
  navigator.storage?.persist?.().catch(() => {});
}

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
export const isAndroid = () => /Android/i.test(navigator.userAgent);
/** iPhone et iPad (un iPad récent se présente comme un Mac tactile). */
export const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Version d'iOS : Safari fige « OS 18_x » dans son identifiant depuis iOS 26, sa propre version (« Version/27.2 ») suit iOS. */
export function iosMajor(ua = navigator.userAgent) {
  const os = +(ua.match(/OS (\d+)_/)?.[1] || 0);
  const safari = /CriOS|FxiOS|EdgiOS/.test(ua) ? 0 : +(ua.match(/Version\/(\d+)/)?.[1] || 0);
  return Math.max(os, safari);
}

/**
 * Où on est, pour expliquer comment installer :
 * ios-safari, ios-chrome, ios-other (Firefox, Edge…), ios-inapp (navigateur d'Instagram, Facebook…),
 * android, android-inapp, desktop.
 */
export function browserKind(ua = navigator.userAgent, ios = isIOS()) {
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Snapchat|LinkedInApp|musical_ly|BytedanceWebview|TikTok|Line\//i.test(ua);
  if (ios) {
    if (inApp) return 'ios-inapp';
    if (/CriOS/.test(ua)) return 'ios-chrome';
    if (/FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\//.test(ua)) return 'ios-other';
    return 'ios-safari';
  }
  if (/Android/i.test(ua)) return inApp || /; wv\)/.test(ua) ? 'android-inapp' : 'android';
  return 'desktop';
}

export function useInstall() {
  const [, rerender] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    listeners.add(rerender);
    return () => listeners.delete(rerender);
  }, []);
  return {
    installed: isStandalone(),
    canPrompt: Boolean(deferred),
    kind: browserKind(),
    /** Sur un téléphone, pas encore installée : on peut expliquer comment faire. */
    mobile: isIOS() || isAndroid(),
    async prompt() {
      if (!deferred) return 'unavailable';
      const e = deferred;
      await e.prompt();
      const { outcome } = await e.userChoice;
      deferred = null;
      notify();
      return outcome;
    },
  };
}
