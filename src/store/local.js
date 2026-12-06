// Mode démonstration (VITE_LOCAL=1) : aucun compte, un groupe fictif de cinq amis et une régie que l'on pilote soi-même,
// le tout gardé sur l'appareil. Sert aux tests en émulation mobile et à essayer l'app sans toucher à la vraie base.
// Mêmes règles que la base : pronos fermés après le lancement, revotes fermés à chaque annonce, choix des autres masqués.
import candidates from '../candidates.json';

const KEY = 'mp-demo';
const ME = 'demo-moi';
const LOCKS = '2026-12-12T21:10:00+01:00';
const FRIENDS = [
  { id: 'demo-camille', name: 'Camille', juryAvg: 3.6,
    prono: { top12: ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'corse', 'iledefrance', 'bretagne', 'picardie', 'cotedazur'], top3: ['tahiti', 'provence', 'guadeloupe'] },
    live: { top12: ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'corse', 'iledefrance', 'bretagne', 'picardie', 'cotedazur'], top5: ['tahiti', 'guadeloupe', 'provence', 'normandie', 'corse'], podium: ['tahiti', 'guadeloupe', 'provence', 'normandie', 'martinique'] } },
  { id: 'demo-lea', name: 'Léa', juryAvg: 4.6,
    prono: { top12: ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'iledefrance', 'bretagne', 'rhonealpes', 'lorraine', 'paysdelaloire'], top3: ['tahiti', 'normandie', 'provence'] },
    live: { top12: ['tahiti', 'normandie', 'guadeloupe', 'martinique', 'provence', 'alsace', 'reunion', 'iledefrance', 'bretagne', 'corse', 'lorraine', 'paysdelaloire'], top5: ['tahiti', 'guadeloupe', 'normandie', 'provence', 'martinique'], podium: ['tahiti', 'normandie', 'guadeloupe', 'provence', 'martinique'] } },
  { id: 'demo-ines', name: 'Inès', juryAvg: 3.8,
    prono: { top12: ['guadeloupe', 'tahiti', 'martinique', 'provence', 'normandie', 'reunion', 'corse', 'bretagne', 'aquitaine', 'mayotte', 'limousin', 'languedoc'], top3: ['provence', 'tahiti', 'guadeloupe'] },
    live: { top12: ['guadeloupe', 'tahiti', 'martinique', 'provence', 'normandie', 'reunion', 'corse', 'bretagne', 'alsace', 'iledefrance', 'mayotte', 'languedoc'], top5: ['guadeloupe', 'tahiti', 'provence', 'martinique', 'normandie'], podium: ['guadeloupe', 'tahiti', 'provence', 'martinique', 'normandie'] } },
  { id: 'demo-thomas', name: 'Thomas', juryAvg: 2.9,
    prono: { top12: ['martinique', 'tahiti', 'normandie', 'provence', 'alsace', 'corse', 'guadeloupe', 'franchecomte', 'rhonealpes', 'bourgogne', 'auvergne'], top3: ['martinique', 'tahiti', 'normandie'] },
    live: { top12: ['martinique', 'tahiti', 'normandie', 'provence', 'alsace', 'corse', 'guadeloupe', 'franchecomte', 'rhonealpes', 'bourgogne', 'auvergne', 'reunion'], top5: ['martinique', 'tahiti', 'normandie', 'provence', 'guadeloupe'], podium: ['martinique', 'tahiti', 'provence', 'guadeloupe', 'normandie'] } },
  { id: 'demo-jo', name: 'Mamie Jo', juryAvg: 4.2,
    prono: { top12: ['guadeloupe', 'corse', 'tahiti', 'bretagne', 'alsace', 'midipyrenees', 'limousin', 'auvergne', 'poitoucharentes', 'saintmartin', 'roussillon', 'picardie'], top3: ['guadeloupe', 'corse', 'tahiti'] },
    live: { top12: ['guadeloupe', 'corse', 'tahiti', 'bretagne', 'alsace', 'normandie', 'limousin', 'auvergne', 'poitoucharentes', 'saintmartin', 'roussillon', 'picardie'], top5: ['guadeloupe', 'tahiti', 'corse', 'bretagne', 'alsace'], podium: ['guadeloupe', 'martinique', 'tahiti', 'provence', 'normandie'] } },
];

const fresh = () => ({
  session: null, player: null,
  show: { stage: -1, locks_at: LOCKS, top12: [], top5: [], podium: [], on_stage: [], votes_closed: false, group_name: 'Les Couronnes', updated_at: new Date().toISOString() },
  mine: { prono: null, live: null, notes: {}, duels: null },
});
let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { db = fresh(); }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* rien */ } };
const authListeners = new Set();
const showListeners = new Set();
const wait = (v) => new Promise((r) => setTimeout(() => r(v), 60));
const fail = (code) => { throw new Error(code); };

