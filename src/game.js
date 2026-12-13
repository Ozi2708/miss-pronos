// Le jeu, en une seule source pour l'Accueil, les Pronos, le Live et le Classement : étapes de la soirée, barème,
// calcul des points (score, points encore possibles, départage, manches, favorites, trophées).
// Pur, sans React ni réseau : les joueurs viennent de mf_board() (choix des autres masqués tant qu'ils pourraient
// servir à copier), les résultats de la régie (mf_show). Rien n'est saisi à la main.

// Étapes : -1 avant le show (pronos ouverts jusqu'à la fermeture), 0 défilés, 1 annonce du Top 12, 2 annonce du Top 5, 3 couronnement.
export const STAGES = [{ id: 'defiles', label: 'Défilés' }, { id: 'top12', label: 'Top 12' }, { id: 'top5', label: 'Top 5' }, { id: 'sacre', label: 'Couronnement' }];
export const PHASES = [{ id: 'avant', label: 'Avant le show', live: false }].concat(STAGES);
export const ROUNDS = [null, 'Annonce du Top 12', 'Annonce du Top 5', 'Couronnement'];
export const PODIUM_LABELS = ['Miss France 2027', '1re dauphine', '2e dauphine', '3e dauphine', '4e dauphine'];
export const TOP3_LABELS = PODIUM_LABELS.slice(0, 3);
// Barème (9 décembre 2026, choix de Val) : 30 % des points avant le show, 70 % pendant.
export const BAREME = { prono: { top12: 5, mf: 50, dauphine: 20 }, live: { top12: 10, top5: 20, mf: 50, rang: 20 } };
const B0 = BAREME;
/** Le maximum de chaque vote : prono Top 12, prono Top 3, revote Top 12, revote Top 5, podium du live. */
export const MAXES = { p12: 12 * B0.prono.top12, p3: B0.prono.mf + 2 * B0.prono.dauphine, l12: 12 * B0.live.top12, l5: 5 * B0.live.top5, pod: B0.live.mf + 4 * B0.live.rang };
export const PRONO_MAX = MAXES.p12 + MAXES.p3;              // 60 + 90 = 150 (30 %)
export const LIVE_MAX = MAXES.l12 + MAXES.l5 + MAXES.pod;   // 120 + 100 + 130 = 350 (70 %)
export const MAX = PRONO_MAX + LIVE_MAX;                    // 500
export const AT_STAKE = [null, MAXES.p12 + MAXES.l12, MAXES.l5, MAXES.p3 + MAXES.pod]; // points en jeu à chaque annonce : 180, 100, 220
/** Les trois façons de lire le classement : tout, les pronos d'avant-show, les revotes du live. */
export const PARTS = [{ value: 'all', label: 'Combiné' }, { value: 'prono', label: 'Avant' }, { value: 'live', label: 'Pendant' }];
export const partMax = (part) => (part === 'prono' ? PRONO_MAX : part === 'live' ? LIVE_MAX : MAX);

const EMPTY3 = [null, null, null];
const EMPTY5 = [null, null, null, null, null];
const fixed = (list, n) => Array.from({ length: n }, (_, i) => (list && list[i]) || null);

/** Un joueur prêt pour le calcul : les choix masqués deviennent des listes vides. */
export function normPlayer(p) {
  const prono = { top12: (p.prono && p.prono.top12) || [], top3: fixed(p.prono && p.prono.top3, 3) };
  const live = { top12: (p.live && p.live.top12) || [], top5: (p.live && p.live.top5) || [], podium: fixed(p.live && p.live.podium, 5) };
  return { ...p, prono, live, now: p.now || { top12: prono.top12.length, top3: prono.top3.filter(Boolean).length } };
}

/** Les résultats officiels connus à une étape. */
export function resultsOf(show) {
  return { top12: (show && show.top12) || [], top5: (show && show.top5) || [], podium: (show && show.podium) || [] };
}

export const hitsIn = (list, ref) => (list || []).filter((id) => id && (ref || []).includes(id)).length;
export const isReady = (p) => p.now && p.now.top12 === 12 && p.now.top3 === 3;

