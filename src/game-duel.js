// Classement des duels : pur et testé. Elo (comme aux échecs) : chaque Miss part à 1 500 points ; à chaque duel,
// la gagnante prend des points à la perdante, d'autant plus que la perdante était mieux classée (32 au plus).
import { eloUpdate } from './game.js';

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