const stage = () => Math.max(db.show.stage, Date.now() >= new Date(db.show.locks_at).getTime() ? 0 : -1);
const filled = (a) => (a || []).filter(Boolean).length;
const avg = (scores) => { const v = Object.values(scores || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
function groupNote(id) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997; return 3 + (h % 19) / 10; }

export const localBackend = {
  kind: 'local',
  async getSession() { return db.session; },
  onAuth(cb) { authListeners.add(cb); return () => authListeners.delete(cb); },
  async signInLink() { return wait(); },
  async signInPassword(email) { db.session = { user: { id: ME, email } }; persist(); authListeners.forEach((l) => l(db.session)); },
  async signUp(email) { await localBackend.signInPassword(email); return { needsConfirmation: false }; },
  async signOut() { db.session = null; persist(); authListeners.forEach((l) => l(null)); },

  async loadProfile() { return wait({ pseudo: null, avatar_url: null, role: 'admin' }); },
  async loadPlayer() { return wait(db.player); },
  async join(pseudo) { db.player = { user_id: ME, pseudo, joined_at: new Date().toISOString() }; persist(); return db.player; },
  async rename(pseudo) { db.player.pseudo = pseudo; persist(); },
  async leave() { db.player = null; db.mine = fresh().mine; persist(); },

  async loadCandidates() { return wait(candidates.map((c) => ({ ...c, photo: '/photos/' + c.id + '.jpg' }))); },
  async loadShow() { return wait({ ...db.show }); },
  subscribeShow(cb) { showListeners.add(cb); return () => showListeners.delete(cb); },
  async loadBoard() {
    const s = stage();
    const me = db.mine, mp = me.prono || { top12: [], top3: [null, null, null] }, ml = me.live || {};
    const meRow = { id: ME, me: true, name: db.player?.pseudo || 'Toi', avatar: null, joinedAt: db.player?.joined_at,
      now: { top12: mp.top12.length, top3: filled(mp.top3), live12: (ml.top12 || mp.top12).length, live5: (ml.top5 || []).length, podium: filled(ml.podium) },
      prono: mp, live: { top12: ml.top12 || mp.top12, top5: ml.top5 || [], podium: ml.podium || [null, null, null, null, null] },
      juryAvg: (() => { const v = Object.values(me.notes).flatMap((x) => Object.values(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; })(),
      rated: Object.keys(me.notes).length };
    const friends = FRIENDS.map((f) => ({ id: f.id, me: false, name: f.name, avatar: null,
      now: { top12: f.prono.top12.length, top3: filled(f.prono.top3), live12: f.live.top12.length, live5: f.live.top5.length, podium: filled(f.live.podium) },
      prono: s >= 0 ? f.prono : null,
      live: { top12: s >= 1 ? f.live.top12 : null, top5: s >= 2 ? f.live.top5 : null, podium: s >= 3 ? f.live.podium : null },
      juryAvg: f.juryAvg, rated: 12 }));
    const notes = Object.fromEntries(candidates.map((c) => {
      const mine = avg(me.notes[c.id]);
      const g = groupNote(c.id);
      return [c.id, { avg: mine == null ? g : (g * 5 + mine) / 6, n: mine == null ? 5 : 6 }];
    }));
    return wait({ stage: s, now: new Date().toISOString(), players: [meRow, ...friends], notes });
  },
  async loadMine() { return wait(JSON.parse(JSON.stringify(db.mine))); },
  async saveProno(prono) {
    if (stage() >= 0) fail('PRONOS_CLOSED');
    if (prono.top3.some((id) => id && !prono.top12.includes(id))) fail('TOP3_NOT_IN_TOP12');
    db.mine.prono = { top12: prono.top12, top3: prono.top3 }; persist(); return wait();
  },
  async saveLive(patch) {
    const s = stage();
    if (db.show.votes_closed) fail('VOTE_CLOSED');
    if ('top12' in patch && s > 0) fail('VOTE_CLOSED');
    if ('top5' in patch && s !== 1) fail('VOTE_CLOSED');
    if ('podium' in patch && s !== 2) fail('VOTE_CLOSED');
    db.mine.live = { top12: null, top5: [], podium: [null, null, null, null, null], ...db.mine.live, ...patch }; persist(); return wait();
  },
  async saveNote(id, scores) { if (Object.keys(scores).length) db.mine.notes[id] = scores; else delete db.mine.notes[id]; persist(); return wait(); },
  async saveDuels(d) { db.mine.duels = d; persist(); return wait(); },
  async updateShow(patch) {
    const next = { votes_closed: false, ...db.show, ...patch, updated_at: new Date().toISOString() };
    if (next.stage >= 1 && next.top12.length !== 12) fail('RESULT_MISSING');
    if (next.stage >= 2 && next.top5.length !== 5) fail('RESULT_MISSING');
    if (next.stage >= 3 && next.podium.length !== 5) fail('RESULT_MISSING');
    // Comme la base : une nouvelle étape, l'avant-show ou la fin de soirée rouvrent les votes.
    if (next.stage !== db.show.stage || next.stage >= 3 || (next.stage < 0 && Date.now() < new Date(next.locks_at).getTime())) next.votes_closed = false;
    db.show = next; persist();
    showListeners.forEach((l) => l({ ...db.show }));
    return wait({ ...db.show });
  },
  /** Tests : repartir d'une démo vierge. */
  reset() { db = fresh(); persist(); },
};

if (typeof window !== 'undefined') window.__missPronosDemo = localBackend;