// Détail des points d'un joueur à une étape : une ligne par vote, avec ce qui est acquis et ce qui reste possible.
export function lines(p, s, R) {
  const B = BAREME;
  const known = s >= 2 ? R.top5 : s >= 1 ? R.top12 : null;
  const alive = (id) => !!id && (!known || known.includes(id));
  const p12 = p.prono.top12 || [], p3 = p.prono.top3 || EMPTY3, L = p.live;
  const pod = R.podium || [];
  const mfOk = !!p3[0] && p3[0] === pod[0], d1 = !!p3[1] && p3[1] === pod[1], d2 = !!p3[2] && p3[2] === pod[2];
  const podOk = (L.podium || EMPTY5).map((id, i) => !!id && pod[i] === id);
  const exact = podOk.filter(Boolean).length;
  return [
    { key: 'p12', group: 'prono', label: 'Prono · Top 12', round: 1, done: s >= 1, hits: hitsIn(p12, R.top12), of: 12, picked: p12.length, pts: hitsIn(p12, R.top12) * B.prono.top12, max: MAXES.p12,
      left: s >= 1 ? 0 : (s < 0 ? 12 : p12.length) * B.prono.top12, detail: s >= 1 ? hitsIn(p12, R.top12) + '/12 trouvées' + (p12.length < 12 ? ' · ' + p12.length + ' choisies' : '') : p12.length + '/12 choisies' },
    { key: 'l12', group: 'live', label: 'Revote · Top 12', round: 1, done: s >= 1, hits: hitsIn(L.top12, R.top12), of: 12, pts: hitsIn(L.top12, R.top12) * B.live.top12, max: MAXES.l12,
      left: s >= 1 ? 0 : MAXES.l12, detail: s >= 1 ? hitsIn(L.top12, R.top12) + '/12 trouvées' : 'ouvert jusqu’à l’annonce' },
    { key: 'l5', group: 'live', label: 'Revote · Top 5', round: 2, done: s >= 2, hits: hitsIn(L.top5, R.top5), of: 5, pts: hitsIn(L.top5, R.top5) * B.live.top5, max: MAXES.l5,
      left: s >= 2 ? 0 : MAXES.l5, detail: s >= 2 ? hitsIn(L.top5, R.top5) + '/5 trouvées' : s >= 1 ? 'ouvert jusqu’à l’annonce' : 's’ouvre au Top 12' },
    { key: 'p3', group: 'prono', label: 'Prono · Top 3', round: 3, done: s >= 3, hits: (mfOk ? 1 : 0) + (d1 ? 1 : 0) + (d2 ? 1 : 0), of: 3, pts: (mfOk ? B.prono.mf : 0) + (d1 ? B.prono.dauphine : 0) + (d2 ? B.prono.dauphine : 0), max: MAXES.p3,
      left: s >= 3 ? 0 : (s < 0 || alive(p3[0]) ? B.prono.mf : 0) + (s < 0 || alive(p3[1]) ? B.prono.dauphine : 0) + (s < 0 || alive(p3[2]) ? B.prono.dauphine : 0),
      detail: s >= 3 ? 'Miss France ' + (mfOk ? '✓' : '✗') + ' · 1re ' + (d1 ? '✓' : '✗') + ' · 2e ' + (d2 ? '✓' : '✗') : p3.filter(Boolean).length + '/3 choisies' + (known && p3[0] && !alive(p3[0]) ? ' · sa Miss France est éliminée' : '') },
    { key: 'pod', group: 'live', label: 'Revote · podium', round: 3, done: s >= 3, hits: exact, of: 5, pts: (podOk[0] ? B.live.mf : 0) + podOk.slice(1).filter(Boolean).length * B.live.rang, max: MAXES.pod,
      left: s >= 3 ? 0 : MAXES.pod, detail: s >= 3 ? exact + (exact > 1 ? ' places exactes' : ' place exacte') : s >= 2 ? 'ouvert jusqu’au verdict' : 's’ouvre au Top 5' },
  ];
}

/** Points d'un joueur à une étape. `part` : 'all' (combiné), 'prono' (avant le show) ou 'live' (pendant). */
export function score(p, s, R, part = 'all') {
  const L = lines(p, s, R);
  const inPart = (l) => part === 'all' || l.group === part;
  const sum = (f) => L.filter((l) => l.done && f(l)).reduce((a, l) => a + l.pts, 0);
  const total = sum(inPart);
  const left = L.filter(inPart).reduce((a, l) => a + l.left, 0);
  return { total, left, avant: sum((l) => l.group === 'prono'), pendant: sum((l) => l.group === 'live'), lines: L, mfProno: L[3].done && !!(p.prono.top3 || [])[0] && p.prono.top3[0] === R.podium[0], p12: L[0].done ? L[0].hits : 0, exact: L[4].done ? L[4].hits : 0 };
}

