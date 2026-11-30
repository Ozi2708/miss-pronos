// Fiches des candidates (infos, portrait chinois, culture G) et photos en maillot.
// Le fichier est chargé à la demande : la première fiche ouverte ou le premier duel le télécharge, une seule fois.
import { useEffect, useState } from 'react';

let cache = null;
let pending = null;

export function loadFiches() {
  if (cache) return Promise.resolve(cache);
  pending ??= import('../data/fiches.json').then((m) => (cache = m.default)).catch((e) => { pending = null; throw e; });
  return pending;
}

/** Les fiches, ou null tant qu'elles se chargent (ou si le réseau manque : l'écran garde l'essentiel). */
export function useFiches() {
  const [f, setF] = useState(cache);
  useEffect(() => {
    if (f) return undefined;
    let live = true;
    loadFiches().then((x) => live && setF(x)).catch(() => {});
    return () => { live = false; };
  }, [f]);
  return f;
}

export const maillotUrl = (id, n = 1) => '/photos/maillot/' + id + '-' + n + '.jpg';

const fr = (n) => String(n).replace('.', ',');

/** « 16,5/20 · meilleure note du test », « 15,5/20 · 2e note, ex æquo », ou la note non publiée. */
export function cultureLabel(cg) {
  if (!cg) return 'Note non publiée : seules les 7 meilleures l’ont été';
  const place = cg.rang === 1 ? (cg.exaequo ? 'meilleure note, ex æquo' : 'meilleure note du test') : cg.rang + 'e note' + (cg.exaequo ? ', ex æquo' : '');
  return fr(cg.note) + '/20 · ' + place;
}

/** « 14 juin 2026 ». */
export function frDate(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(iso + 'T12:00:00'));
}

/** « 1,76 m ». */
export const metres = (cm) => (cm ? (cm / 100).toFixed(2).replace('.', ',') + ' m' : null);
