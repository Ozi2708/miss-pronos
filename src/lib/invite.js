// Lien d'invitation dans une ligue : /rejoindre/CODE. On garde le code sur l'appareil (il faut parfois d'abord se
// connecter ou rejoindre Miss Pronos), on repart de l'accueil, et l'app propose la ligue dès que le joueur est prêt.
import { appUrl } from './share.js';

const KEY = 'mp-invite';
export const cleanCode = (c) => String(c || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

if (typeof window !== 'undefined') {
  const m = location.pathname.match(/^\/rejoindre\/([A-Za-z0-9-]{4,12})\/?$/);
  if (m) {
    try { localStorage.setItem(KEY, cleanCode(m[1])); } catch { /* rien */ }
    history.replaceState({ mp: 0 }, '', '/');
  }
}

export function pendingInvite() { try { return localStorage.getItem(KEY); } catch { return null; } }
export function clearInvite() { try { localStorage.removeItem(KEY); } catch { /* rien */ } }
export const inviteUrl = (code) => appUrl() + '/rejoindre/' + code;
/** « CAN APE » : le code en deux blocs, plus facile à dicter. */
export const spacedCode = (code) => (code || '').slice(0, 3) + ' ' + (code || '').slice(3);