// Classement à une étape, avec départage : 1. Miss France trouvée en prono, 2. Miss du Top 12 trouvées en prono, 3. places exactes du podium live.
// `part` classe sur les points d'avant le show ('prono'), du live ('live') ou des deux ('all'), avec le départage de cette partie.
export function standings(players, s, R, part = 'all') {
  const ps = players.map((p) => ({ ...p, ...score(p, s, R, part) }));
  if (!ps.length) return ps;
  const key = (x) => (part === 'live' ? [x.total, x.exact] : part === 'prono' ? [x.total, x.mfProno ? 1 : 0, x.p12] : [x.total, x.mfProno ? 1 : 0, x.p12, x.exact]);
  const cmp = (a, b) => { const ka = key(a), kb = key(b); for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i] - ka[i]; return a.me ? -1 : b.me ? 1 : a.name.localeCompare(b.name, 'fr'); };
  ps.sort(cmp);
  ps.forEach((x) => { x.rank = 1 + ps.filter((y) => cmp(y, x) < 0 && key(y).join() !== key(x).join()).length; });
  const lead = ps[0].total;
  ps.forEach((x, i) => {
    x.inRace = s >= 3 ? x.rank === 1 : x.total + x.left >= lead;
    x.tieWith = s >= 1 ? ps.filter((y) => y !== x && y.total === x.total).map((y) => y.name) : [];
    x.gapUp = i > 0 ? ps[i - 1].total - x.total : null;
    x.gapDown = i < ps.length - 1 ? x.total - ps[i + 1].total : null;
  });
  if (s >= 2) {
    const prev = standings(players, s - 1, R, part);
    ps.forEach((x) => { const o = prev.find((y) => y.id === x.id); x.move = o.rank - x.rank; x.prevRank = o.rank; x.gained = x.total - o.total; });
  } else ps.forEach((x) => { x.move = 0; x.gained = x.total; });
  return ps;
}

// Pourquoi deux joueurs à égalité de points ne sont pas au même rang.
export function tieNote(a, b, part = 'all') {
  if (a.total !== b.total) return null;
  if (part === 'live') return a.exact !== b.exact ? 'plus de places exactes sur le podium du live' : 'ex aequo';
  if (a.mfProno !== b.mfProno) return (a.mfProno ? a.name : b.name) + ' avait trouvé Miss France dès l’avant-show';
  if (a.p12 !== b.p12) return 'plus de Miss du Top 12 trouvées en prono (' + Math.max(a.p12, b.p12) + ' contre ' + Math.min(a.p12, b.p12) + ')';
  if (part !== 'prono' && a.exact !== b.exact) return 'plus de places exactes sur le podium du live';
  return 'ex aequo';
}

