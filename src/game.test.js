import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX, PRONO_MAX, LIVE_MAX, AT_STAKE, normPlayer, standings, score, tieNote, round, trophies, status, effectiveStage, votesClosed, scopePlayers, favorites, eloUpdate, missVerdict, reachOf } from './game.js';

const R = {
  top12: ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'corse', 'iledefrance', 'nouvellecaledonie', 'bretagne', 'guyane'],
  top5: ['tahiti', 'guadeloupe', 'provence', 'normandie', 'martinique'],
  podium: ['guadeloupe', 'tahiti', 'provence', 'martinique', 'normandie'],
};
const label = (id) => 'Miss ' + id;

const perfect = normPlayer({ id: 'a', name: 'Alice', prono: { top12: R.top12, top3: R.podium.slice(0, 3) }, live: { top12: R.top12, top5: R.top5, podium: R.podium } });
const blank = normPlayer({ id: 'b', name: 'Bruno', prono: null, live: null });
const half = normPlayer({ id: 'c', name: 'Chloé', me: true, prono: { top12: R.top12.slice(0, 6).concat(['picardie', 'lorraine', 'limousin', 'auvergne', 'corse', 'mayotte'].slice(0, 6)), top3: ['tahiti', 'guadeloupe', 'provence'] }, live: { top12: R.top12.slice(0, 10), top5: ['tahiti', 'guadeloupe', 'corse'], podium: ['tahiti', 'guadeloupe', 'provence', null, null] } });

test('le barème fait 500 points : 30 % avant le show, 70 % pendant, en trois annonces', () => {
  assert.equal(PRONO_MAX, 150);
  assert.equal(LIVE_MAX, 350);
  assert.equal(MAX, 500);
  assert.equal(PRONO_MAX / MAX, 0.3);
  assert.deepEqual(AT_STAKE.slice(1), [180, 100, 220]);
  assert.equal(AT_STAKE[1] + AT_STAKE[2] + AT_STAKE[3], MAX);
});

test('points avant, pendant et combinés', () => {
  assert.equal(score(perfect, 3, R, 'prono').total, PRONO_MAX);
  assert.equal(score(perfect, 3, R, 'live').total, LIVE_MAX);
  assert.equal(score(half, 3, R, 'prono').total, 55);   // 7 Miss du Top 12 (35) + 2e dauphine (20)
  assert.equal(score(half, 3, R, 'live').total, 160);   // 10 Miss du Top 12 (100) + 2 finalistes (40) + 2e dauphine au podium (20)
  assert.equal(score(half, 3, R).total, 215);
  const s = score(half, 3, R);
  assert.equal(s.avant + s.pendant, s.total);
  // le classement garde les pronos du joueur (les points ne les écrasent pas)
  const row = standings([half], 3, R)[0];
  assert.deepEqual(row.prono.top3, ['tahiti', 'guadeloupe', 'provence']);
  assert.equal(row.live.podium[0], 'tahiti');
  assert.equal(row.avant, 55);
  assert.equal(row.pendant, 160);
  assert.equal(score(half, 1, R, 'live').left, 100 + 130);
  const pronoFirst = normPlayer({ id: 'e', name: 'Emma', prono: { top12: R.top12, top3: R.podium.slice(0, 3) }, live: null });
  assert.deepEqual(standings([half, pronoFirst], 3, R, 'prono').map((x) => x.id), ['e', 'c']);
  assert.deepEqual(standings([half, pronoFirst], 3, R, 'live').map((x) => x.id), ['c', 'e']);
});

test('un joueur parfait marque tout, un joueur vide rien', () => {
  assert.equal(score(perfect, 3, R).total, MAX);
  assert.equal(score(blank, 3, R).total, 0);
  assert.equal(score(perfect, -1, R).total, 0);
  assert.equal(score(perfect, -1, R).left, MAX);
});

test('les points tombent à chaque annonce', () => {
  assert.equal(score(perfect, 1, R).total, 180);
  assert.equal(score(perfect, 2, R).total, 280);
  assert.equal(score(perfect, 0, R).total, 0);
});

test('les choix masqués (null) comptent comme vides', () => {
  const p = normPlayer({ id: 'x', name: 'X', prono: { top12: R.top12, top3: [null, null, null] }, live: { top12: null, top5: null, podium: null } });
  assert.deepEqual(p.live.top5, []);
  assert.equal(p.live.podium.length, 5);
  assert.equal(score(p, 1, R).total, 60);
});

