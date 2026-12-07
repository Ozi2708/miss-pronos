// L'état de l'app : session, joueur, candidates, soirée (régie), tableau du groupe, mes ligues et mes choix.
// Une ligue ne change que le classement : « players » ne garde que ses membres (tout le groupe si aucune ligue n'est choisie).
// Chaque choix s'affiche tout de suite et part en arrière-plan (le dernier gagne) ; en cas d'échec, on le dit et
// on revient à ce que la base a vraiment gardé. Sans réseau, on réessaie au retour du réseau.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { backend, withPhoto } from './backend.js';
import bundled from '../candidates.json';
import { explain } from '../lib/errors.js';
import { useFeedback } from '../components/feedback.jsx';
import { effectiveStage, normPlayer, resultsOf, votesClosed, scopePlayers } from '../game.js';
import { missLabel } from '../ds/index.js';
import { pendingInvite, clearInvite } from '../lib/invite.js';

const Ctx = createContext(null);
export const useGame = () => useContext(Ctx);

const EMPTY_PRONO = { top12: [], top3: [null, null, null] };
const EMPTY_LIVE = { top12: null, top5: [], podium: [null, null, null, null, null] };
const EMPTY_DUELS = { n: 0, ratings: {}, counts: {}, wins: {} };
const isNetwork = (e) => /fetch|network|load failed/i.test(String(e?.message || e)) || navigator.onLine === false;
const avgOf = (scores) => { const v = Object.values(scores || {}).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

function normalizeMine(m) {
  const fix = (a, n) => Array.from({ length: n }, (_, i) => (a && a[i]) || null);
  return {
    prono: m?.prono ? { top12: m.prono.top12 || [], top3: fix(m.prono.top3, 3) } : EMPTY_PRONO,
    live: m?.live ? { top12: m.live.top12 ?? null, top5: m.live.top5 || [], podium: fix(m.live.podium, 5) } : EMPTY_LIVE,
    notes: m?.notes || {},
    duels: m?.duels ? { ...EMPTY_DUELS, ...m.duels, wins: m.duels.wins || {} } : EMPTY_DUELS,
  };
}

export function GameProvider({ children }) {
  const { toast } = useFeedback();
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [player, setPlayer] = useState(undefined);
  const [candidates, setCandidates] = useState(() => bundled.map(withPhoto));
  const [show, setShow] = useState(null);
  const showRef = useRef(null);
  showRef.current = show;
  const [board, setBoard] = useState(null);
  const [mine, setMine] = useState(null);
  const [saving, setSaving] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [clock, setClock] = useState(Date.now());
  const [leagues, setLeagues] = useState(null);
  const [scopeId, setScopeId] = useState(null);
  const [invite, setInvite] = useState(() => pendingInvite());
  const uid = session?.user?.id;
  const scopeKey = 'mp-ligue:' + uid;
  useEffect(() => { if (uid) { try { setScopeId(localStorage.getItem('mp-ligue:' + uid)); } catch { /* rien */ } } }, [uid]);
  const mineRef = useRef(null);
  mineRef.current = mine;
  const commit = useCallback((next) => { mineRef.current = next; setMine(next); }, []);

  // ---------- Session ----------
  useEffect(() => {
    let alive = true;
    backend.getSession().then((s) => alive && setSession(s || null)).catch(() => alive && setSession(null));
    const off = backend.onAuth((s) => setSession(s || null));
    return () => { alive = false; off(); };
  }, []);

  // ---------- Chargement ----------
  // Le tableau du groupe est la plus grosse réponse de l'app (≈ 0,3 Ko par joueur) : on le recharge quand il change
  // vraiment (annonce, retour au premier plan), sinon au plus toutes les 45 s. De quoi tenir sous le quota d'échanges de Supabase.
  const boardAt = useRef(0);
  const refreshBoard = useCallback(async () => {
    boardAt.current = Date.now();
    try { setBoard(await backend.loadBoard()); } catch { /* le tableau se recharge au prochain passage */ }
  }, []);
  const refreshLeagues = useCallback(async () => {
    try { setLeagues(await backend.loadLeagues()); } catch { /* la liste se recharge au prochain passage */ }
  }, []);
  const reloadMine = useCallback(async () => {
    if (!uid) return;
    try { setMine(normalizeMine(await backend.loadMine(uid))); } catch { /* garde l'état affiché */ }
  }, [uid]);

  const load = useCallback(async () => {
    if (!uid) return;
    setLoadError(null);
    try {
      const [pr, pl, cs, sh] = await Promise.all([backend.loadProfile(uid), backend.loadPlayer(uid), backend.loadCandidates(), backend.loadShow()]);
      setProfile(pr); setPlayer(pl); if (cs?.length) setCandidates(cs); setShow(sh);
      if (pl) {
        const [m, b, l] = await Promise.all([backend.loadMine(uid), backend.loadBoard(), backend.loadLeagues().catch(() => [])]);
        setMine(normalizeMine(m)); setBoard(b); setLeagues(l);
      }
    } catch (e) {
      setLoadError(explain(e));
    }
  }, [uid]);

  useEffect(() => {
    if (session === undefined) return;
    if (!uid) { setProfile(null); setPlayer(undefined); setMine(null); setBoard(null); setLeagues(null); return; }
    load();
  }, [uid, session, load]);

  // La régie publie : l'annonce arrive tout de suite, le tableau suit.
  useEffect(() => {
    if (!uid) return;
    // Le tableau ne bouge qu'aux annonces : « Miss sur scène » ou le nom du groupe ne le rechargent pas.
    const off = backend.subscribeShow((row) => {
      const prev = showRef.current;
      setShow((s) => ({ ...s, ...row }));
      if (!prev || ['stage', 'top12', 'top5', 'podium', 'locks_at'].some((k) => JSON.stringify(prev[k]) !== JSON.stringify(row[k]))) setTimeout(refreshBoard, 400);
    });
    return off;
  }, [uid, refreshBoard]);

  // Quand l'app est visible : la soirée (une toute petite réponse) toutes les 20 s, en filet de sécurité si le direct
  // (Realtime, 200 connexions au plus sur l'offre gratuite) n'a pas pu s'ouvrir ; le tableau et les ligues toutes les 45 s ;
  // tout d'un coup quand l'app revient au premier plan.
  useEffect(() => {
    if (!uid || !player) return;
    const pullShow = () => backend.loadShow().then((row) => {
      const prev = showRef.current;
      setShow(row);
      if (prev && ['stage', 'top12', 'top5', 'podium'].some((k) => JSON.stringify(prev[k]) !== JSON.stringify(row[k]))) refreshBoard();
    }).catch(() => {});
    const onVisible = () => { if (document.visibilityState === 'visible') { refreshBoard(); refreshLeagues(); pullShow(); } };
    document.addEventListener('visibilitychange', onVisible);
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      pullShow();
      if (Date.now() - boardAt.current >= 44000) { refreshBoard(); refreshLeagues(); }
    }, 20000);
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(t); };
  }, [uid, player, refreshBoard, refreshLeagues]);

  // L'heure de fermeture des pronos fait basculer l'app sans attendre la régie.
  useEffect(() => {
    if (!show?.locks_at) return;
    const ms = new Date(show.locks_at).getTime() - Date.now();
    const t = setInterval(() => setClock(Date.now()), 30000);
    const once = ms > 0 && ms < 2 ** 31 ? setTimeout(() => { setClock(Date.now()); refreshBoard(); }, ms + 500) : null;
    return () => { clearInterval(t); if (once) clearTimeout(once); };
  }, [show?.locks_at, refreshBoard]);

  // ---------- Enregistrement en arrière-plan ----------
  const timers = useRef({});
  const jobs = useRef({});
  const inflight = useRef({});
  const retry = useRef(new Map());
  const boardSoon = useRef(null);
  const queue = useCallback((key, run, delay = 250) => {
    jobs.current[key] = run;
    retry.current.delete(key);
    setSaving((s) => ({ ...s, [key]: 'saving' }));
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(async () => {
      const job = jobs.current[key];
      await inflight.current[key];
      const p = job()
        .then(() => {
          if (jobs.current[key] !== job) return;
          setSaving((s) => ({ ...s, [key]: 'saved' }));
          // Après un choix, le tableau suit (compteurs du groupe), sans le recharger plus d'une fois toutes les 15 s.
          clearTimeout(boardSoon.current);
          boardSoon.current = setTimeout(refreshBoard, Math.max(1500, 15000 - (Date.now() - boardAt.current)));
        })
        .catch((e) => {
          if (jobs.current[key] !== job) return;
          setSaving((s) => ({ ...s, [key]: 'error' }));
          toast(explain(e), 'error');
          if (isNetwork(e)) retry.current.set(key, job);
          else reloadMine();
        });
      inflight.current[key] = p.catch(() => {});
    }, delay);
  }, [toast, refreshBoard, reloadMine]);

  useEffect(() => {
    const onOnline = () => { const pending = [...retry.current.entries()]; retry.current.clear(); pending.forEach(([k, job]) => queue(k, job, 0)); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [queue]);

  // ---------- Actions ----------
  const actions = useMemo(() => ({
    async signInLink(email) { await backend.signInLink(email, window.location.origin + '/'); },
    async signInPassword(email, password) { await backend.signInPassword(email, password); },
    async signUp(email, password) { return backend.signUp(email, password, window.location.origin + '/'); },
    async signOut() { await backend.signOut(); setSession(null); },
    setPassword: (password) => backend.setPassword(password),
    async join(pseudo) { const pl = await backend.join(pseudo); setPlayer(pl); await load(); },
    async rename(pseudo) { await backend.rename(pseudo); setPlayer((p) => ({ ...p, pseudo })); },
    async leave() { await backend.leave(uid); setPlayer(null); setMine(null); setBoard(null); setLeagues(null); },
    setProno(update) {
      const m = mineRef.current;
      const prono = update(m.prono);
      commit({ ...m, prono });
      queue('prono', () => backend.saveProno(prono));
    },
    setLive(field, update) {
      const m = mineRef.current;
      const current = field === 'top12' ? (m.live.top12 ?? m.prono.top12) : m.live[field];
      const value = typeof update === 'function' ? update(current) : update;
      commit({ ...m, live: { ...m.live, [field]: value } });
      queue('live:' + field, () => backend.saveLive({ [field]: value }));
    },
    setNote(id, scores) {
      const m = mineRef.current;
      const clean = Object.fromEntries(Object.entries(scores || {}).filter(([, v]) => v));
      commit({ ...m, notes: { ...m.notes, [id]: clean } });
      queue('note:' + id, () => backend.saveNote(id, clean), 400);
    },
    setDuels(update) {
      const m = mineRef.current;
      const duels = update(m.duels);
      commit({ ...m, duels });
      queue('duels', () => backend.saveDuels(duels), 800);
    },
    /** Régie : les Miss sur scène, affichées tout de suite et enregistrées en arrière-plan. */
    setOnStage(ids) {
      setShow((sh) => ({ ...sh, on_stage: ids }));
      queue('onstage', () => backend.updateShow({ on_stage: ids }), 300);
    },
    async updateShow(patch) {
      const row = await backend.updateShow(patch);
      setShow(row);
      setTimeout(refreshBoard, 300);
      return row;
    },
    // ---------- Ligues ----------
    /** Le classement affiché partout : une ligue, ou tout le groupe (null). Gardé sur l'appareil. */
    setScope(id) {
      setScopeId(id || null);
      try { if (id) localStorage.setItem(scopeKey, id); else localStorage.removeItem(scopeKey); } catch { /* rien */ }
    },
    previewLeague: (code) => backend.previewLeague(code),
    async createLeague(name) {
      const l = await backend.createLeague(name);
      await refreshLeagues();
      return l;
    },
    async joinLeague(code) {
      const r = await backend.joinLeague(code);
      await Promise.all([refreshLeagues(), refreshBoard()]);
      return r;
    },
    async leaveLeague(id) { await backend.leaveLeague(id); await refreshLeagues(); },
    async renameLeague(id, name) { await backend.renameLeague(id, name); await refreshLeagues(); },
    async newLeagueCode(id) { const c = await backend.newLeagueCode(id); await refreshLeagues(); return c; },
    async setLeagueRole(id, user, role) { await backend.setLeagueRole(id, user, role); await refreshLeagues(); },
    async removeLeagueMember(id, user) { await backend.removeLeagueMember(id, user); await refreshLeagues(); },
    async deleteLeague(id) { await backend.deleteLeague(id); await refreshLeagues(); },
    refreshLeagues,
    dismissInvite() { clearInvite(); setInvite(null); },
    refreshBoard,
    retryLoad: load,
  }), [queue, load, uid, refreshBoard, refreshLeagues, commit, scopeKey]);

  // ---------- Vue dérivée ----------
  const value = useMemo(() => {
    const byId = Object.fromEntries(candidates.map((c) => [c.id, c]));
    const label = (id) => missLabel(byId[id] || { region: id });
    const stage = effectiveStage(show, clock);
    const R = resultsOf(show);
    const myName = profile?.pseudo || player?.pseudo || 'Toi';
    let players = [];
    if (mine) {
      const liveTop12 = mine.live.top12 ?? mine.prono.top12;
      const vals = Object.values(mine.notes).flatMap((s) => Object.values(s));
      const me = {
        id: uid, me: true, name: myName, avatar: profile?.avatar_url || null,
        now: { top12: mine.prono.top12.length, top3: mine.prono.top3.filter(Boolean).length, live12: liveTop12.length, live5: mine.live.top5.length, podium: mine.live.podium.filter(Boolean).length },
        prono: mine.prono, live: { top12: liveTop12, top5: mine.live.top5, podium: mine.live.podium },
        juryAvg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
        rated: Object.values(mine.notes).filter((s) => Object.keys(s).length).length,
      };
      const others = (board?.players || []).filter((p) => !p.me && p.id !== uid);
      players = [me, ...others].map(normPlayer);
    }
    // La ligue choisie (si elle existe encore) ne garde que ses membres ; moi, j'y suis toujours.
    const league = (scopeId && leagues?.find((l) => l.id === scopeId)) || null;
    const allPlayers = players;
    players = scopePlayers(players, league);
    const groupName = show?.group_name || 'Les Couronnes';
    const groupNote = (id) => board?.notes?.[id]?.avg ?? null;
    const groupJurors = (id) => board?.notes?.[id]?.n ?? 0;
    const myAvg = (id) => avgOf(mine?.notes?.[id]);
    return {
      session, uid, profile, player, candidates, byId, label, show, stage, R, board, mine, players, allPlayers, saving, loadError,
      myName, isAdmin: profile?.role === 'admin', groupName,
      leagues: leagues || [], leaguesLoaded: leagues !== null, league, invite,
      // Ce que montrent les titres : « Ligue « X » » ou « Groupe « Miss media » ».
      scopeName: league ? league.name : groupName, scopeLabel: league ? 'Ligue' : 'Groupe',
      groupNote, groupJurors, myAvg, pronoOpen: stage < 0,
      // La régie a fermé les votes : l'annonce a commencé, le revote en cours n'accepte plus rien.
      votesClosed: votesClosed(show, clock),
      onStage: stage >= 0 && stage < 3 ? (show?.on_stage || []) : [],
      status: session === undefined ? 'loading' : !session ? 'out' : loadError && player === undefined ? 'error' : player === undefined || !show ? 'loading' : !player ? 'join' : !mine ? 'loading' : 'in',
      ...actions,
    };
  }, [session, uid, profile, player, candidates, show, clock, board, mine, saving, loadError, leagues, scopeId, invite, actions]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