// Une manche = une annonce : qui a marqué quoi, et ce que la manche raconte. `label(id)` donne « Miss Région ».
export function round(players, r, R, label) {
  const pts = players.map((p) => ({ id: p.id, name: p.name, me: !!p.me, pts: score(p, r, R).total - score(p, r - 1, R).total })).sort((a, b) => b.pts - a.pts);
  const best = pts.filter((x) => x.pts === pts[0].pts);
  const avg = pts.length ? Math.round(pts.reduce((a, x) => a + x.pts, 0) / pts.length) : 0;
  const facts = [];
  if (r === 1) {
    const T = R.top12;
    const all = T.filter((id) => players.length > 1 && players.every((p) => p.prono.top12.includes(id)));
    if (all.length) facts.push({ icon: 'users-three', text: 'Tout le groupe avait ' + all.map(label).join(' et ') + ' dans son prono.' });
    T.forEach((id) => { const w = players.filter((p) => p.prono.top12.includes(id)); if (w.length === 1 && players.length > 1) facts.push({ icon: 'poker-chip', text: w[0].name + ' était seul·e à miser sur ' + label(id) + '.' }); });
    T.forEach((id) => { if (!players.some((p) => p.prono.top12.includes(id))) facts.push({ icon: 'lightning', text: 'Personne n’avait vu venir ' + label(id) + '.' }); });
  }
  if (r === 2) {
    const miss = {};
    players.forEach((p) => p.live.top5.forEach((id) => { if (!R.top5.includes(id)) miss[id] = (miss[id] || 0) + 1; }));
    Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 1).forEach(([id, n]) => facts.push({ icon: 'x-circle', text: label(id) + ', dans ' + n + ' Top 5, n’est pas finaliste.' }));
    const perfect = players.filter((p) => hitsIn(p.live.top5, R.top5) === 5);
    if (perfect.length) facts.push({ icon: 'target', text: perfect.map((p) => p.name).join(', ') + ' : 5 finalistes sur 5.' });
  }
  if (r === 3) {
    const mf = R.podium[0];
    const prono = players.filter((p) => p.prono.top3[0] === mf).map((p) => p.name);
    const live = players.filter((p) => p.live.podium[0] === mf).map((p) => p.name);
    facts.push({ icon: 'crown-simple', text: label(mf) + ' sacrée. ' + (prono.length ? 'Vue gagnante dès l’avant-show par ' + prono.join(', ') : 'Personne ne l’avait en Miss France avant le show') + (live.length ? ' ; au podium du live par ' + live.join(', ') + '.' : '.') });
  }
  return { r, title: ROUNDS[r], atStake: AT_STAKE[r], pts, best, avg, facts };
}

// Les Miss vues par le groupe d'après les pronos d'avant-show.
export function favorites(players, candidates) {
  return candidates.map((m) => ({ id: m.id, top12: players.filter((p) => p.prono.top12.includes(m.id)).length, mf: players.filter((p) => p.prono.top3[0] === m.id).length, top3: players.filter((p) => p.prono.top3.includes(m.id)).length }))
    .filter((x) => x.top12 > 0).sort((a, b) => b.top12 - a.top12 || b.mf - a.mf || b.top3 - a.top3 || a.id.localeCompare(b.id));
}

export function status(id, s, R) {
  if (s >= 3 && R.podium.includes(id)) return { tone: 'gold', label: ['Miss France 2027', '1re dauphine', '2e dauphine', '3e dauphine', '4e dauphine'][R.podium.indexOf(id)] };
  if (s >= 2 && R.top5.includes(id)) return { tone: 'gold', label: 'Top 5' };
  if (s >= 1 && R.top12.includes(id)) return { tone: s >= 2 ? 'muted' : 'gold', label: 'Top 12' };
  if (s >= 1) return { tone: 'out', label: 'Éliminée' };
  return null;
}

const fr1 = (n) => n.toFixed(1).replace('.', ',');

