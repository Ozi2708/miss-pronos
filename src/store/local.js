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

// Une ligue de démo dont on n'est pas membre, pour essayer le lien /rejoindre/CANAPE.
const DEMO_LEAGUE = { id: 'demo-ligue-canape', name: 'Les reines du canapé', code: 'CANAPE', created_at: '2026-12-01T20:00:00Z',
  members: [{ id: 'demo-camille', role: 'owner', joinedAt: '2026-12-01T20:00:00Z' }, { id: 'demo-lea', role: 'member', joinedAt: '2026-12-02T09:00:00Z' }, { id: 'demo-ines', role: 'member', joinedAt: '2026-12-03T18:30:00Z' }] };
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * 32)]).join('');
const cleanCode = (c) => String(c || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim();

const fresh = () => ({
  session: null, player: null, leagues: [JSON.parse(JSON.stringify(DEMO_LEAGUE))],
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
  async setPassword(password) { if (!db.session) fail('AUTH_REQUIRED'); if (String(password).length < 8) throw new Error('weak password'); db.hasPassword = true; persist(); return wait(); },

  async loadProfile() { return wait({ pseudo: null, avatar_url: null, role: 'admin' }); },
  async loadPlayer() { return wait(db.player); },
  async join(pseudo) { db.player = { user_id: ME, pseudo, joined_at: new Date().toISOString() }; persist(); return db.player; },
  async rename(pseudo) { db.player.pseudo = pseudo; persist(); },
  async leave() { db.player = null; db.mine = fresh().mine; db.leagues = (db.leagues || []).map((l) => leaveIn(l, ME)).filter(Boolean); persist(); },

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
  // ---------- Ligues (mêmes règles que la base) ----------
  async loadLeagues() {
    return wait((db.leagues || []).filter((l) => l.members.some((m) => m.id === ME)).map((l) => {
      const me = l.members.find((m) => m.id === ME);
      return { id: l.id, name: l.name, code: l.code, createdAt: l.created_at, role: me.role, joinedAt: me.joinedAt, members: l.members };
    }).sort((a, b) => a.joinedAt.localeCompare(b.joinedAt)));
  },
  async previewLeague(code) {
    const l = (db.leagues || []).find((x) => x.code === cleanCode(code));
    if (!l) fail('INVALID_CODE');
    const owner = l.members.find((m) => m.role === 'owner');
    return wait({ id: l.id, name: l.name, code: l.code, members: l.members.length, owner: owner?.id === ME ? (db.player?.pseudo || 'Toi') : FRIENDS.find((f) => f.id === owner?.id)?.name || 'Joueur', member: l.members.some((m) => m.id === ME) });
  },
  async createLeague(name) {
    if (!db.player) fail('NOT_PLAYER');
    const n = cleanName(name);
    if (n.length < 2 || n.length > 40) fail('LEAGUE_NAME');
    db.leagues = db.leagues || [];
    if (db.leagues.filter((l) => l.members.some((m) => m.id === ME && m.role === 'owner')).length >= 10) fail('LEAGUE_LIMIT');
    const now = new Date().toISOString();
    const l = { id: 'demo-ligue-' + Date.now(), name: n, code: newCode(), created_at: now, members: [{ id: ME, role: 'owner', joinedAt: now }] };
    db.leagues.push(l); persist();
    return wait({ id: l.id, name: l.name, code: l.code });
  },
  async joinLeague(code) {
    if (!db.player) fail('NOT_PLAYER');
    const l = (db.leagues || []).find((x) => x.code === cleanCode(code));
    if (!l) fail('INVALID_CODE');
    if (l.members.some((m) => m.id === ME)) return wait({ id: l.id, name: l.name, already: true });
    l.members.push({ id: ME, role: 'member', joinedAt: new Date().toISOString() }); persist();
    return wait({ id: l.id, name: l.name, already: false });
  },
  async leaveLeague(id) {
    const l = league(id);
    if (!l.members.some((m) => m.id === ME)) fail('NOT_MEMBER');
    db.leagues = db.leagues.map((x) => (x.id === id ? leaveIn(x, ME) : x)).filter(Boolean); persist(); return wait();
  },
  async renameLeague(id, name) {
    const l = league(id); must(l, ['owner', 'admin']);
    const n = cleanName(name);
    if (n.length < 2 || n.length > 40) fail('LEAGUE_NAME');
    l.name = n; persist(); return wait();
  },
  async newLeagueCode(id) { const l = league(id); must(l, ['owner', 'admin']); l.code = newCode(); persist(); return wait(l.code); },
  async setLeagueRole(id, user, role) {
    const l = league(id); must(l, ['owner']);
    const t = l.members.find((m) => m.id === user);
    if (user === ME || !['owner', 'admin', 'member'].includes(role)) fail('FORBIDDEN');
    if (!t) fail('NOT_MEMBER');
    if (role === 'owner') l.members.find((m) => m.id === ME).role = 'admin';
    t.role = role; persist(); return wait();
  },
  async removeLeagueMember(id, user) {
    const l = league(id);
    const mine = l.members.find((m) => m.id === ME)?.role, theirs = l.members.find((m) => m.id === user)?.role;
    if (!theirs) fail('NOT_MEMBER');
    if (user === ME || !(mine === 'owner' || (mine === 'admin' && theirs === 'member'))) fail('FORBIDDEN');
    l.members = l.members.filter((m) => m.id !== user); persist(); return wait();
  },
  async deleteLeague(id) { const l = league(id); must(l, ['owner']); db.leagues = db.leagues.filter((x) => x.id !== id); persist(); return wait(); },

  /** Tests : repartir d'une démo vierge. */
  reset() { db = fresh(); persist(); },
};

function league(id) { const l = (db.leagues || []).find((x) => x.id === id); if (!l) fail('NOT_MEMBER'); return l; }
function must(l, roles) { if (!roles.includes(l.members.find((m) => m.id === ME)?.role)) fail('FORBIDDEN'); }
// Comme le déclencheur de la base : le propriétaire parti, la main passe au premier modo, sinon au plus ancien ; plus personne, plus de ligue.
function leaveIn(l, who) {
  const gone = l.members.find((m) => m.id === who);
  const members = l.members.filter((m) => m.id !== who);
  if (!members.length) return null;
  if (gone?.role === 'owner') {
    const next = members.slice().sort((a, b) => (b.role === 'admin') - (a.role === 'admin') || a.joinedAt.localeCompare(b.joinedAt))[0];
    next.role = 'owner';
  }
  return { ...l, members };
}

if (typeof window !== 'undefined') window.__missPronosDemo = localBackend;
