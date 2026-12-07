// Accès aux données : Supabase (projet « starac », tables mf_) ou, avec VITE_LOCAL=1, un groupe de démonstration
// gardé sur l'appareil (tests, démo). Les deux ont la même interface.
import { supabase } from '../lib/supabase.js';

const photoOf = (id) => '/photos/' + id + '.jpg';
export const withPhoto = (c) => ({ ...c, photo: photoOf(c.id) });

const must = ({ data, error }) => { if (error) throw error; return data; };

const cloud = {
  kind: 'cloud',
  async getSession() { return (await supabase.auth.getSession()).data.session; },
  onAuth(cb) { const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s)); return () => data.subscription.unsubscribe(); },
  async signInLink(email, redirectTo) { must(await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } })); },
  async signInPassword(email, password) { must(await supabase.auth.signInWithPassword({ email, password })); },
  async signUp(email, password, redirectTo) {
    const data = must(await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } }));
    // Adresse déjà inscrite : Supabase répond sans erreur mais sans identité.
    if (data.user && !data.user.identities?.length) throw new Error('already registered');
    return { needsConfirmation: !data.session };
  },
  /** Choisir ou changer son mot de passe (utile sur iPhone : l'app installée ne partage pas la connexion de Safari). */
  async setPassword(password) { must(await supabase.auth.updateUser({ password })); },
  async signOut() { await supabase.auth.signOut(); },

  async loadProfile(uid) { return must(await supabase.from('profiles').select('pseudo, avatar_url, role').eq('id', uid).maybeSingle()); },
  async loadPlayer(uid) { return must(await supabase.from('mf_players').select('user_id, pseudo, joined_at').eq('user_id', uid).maybeSingle()); },
  async join(pseudo) { return must(await supabase.from('mf_players').insert({ pseudo: pseudo || null }).select().single()); },
  async rename(pseudo) { must(await supabase.from('mf_players').update({ pseudo }).eq('user_id', (await cloud.getSession()).user.id)); },
  async leave(uid) { must(await supabase.from('mf_players').delete().eq('user_id', uid)); },

  async loadCandidates() { return must(await supabase.from('mf_candidates').select('id, number, region, name, age, ville').order('number')).map(withPhoto); },
  async loadShow() { return must(await supabase.from('mf_show').select('stage, locks_at, top12, top5, podium, on_stage, votes_closed, group_name, updated_at').single()); },
  subscribeShow(cb) {
    const ch = supabase.channel('mf-show')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mf_show' }, (payload) => cb(payload.new))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  },
  async loadBoard() { return must(await supabase.rpc('mf_board')); },
  async loadMine(uid) {
    const [p, l, n, d] = await Promise.all([
      supabase.from('mf_pronos').select('top12, top3').eq('user_id', uid).maybeSingle(),
      supabase.from('mf_live').select('top12, top5, podium').eq('user_id', uid).maybeSingle(),
      supabase.from('mf_notes').select('candidate_id, scores').eq('user_id', uid),
      supabase.from('mf_duels').select('n, ratings, counts, wins').eq('user_id', uid).maybeSingle(),
    ]);
    [p, l, n, d].forEach(must);
    return { prono: p.data, live: l.data, notes: Object.fromEntries((n.data || []).map((x) => [x.candidate_id, x.scores])), duels: d.data };
  },
  async saveProno(prono) { must(await supabase.from('mf_pronos').upsert({ top12: prono.top12, top3: prono.top3 }, { onConflict: 'user_id' })); },
  async saveLive(patch) { must(await supabase.from('mf_live').upsert(patch, { onConflict: 'user_id' })); },
  async saveNote(id, scores) {
    if (!Object.keys(scores).length) must(await supabase.from('mf_notes').delete().eq('candidate_id', id).eq('user_id', (await cloud.getSession()).user.id));
    else must(await supabase.from('mf_notes').upsert({ candidate_id: id, scores }, { onConflict: 'user_id,candidate_id' }));
  },
  async saveDuels(d) { must(await supabase.from('mf_duels').upsert({ n: d.n, ratings: d.ratings, counts: d.counts, wins: d.wins || {} }, { onConflict: 'user_id' })); },
  // Ligues : tout passe par des fonctions de la base, qui vérifient les droits (propriétaire, modo, membre).
  async loadLeagues() { return must(await supabase.rpc('mf_my_leagues')); },
  async previewLeague(code) { return must(await supabase.rpc('mf_league_preview', { p_code: code })); },
  async createLeague(name) { return must(await supabase.rpc('mf_create_league', { p_name: name })); },
  async joinLeague(code) { return must(await supabase.rpc('mf_join_league', { p_code: code })); },
  async leaveLeague(id) { must(await supabase.rpc('mf_leave_league', { p_league: id })); },
  async renameLeague(id, name) { must(await supabase.rpc('mf_rename_league', { p_league: id, p_name: name })); },
  async newLeagueCode(id) { return must(await supabase.rpc('mf_new_league_code', { p_league: id })); },
  async setLeagueRole(id, user, role) { must(await supabase.rpc('mf_set_league_role', { p_league: id, p_user: user, p_role: role })); },
  async removeLeagueMember(id, user) { must(await supabase.rpc('mf_remove_league_member', { p_league: id, p_user: user })); },
  async deleteLeague(id) { must(await supabase.rpc('mf_delete_league', { p_league: id })); },
  async updateShow(patch) { return must(await supabase.from('mf_show').update(patch).eq('id', true).select('stage, locks_at, top12, top5, podium, on_stage, votes_closed, group_name, updated_at').single()); },
};

// Le mode démo n'entre dans le paquet que si VITE_LOCAL=1 : aucune donnée fictive dans l'app publiée.
export const backend = import.meta.env.VITE_LOCAL === '1' ? (await import('./local.js')).localBackend : cloud;