// Trophées de fin de soirée, calculés (aucun n'est attribué à la main). Avant le verdict : tenant provisoire quand c'est déjà calculable.
export function trophies(players, s, R, label) {
  const T = [];
  if (!players.length) return T;
  const fin = standings(players, Math.max(s, 0), R);
  const at12 = s >= 1 ? standings(players, 1, R) : null;
  const ids = (list) => list.map((x) => x.id);
  T.push({ id: 'oeil', icon: 'eye', title: 'Meilleur œil', rule: '1er du classement final', final: s >= 3, ready: s >= 1, winners: s >= 1 ? fin.filter((x) => x.rank === 1) : [], value: s >= 1 ? fin[0].total + ' pts' : null });
  const mf = R.podium[0];
  const flair = players.filter((p) => mf && p.prono.top3[0] === mf);
  T.push({ id: 'flair', icon: 'magic-wand', title: 'Flair', rule: 'A trouvé Miss France dès l’avant-show', final: s >= 3, ready: s >= 3, winners: s >= 3 ? flair : [], value: s >= 3 ? label(mf) : null, empty: 'Personne cette année' });
  let rem = null;
  if (s >= 3) {
    const gains = fin.map((x) => { const a = at12.find((y) => y.id === x.id); return { id: x.id, name: x.name, g: a.rank - x.rank, from: a.rank, to: x.rank }; }).sort((a, b) => b.g - a.g);
    if (gains[0].g >= 2) rem = gains.filter((x) => x.g === gains[0].g);
  }
  T.push({ id: 'remontada', icon: 'trend-up', title: 'Remontada', rule: 'Plus belle remontée depuis le Top 12 (2 places ou plus)', final: s >= 3, ready: s >= 3, winners: rem || [], value: rem ? rem[0].from + 'e → ' + (rem[0].to === 1 ? '1er' : rem[0].to + 'e') : null, empty: 'Pas de remontada ce soir' });
  const soloBy = {};
  if (s >= 1 && players.length > 1) R.top12.forEach((id) => { const w = players.filter((p) => p.prono.top12.includes(id)); if (w.length === 1) (soloBy[w[0].id] = soloBy[w[0].id] || []).push(id); });
  const soloTop = Object.entries(soloBy).sort((a, b) => b[1].length - a[1].length);
  const byId = (id) => players.find((p) => p.id === id);
  T.push({ id: 'poker', icon: 'poker-chip', title: 'Coup de poker', rule: 'Seul·e à avoir misé sur une Miss du Top 12', final: s >= 1, ready: s >= 1, winners: soloTop.length ? soloTop.filter((e) => e[1].length === soloTop[0][1].length).map((e) => byId(e[0])) : [], value: soloTop.length ? soloTop[0][1].map(label).join(', ') : null, empty: 'Personne n’a joué seul·e' });
  const jury = players.filter((p) => p.juryAvg != null).sort((a, b) => a.juryAvg - b.juryAvg);
  T.push({ id: 'severe', icon: 'gavel', title: 'Jury le plus exigeant', rule: 'La moyenne de notes la plus basse', final: s >= 3, ready: s >= 0 && jury.length > 0, winners: s >= 0 && jury.length ? [jury[0]] : [], value: s >= 0 && jury.length ? fr1(jury[0].juryAvg) + ' de moyenne' : null });
  T.push({ id: 'coeur', icon: 'heart', title: 'Cœur d’artichaut', rule: 'La moyenne de notes la plus haute', final: s >= 3, ready: s >= 0 && jury.length > 0, winners: s >= 0 && jury.length ? [jury[jury.length - 1]] : [], value: s >= 0 && jury.length ? fr1(jury[jury.length - 1].juryAvg) + ' de moyenne' : null });
  const changes = players.map((p) => ({ id: p.id, name: p.name, n: p.live.top12.filter((id) => !p.prono.top12.includes(id)).length })).sort((a, b) => a.n - b.n);
  T.push({ id: 'fidele', icon: 'anchor-simple', title: 'Fidèle à ses choix', rule: 'Le moins de changements entre prono et revote du Top 12', final: s >= 1, ready: s >= 1, winners: s >= 1 ? changes.filter((x) => x.n === changes[0].n) : [], value: s >= 1 ? (changes[0].n === 0 ? 'aucun changement' : changes[0].n + ' changement' + (changes[0].n > 1 ? 's' : '')) : null });
  return T.map((t) => ({ ...t, winnerIds: ids(t.winners), winners: t.winners.map((w) => w.name) }));
}

// ---------- Duel : classement Elo des Miss, pour aider à choisir (ne rapporte aucun point) ----------
export function eloUpdate(r, w, l, k = 32) {
  const rw = r[w] ?? 1500, rl = r[l] ?? 1500;
  const ew = 1 / (1 + Math.pow(10, (rl - rw) / 400));
  return { ...r, [w]: rw + k * (1 - ew), [l]: rl - k * (1 - ew) };
}

export function nextPair(ids, counts, random = Math.random) {
  const sorted = ids.slice().sort((a, b) => (counts[a] || 0) - (counts[b] || 0) + (random() - 0.5));
  return [sorted[0], sorted[1]];
}

// ---------- Étape effective ----------
/** L'étape publiée par la régie, ou au moins « défilés » une fois l'heure de fermeture passée. */
export function effectiveStage(show, now = Date.now()) {
  if (!show) return -1;
  const locked = show.locks_at && now >= new Date(show.locks_at).getTime();
  return Math.max(show.stage ?? -1, locked ? 0 : -1);
}

/** Votes fermés par la régie : l'annonce a commencé, le revote en cours (Top 12, Top 5 ou podium) n'accepte plus rien.
 *  Ne compte que pendant le live (étapes 0 à 2) ; la base le remet à zéro à chaque changement d'étape. */
