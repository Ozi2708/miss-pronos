// Classement des duels : pur et testé. Elo (comme aux échecs) : chaque Miss part à 1 500 points ; à chaque duel,
// la gagnante prend des points à la perdante, d'autant plus que la perdante était mieux classée (32 au plus).
import { eloUpdate, nextPair } from './game.js';

export const ELO_START = 1500;

/** Un duel joué : nouveaux points, présences et bilan victoires / défaites. */
export function playDuel(d, winner, loser) {
  const counts = { ...d.counts, [winner]: (d.counts?.[winner] || 0) + 1, [loser]: (d.counts?.[loser] || 0) + 1 };
  const w = d.wins || {};
  const wins = {
    ...w,
    [winner]: { w: (w[winner]?.w || 0) + 1, l: w[winner]?.l || 0 },
    [loser]: { w: w[loser]?.w || 0, l: (w[loser]?.l || 0) + 1 },
  };
  return { n: (d.n || 0) + 1, ratings: eloUpdate(d.ratings || {}, winner, loser), counts, wins };
}

export const emptyDuels = () => ({ n: 0, ratings: {}, counts: {}, wins: {} });

/** Le classement : points décroissants, puis l'ordre des écharpes ; avec le bilan qui explique chaque rang. */
export function duelRanking(candidates, d) {
  return candidates
    .map((m) => {
      const rec = d.wins?.[m.id];
      return { m, id: m.id, r: d.ratings?.[m.id] ?? ELO_START, seen: d.counts?.[m.id] || 0, w: rec?.w || 0, l: rec?.l || 0, tracked: !!rec };
    })
    .sort((a, b) => b.r - a.r || a.m.number - b.m.number)
    .map((x, i) => ({ ...x, rank: i + 1, pts: Math.round(x.r) }));
}

const plural = (n, word) => n + ' ' + word + (n > 1 ? 's' : '');

/** Pourquoi elle est là, en une ligne. */
export function duelWhy(x) {
  const points = x.pts.toLocaleString('fr-FR') + ' pts';
  if (x.tracked) return plural(x.w, 'victoire') + ' · ' + plural(x.l, 'défaite') + ' · ' + points;
  if (x.seen) return plural(x.seen, 'duel') + ' · ' + points;
  return 'Pas encore vue en duel · ' + points;
}

// ---------- Tenue des duels ----------
// Les deux Miss d'un duel sont toujours dans la même tenue : habillées (portrait officiel) ou en maillot.
// Les deux tenues nourrissent le même classement.
export const TENUES = [{ value: 'mix', label: 'Les deux' }, { value: 'ville', label: 'Habillées' }, { value: 'maillot', label: 'En maillot' }];

/** Le duel suivant : les Miss les moins vues, une tenue commune, et en maillot la même photo (1 ou 2) pour les deux. */
export function makeDuel(ids, counts, tenue, maillots = {}, random = Math.random) {
  const [a, b] = nextPair(ids, counts || {}, random);
  const look = tenue === 'mix' ? (random() < 0.5 ? 'ville' : 'maillot') : tenue === 'maillot' ? 'maillot' : 'ville';
  const two = (id) => (maillots[id] || 1) >= 2;
  const n = look === 'maillot' && two(a) && two(b) && random() < 0.5 ? 2 : 1;
  return { a, b, look, n };
}

/** Les présences une fois ce duel joué (pareil quelle que soit la gagnante) : de quoi préparer le duel d'après. */
export const countsAfter = (counts, p) => ({ ...counts, [p.a]: (counts?.[p.a] || 0) + 1, [p.b]: (counts?.[p.b] || 0) + 1 });