test('classement, rangs et égalités', () => {
  const t = standings([blank, half, perfect], 3, R);
  assert.deepEqual(t.map((x) => x.id), ['a', 'c', 'b']);
  assert.deepEqual(t.map((x) => x.rank), [1, 2, 3]);
  const twin = normPlayer({ ...perfect, id: 'd', name: 'Dora' });
  const t2 = standings([perfect, twin], 3, R);
  assert.equal(t2[0].rank, 1);
  assert.equal(t2[1].rank, 1);
  assert.equal(tieNote(t2[0], t2[1]), 'ex aequo');
  assert.equal(t[1].move, 0);
});

test('hors course quand le retard dépasse les points possibles', () => {
  const t = standings([perfect, blank], 2, R);
  const b = t.find((x) => x.id === 'b');
  assert.equal(b.inRace, false);
});

test('manches, trophées et statut des Miss', () => {
  const players = [perfect, half, blank];
  const r1 = round(players, 1, R, label);
  assert.equal(r1.best[0].id, 'a');
  const T = trophies(players, 3, R, label);
  const oeil = T.find((x) => x.id === 'oeil');
  assert.deepEqual(oeil.winnerIds, ['a']);
  assert.deepEqual(oeil.winners, ['Alice']);
  assert.equal(status('guadeloupe', 3, R).label, 'Miss France 2027');
  assert.equal(status('picardie', 1, R).label, 'Éliminée');
  assert.equal(status('tahiti', -1, R), null);
  assert.ok(favorites(players, [{ id: 'tahiti' }, { id: 'picardie' }]).length >= 1);
});

test('l’heure de fermeture fait passer aux défilés', () => {
  const show = { stage: -1, locks_at: '2026-12-12T21:10:00+01:00' };
  assert.equal(effectiveStage(show, new Date('2026-12-12T21:09:59+01:00').getTime()), -1);
  assert.equal(effectiveStage(show, new Date('2026-12-12T21:10:00+01:00').getTime()), 0);
  assert.equal(effectiveStage({ ...show, stage: 2 }, 0), 2);
});

test('votes fermés par la régie : seulement pendant le live', () => {
  const show = { stage: -1, locks_at: '2026-12-12T21:10:00+01:00', votes_closed: true };
  const avant = new Date('2026-12-12T21:00:00+01:00').getTime(), pendant = new Date('2026-12-12T22:00:00+01:00').getTime();
  assert.equal(votesClosed(show, avant), false);
  assert.equal(votesClosed(show, pendant), true);
  assert.equal(votesClosed({ ...show, stage: 1 }, pendant), true);
  assert.equal(votesClosed({ ...show, stage: 3 }, pendant), false);
  assert.equal(votesClosed({ ...show, votes_closed: false }, pendant), false);
  assert.equal(votesClosed(null, pendant), false);
});

test('duel : la gagnante prend des points Elo', () => {
  const r = eloUpdate({}, 'tahiti', 'corse');
  assert.ok(r.tahiti > 1500 && r.corse < 1500);
});

import { playDuel, duelRanking, duelWhy, emptyDuels } from './game-duel.js';

test('duels : victoires, défaites et explication du rang', () => {
  const cs = [{ id: 'alsace', number: 1 }, { id: 'corse', number: 8 }, { id: 'tahiti', number: 31 }];
  let d = emptyDuels();
  d = playDuel(d, 'tahiti', 'corse');
  d = playDuel(d, 'tahiti', 'alsace');
  d = playDuel(d, 'corse', 'alsace');
  const rk = duelRanking(cs, d);
  assert.deepEqual(rk.map((x) => x.id), ['tahiti', 'corse', 'alsace']);
  assert.equal(rk[0].w, 2); assert.equal(rk[0].l, 0);
  assert.match(duelWhy(rk[0]), /^2 victoires · 0 défaite · 1\s5\d\d pts$/);
  assert.equal(d.n, 3);
  // Duels joués avant le comptage des victoires : on montre le nombre de duels et les points.
  const old = { n: 4, ratings: { corse: 1530 }, counts: { corse: 4 }, wins: {} };
  assert.match(duelWhy(duelRanking(cs, old)[0]), /^4 duels · 1\s530 pts$/);
  assert.match(duelWhy(duelRanking(cs, old)[2]), /^Pas encore vue en duel/);
});

import { makeDuel, countsAfter } from './game-duel.js';