export function votesClosed(show, now = Date.now()) {
  const s = effectiveStage(show, now);
  return !!show?.votes_closed && s >= 0 && s < 3;
}

/** Les joueurs d'un classement : toute la liste, ou seulement les membres d'une ligue (moi compris, toujours). */
export function scopePlayers(players, league) {
  if (!league) return players;
  const ids = new Set(league.members.map((m) => m.id));
  return players.filter((p) => p.me || ids.has(p.id));
}

// ---------- Tops & flops des Miss : ce que le groupe avait vu (pronos, revotes, notes) face au résultat officiel ----------
/** Jusqu'où une Miss est allée à l'étape `s` : 7 Miss France … 3 4e dauphine, 2 Top 5, 1 Top 12, 0 éliminée, null avant le Top 12. */
export function reachOf(id, s, R) {
  if (s >= 3 && R.podium.includes(id)) return 7 - R.podium.indexOf(id);
  if (s >= 2 && R.top5.includes(id)) return 2;
  if (s >= 1 && R.top12.includes(id)) return 1;
  return s >= 1 ? 0 : null;
}

/**
 * Le bilan des Miss pour un groupe (ou une ligue) : favorites qui ont réussi, favorites tombées, surprises,
 * et les notes du groupe face au jury. `note(id)` donne la moyenne du groupe (ou null).
 * Rien avant l'annonce du Top 12 (ready: false).
 */
export function missVerdict(players, candidates, s, R, note = () => null) {
  const voters = players.filter((p) => p.prono.top12.length > 0);
  const n = voters.length;
  const rows = candidates.map((m) => ({
    id: m.id,
    reach: reachOf(m.id, s, R),
    top12: voters.filter((p) => p.prono.top12.includes(m.id)).length,
    mf: voters.filter((p) => p.prono.top3[0] === m.id).length,
    live5: players.filter((p) => p.live.top5.includes(m.id)).length,
    liveMf: players.filter((p) => p.live.podium[0] === m.id).length,
    note: note(m.id),
  }));
  if (s < 1 || !n) return { ready: false, n };
  const sorted = (list, f) => list.slice().sort((a, b) => f(a, b) || a.id.localeCompare(b.id));
  const share = (x) => x.top12 / n;
  const bar = s >= 2 ? 2 : 1; // « aller loin » : Top 5 dès qu'il est connu, sinon Top 12
  const winner = s >= 3 && R.podium[0] ? rows.find((x) => x.id === R.podium[0]) : null; // à part, en tête de page
  const tops = sorted(rows.filter((x) => x !== winner && x.reach >= bar && share(x) >= 0.4), (a, b) => b.reach - a.reach || b.top12 - a.top12).slice(0, 3);
  const flops = sorted(rows.filter((x) => x.reach === 0 && share(x) >= 1 / 3), (a, b) => b.top12 - a.top12 || b.mf - a.mf).slice(0, 4);
  const stopped = s >= 2 ? sorted(rows.filter((x) => x.reach === 1 && x.live5 >= 2), (a, b) => b.live5 - a.live5).slice(0, 2) : [];
  const surprises = sorted(rows.filter((x) => x.reach >= 1 && share(x) <= 0.3), (a, b) => b.reach - a.reach || a.top12 - b.top12).slice(0, 3);
  const rated = rows.filter((x) => x.note != null);
  const coeur = rated.length >= 6 ? sorted(rated, (a, b) => b.note - a.note).slice(0, 3) : [];
  const sous = rated.length >= 6 ? sorted(rated.filter((x) => x.reach >= 1), (a, b) => a.note - b.note).slice(0, 3) : [];
  const avg12 = voters.reduce((a, p) => a + hitsIn(p.prono.top12, R.top12), 0) / n;
  const mfFound = winner ? voters.filter((p) => p.prono.top3[0] === winner.id).length : null;
  const perfect5 = s >= 2 ? players.filter((p) => hitsIn(p.live.top5, R.top5) === 5).length : null;
  const best12 = Math.max(...voters.map((p) => hitsIn(p.prono.top12, R.top12)));
  return { ready: true, n, winner, tops, flops, stopped, surprises, coeur, sous, avg12, best12, mfFound, perfect5 };
}