test('duels : même tenue pour les deux Miss, photo commune en maillot', () => {
  const ids = ['alsace', 'corse', 'tahiti', 'picardie'];
  const maillots = { alsace: 2, corse: 2, tahiti: 1, picardie: 2 };
  for (let k = 0; k < 200; k++) {
    const d = makeDuel(ids, {}, 'mix', maillots);
    assert.ok(d.a !== d.b && ['ville', 'maillot'].includes(d.look));
    if (d.look === 'ville') assert.equal(d.n, 1);
    if (d.a === 'tahiti' || d.b === 'tahiti') assert.equal(d.n, 1);
    assert.equal(makeDuel(ids, {}, 'maillot', maillots).look, 'maillot');
    assert.equal(makeDuel(ids, {}, 'ville', maillots).look, 'ville');
  }
  assert.deepEqual(countsAfter({ alsace: 2 }, { a: 'alsace', b: 'corse' }), { alsace: 3, corse: 1 });
});

test('ligue : seulement ses membres, et moi toujours', () => {
  const ps = [{ id: 'moi', me: true }, { id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.deepEqual(scopePlayers(ps, null).map((p) => p.id), ['moi', 'a', 'b', 'c']);
  assert.deepEqual(scopePlayers(ps, { members: [{ id: 'b' }, { id: 'moi' }, { id: 'parti' }] }).map((p) => p.id), ['moi', 'b']);
  assert.deepEqual(scopePlayers(ps, { members: [{ id: 'c' }] }).map((p) => p.id), ['moi', 'c']);
});

test('tops & flops des Miss : favorites, chutes, surprises et notes face au résultat', () => {
  const ids = ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'corse', 'iledefrance', 'nouvellecaledonie', 'bretagne', 'guyane', 'lorraine', 'picardie', 'aquitaine'];
  const C = ids.map((id) => ({ id }));
  // Trois joueurs : tous misent sur Lorraine (éliminée) ; personne ne croit en Provence (4e dauphine… ici 3e place).
  const fan = (n, top3) => normPlayer({ id: n, name: n, prono: { top12: ['lorraine', 'aquitaine', 'tahiti', 'guadeloupe', 'normandie', 'martinique', 'alsace', 'reunion', 'corse', 'iledefrance', 'bretagne', 'guyane'], top3 }, live: { top12: [], top5: ['tahiti', 'guadeloupe', 'corse', 'normandie', 'martinique'], podium: [null, null, null, null, null] } });
  const P = [fan('x', ['guadeloupe', 'tahiti', 'lorraine']), fan('y', ['lorraine', 'tahiti', 'guadeloupe']), fan('z', ['tahiti', 'guadeloupe', 'corse']), blank];
  const notes = { tahiti: 4.5, guadeloupe: 4, corse: 3.9, lorraine: 3.8, provence: 2, martinique: 2.5, normandie: 3 };
  assert.equal(missVerdict(P, C, 0, R).ready, false, 'rien avant le Top 12');
  assert.equal(reachOf('guadeloupe', 3, R), 7);
  assert.equal(reachOf('normandie', 3, R), 3);
  assert.equal(reachOf('lorraine', 1, R), 0);
  const v = missVerdict(P, C, 3, R, (id) => notes[id] ?? null);
  assert.equal(v.n, 3, 'seuls les joueurs avec un prono comptent');
  assert.equal(v.winner.id, 'guadeloupe');
  assert.equal(v.mfFound, 1);
  assert.ok(!v.tops.some((x) => x.id === 'guadeloupe'), 'Miss France est à part, pas dans « vu juste »');
  assert.deepEqual(v.tops.map((x) => x.id), ['tahiti', 'martinique', 'normandie']);
  assert.deepEqual(v.flops.map((x) => x.id), ['lorraine', 'aquitaine'], 'choisies par tous, éliminées');
  assert.equal(v.flops[0].mf, 1);
  assert.deepEqual(v.stopped.map((x) => x.id), ['corse'], 'dans 3 Top 5 du live, pas finaliste');
  assert.equal(v.surprises[0].id, 'provence', 'personne n’y croyait, elle finit sur le podium');
  assert.equal(v.surprises[0].top12, 0);
  assert.equal(v.coeur[0].id, 'tahiti');
  assert.equal(v.sous[0].id, 'provence', 'la moins bien notée qui est allée loin');
  assert.equal(v.perfect5, 0);
  assert.equal(v.avg12, 10, '10 qualifiées sur 12 dans chaque prono');
  assert.equal(v.best12, 10);
});
