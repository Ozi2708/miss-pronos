// Ligues : des classements entre proches. Chacun garde ses pronos ; une ligue choisit seulement avec qui on se compare.
// /ligues : mes classements, créer une ligue, en rejoindre une avec un code.
// /ligues/:id : inviter (lien ou code), voir le classement, membres, gestion (proprio et modos), quitter.
// /rejoindre/CODE (lien partagé) : l'invitation s'ouvre dès que le joueur est prêt (InviteSheet, posé par App).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TopBar, Button, Card, Badge, Icon, IconButton, Avatar, Sheet, TextField } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { useFeedback } from '../components/feedback.jsx';
import { explain } from '../lib/errors.js';
import { back, navigate, goTab } from '../lib/nav.js';
import { share } from '../lib/share.js';
import { inviteUrl, spacedCode, cleanCode } from '../lib/invite.js';
import { Screen, Eyebrow, ordinal } from '../components/shared.jsx';
import { standings, scopePlayers } from '../game.js';

const ROLE = { owner: 'Proprio', admin: 'Modo' };
const root = () => document.getElementById('root');
const closeSheet = (el) => el?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]')?.click();
const membres = (n) => n + ' membre' + (n > 1 ? 's' : '');

/** Classement d'une ligue (mêmes points que partout, entre ses membres seulement). */
function leagueTable(g, l) {
  return standings(scopePlayers(g.allPlayers, l), Math.max(g.stage, 0), g.R);
}

export function useShareLeague() {
  const { toast } = useFeedback();
  return async (l) => {
    const r = await share({ title: 'Miss Pronos · ' + l.name, text: 'Rejoins ma ligue « ' + l.name + ' » sur Miss Pronos pour Miss France 2027 (code ' + spacedCode(l.code) + ') :', url: inviteUrl(l.code) });
    if (r === 'copied') toast('Lien copié : colle-le dans la conversation');
    if (r === 'failed') toast('Copie impossible ici : donne le code ' + spacedCode(l.code), 'error');
  };
}

// Le tuile carrée des listes (même famille que les cartes de l'accueil).
function Tile({ icon, tone = 'or' }) {
  const c = tone === 'or' ? { background: 'rgba(201,165,90,.14)', color: 'var(--or-400)' } : { background: 'rgba(235,179,194,.14)', color: 'var(--poudre-400)' };
  return <div style={{ ...c, width: 48, height: 48, flexShrink: 0, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={26} /></div>;
}

// ---------- Sélecteur du classement (Classement) ----------
/** Une rangée de pastilles : tout le groupe, chacune de mes ligues, puis « Ligues » pour en créer ou en rejoindre. */
export function LeagueChips() {
  const g = useGame();
  const cur = g.league?.id || null;
  const chip = (key, label, on, onClick, icon) => <button key={key} type="button" onClick={onClick} aria-pressed={on} className="mp-press"
    style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 48, maxWidth: 220, padding: '0 16px', borderRadius: 'var(--r-pill)', border: '1px solid ' + (on ? 'var(--or-500)' : 'rgba(247,241,230,.14)'), background: on ? 'rgba(201,165,90,.14)' : 'transparent', color: on ? 'var(--or-300)' : 'var(--text-on-dark-2)', font: '700 13px/1 var(--font-ui)', cursor: 'pointer', transition: 'background var(--dur-base) ease, color var(--dur-base) ease, border-color var(--dur-base) ease, transform var(--dur-press) var(--ease-out)' }}>
    {icon && <Icon name={icon} size={16} />}<span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
  </button>;
  return <div className="scroll" role="group" aria-label="Classement affiché" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 var(--gutter)' }}>
    {chip('all', 'Tout le groupe', !cur, () => g.setScope(null), 'users-four')}
    {g.leagues.map((l) => chip(l.id, l.name, cur === l.id, () => g.setScope(l.id)))}
    {chip('ligues', g.leagues.length ? 'Ligues' : 'Créer une ligue', false, () => navigate('/ligues'), g.leagues.length ? 'users-three' : 'plus')}
    <span style={{ flex: '0 0 4px' }} />
  </div>;
}

// ---------- Mes ligues ----------
export function Ligues() {
  const g = useGame();
  const [sheet, setSheet] = useState(null);
  const all = standings(g.allPlayers, Math.max(g.stage, 0), g.R);
  const meAll = all.find((x) => x.me);
  const rankLine = (table) => { const me = table.find((x) => x.me); return g.stage >= 1 && me ? ' · toi ' + ordinal(me.rank) : ''; };
  const showAll = () => { g.setScope(null); goTab('/classement'); };
  // Le classement affiché : liseré or et mention en tête de ligne (pas de badge qui mangerait le nom).
  const on = { border: '1px solid rgba(201,165,90,.55)' };
  const shown = <span style={{ color: 'var(--or-300)' }}><Icon name="check" size={13} style={{ verticalAlign: '-1px', marginRight: 3 }} />Affiché · </span>;
  return (
    <Screen label="Ligues">
      <TopBar eyebrow="Miss Pronos" title="Ligues" right={<Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/classement')}>Retour</Button>} />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4, paddingBottom: 28 }}>
        <div className="muted">Joue contre tes proches. Tes pronos comptent partout : chaque ligue a seulement son propre classement.</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button icon="plus" onClick={() => setSheet('create')} style={{ flex: 1, height: 48 }}>Créer une ligue</Button>
          <Button variant="secondary" icon="ticket" onClick={() => setSheet('join')} style={{ flex: 1, height: 48 }}>J’ai un code</Button>
        </div>
        <Eyebrow style={{ marginTop: 6 }}>Tes classements</Eyebrow>
        <Card onClick={showAll} style={{ display: 'flex', alignItems: 'center', gap: 14, ...(!g.league ? on : null) }}>
          <Tile icon="users-four" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '500 20px/1.15 var(--font-display)' }}>Tout le groupe</div>
            <div className="faint" style={{ marginTop: 3 }}>{!g.league && shown}« {g.groupName} » · {g.allPlayers.length} joueur{g.allPlayers.length > 1 ? 's' : ''}{g.stage >= 1 && meAll ? ' · toi ' + ordinal(meAll.rank) : ''}</div>
          </div>
          <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
        </Card>
        {g.leagues.map((l) => <Card key={l.id} onClick={() => navigate('/ligues/' + l.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, ...(g.league?.id === l.id ? on : null) }}>
          <Tile icon="users-three" tone="poudre" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '500 20px/1.15 var(--font-display)', overflowWrap: 'anywhere', textWrap: 'balance' }}>{l.name}</div>
            <div className="faint" style={{ marginTop: 3 }}>{g.league?.id === l.id && shown}{membres(l.members.length)}{ROLE[l.role] ? ' · ' + ROLE[l.role] : ''}{rankLine(leagueTable(g, l))}</div>
          </div>
          <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
        </Card>)}
        {g.leaguesLoaded && !g.leagues.length && <Card padding={18} style={{ border: '1px dashed rgba(247,241,230,.18)', background: 'transparent' }}>
          <div style={{ font: '500 20px/1.2 var(--font-display)', marginBottom: 6 }}>Pas encore de ligue</div>
          <div className="muted">Crée la tienne pour la famille, les collègues ou les copines, et envoie-leur le lien. Ou entre le code qu’on t’a donné.</div>
        </Card>}
      </div>
      {sheet && createPortal(<Sheet label={sheet === 'create' ? 'Créer une ligue' : 'Rejoindre une ligue'} onClose={() => setSheet(null)} maxHeight="85%">
        {sheet === 'create' ? <CreateLeague /> : <JoinLeague />}
      </Sheet>, root())}
    </Screen>
  );
}

function CreateLeague() {
  const g = useGame();
  const { toast } = useFeedback();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const n = name.replace(/\s+/g, ' ').trim();
    if (n.length < 2 || n.length > 40) return setError('Le nom de la ligue fait entre 2 et 40 caractères.');
    setBusy(true); setError(null);
    try {
      const l = await g.createLeague(n);
      g.setScope(l.id);
      toast('Ligue créée : invite tes proches');
      navigate('/ligues/' + l.id);
    } catch (err) { setError(explain(err)); setBusy(false); }
  };
  return <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
    <div style={{ font: '500 26px/1.15 var(--font-display)' }}>Créer une ligue</div>
    <div className="muted">Donne-lui un nom, puis envoie le lien. Chacun garde ses pronos : la ligue a juste son classement.</div>
    <TextField label="Nom de la ligue" name="league" autoComplete="off" value={name} onChange={(v) => setName(v.slice(0, 40))} placeholder="Les reines du canapé" hint="Visible par ses membres. Tu pourras le changer." error={error} />
    <Button type="submit" block icon="plus" disabled={busy || name.trim().length < 2}>{busy ? 'Un instant…' : 'Créer la ligue'}</Button>
  </form>;
}

/** Rejoindre avec un code : saisi ici, ou arrivé par le lien /rejoindre/CODE (initialCode). */
function JoinLeague({ initialCode }) {
  const g = useGame();
  const { toast } = useFeedback();
  const box = useRef(null);
  const [code, setCode] = useState(initialCode || '');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const look = async (c) => {
    setError(null); setPreview(null);
    const k = cleanCode(c);
    if (k.length !== 6) return setError('Le code fait 6 caractères, par exemple ABC 234.');
    setBusy(true);
    try { setPreview(await g.previewLeague(k)); } catch (e) { setError(explain(e)); } finally { setBusy(false); }
  };
  useEffect(() => { if (initialCode) look(initialCode); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const join = async () => {
    setBusy(true); setError(null);
    try {
      const r = await g.joinLeague(preview.code);
      g.setScope(r.id);
      toast(r.already ? 'Tu es déjà dans « ' + r.name + ' »' : 'Bienvenue dans « ' + r.name + ' »');
      navigate('/ligues/' + r.id);
    } catch (e) { setError(explain(e)); setBusy(false); }
  };
  const askCode = !initialCode || (error && !preview);
  return <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
    <div style={{ font: '500 26px/1.15 var(--font-display)' }}>{initialCode ? 'Invitation' : 'Rejoindre une ligue'}</div>
    {askCode && <form onSubmit={(e) => { e.preventDefault(); look(code); }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <TextField label="Code de la ligue" name="league-code" autoComplete="off" icon="ticket" value={code} onChange={(v) => { setCode(v.toUpperCase().slice(0, 8)); setPreview(null); }} placeholder="ABC 234" hint={error ? undefined : 'Le code est dans le message d’invitation.'} error={error} />
      {!preview && <Button type="submit" block variant="secondary" icon="magnifying-glass" disabled={busy || cleanCode(code).length < 6}>{busy ? 'Un instant…' : 'Voir la ligue'}</Button>}
    </form>}
    {!askCode && error && <div role="alert" style={{ font: 'var(--text-small)', color: '#F28B9A' }}>{error}</div>}
    {initialCode && busy && !preview && !error && <div className="faint">Un instant…</div>}
    {preview && <div className="mp-fade"><Card tone="glow">
      <div style={{ font: '500 26px/1.15 var(--font-display)', overflowWrap: 'anywhere' }}>{preview.name}</div>
      <div className="faint" style={{ marginTop: 6 }}>Créée par {preview.owner} · {membres(preview.members)}</div>
      <div className="muted" style={{ margin: '12px 0 16px' }}>{preview.member ? 'Tu es déjà dans cette ligue.' : 'Tes pronos restent les mêmes : tu rejoins juste son classement. Tu pourras la quitter quand tu veux.'}</div>
      {preview.member
        ? <Button block icon="arrow-right" onClick={() => { g.setScope(preview.id); navigate('/ligues/' + preview.id); }}>Voir la ligue</Button>
        : <Button block icon="sign-in" disabled={busy} onClick={join}>{busy ? 'Un instant…' : 'Rejoindre la ligue'}</Button>}
    </Card></div>}
    {initialCode && <Button variant="ghost" onClick={() => closeSheet(box.current)}>Pas maintenant</Button>}
  </div>;
}

/** Invitation arrivée par lien : s'ouvre au-dessus de l'app dès que le joueur est prêt. */
export function InviteSheet() {
  const g = useGame();
  return createPortal(<Sheet label="Invitation" onClose={g.dismissInvite} maxHeight="85%"><JoinLeague initialCode={g.invite} /></Sheet>, root());
}

// ---------- Une ligue ----------
export function Ligue({ id }) {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const shareLeague = useShareLeague();
  const [sheet, setSheet] = useState(null);
  const [busy, setBusy] = useState(false);
  const l = g.leagues.find((x) => x.id === id);
  const retour = <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/ligues')}>Retour</Button>;

  if (!l) return <Screen label="Ligue">
    <TopBar eyebrow="Ligue" title={g.leaguesLoaded ? 'Introuvable' : 'Ligue'} right={retour} />
    <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {g.leaguesLoaded ? <>
        <div className="muted">Tu n’es plus dans cette ligue : elle a été supprimée, ou on t’en a retiré·e.</div>
        <Button variant="secondary" icon="users-three" onClick={() => navigate('/ligues', { replace: true })}>Mes ligues</Button>
      </> : <div className="faint">Chargement…</div>}
    </div>
  </Screen>;

  const canManage = l.role === 'owner' || l.role === 'admin';
  const stage = g.stage;
  const table = leagueTable(g, l);
  const rankOf = Object.fromEntries(table.map((x) => [x.id, x]));
  const byId = Object.fromEntries(g.allPlayers.map((p) => [p.id, p]));
  const nameOf = (uid) => byId[uid]?.name || 'Un joueur';
  const order = { owner: 0, admin: 1, member: 2 };
  const members = l.members.slice().sort((a, b) => (stage >= 1 && rankOf[a.id] && rankOf[b.id] ? rankOf[a.id].rank - rankOf[b.id].rank : 0) || order[a.role] - order[b.role] || a.joinedAt.localeCompare(b.joinedAt));
  const others = l.members.filter((m) => m.id !== g.uid);
  const heir = others.slice().sort((a, b) => (b.role === 'admin') - (a.role === 'admin') || a.joinedAt.localeCompare(b.joinedAt))[0];
  const showRanking = () => { g.setScope(l.id); goTab('/classement'); };
  const act = async (fn, done) => { setBusy(true); try { await fn(); if (done) toast(done); return true; } catch (e) { toast(explain(e), 'error'); return false; } finally { setBusy(false); } };

  const leave = async () => {
    const ok = await confirm({ title: 'Quitter « ' + l.name + ' » ?', body: (!others.length ? 'Tu es seul·e dedans : la ligue sera supprimée. ' : l.role === 'owner' ? nameOf(heir.id) + ' prendra la main. ' : '') + 'Tes pronos et tes points ne bougent pas.' + (others.length ? ' Tu pourras revenir avec le code.' : ''), confirmLabel: 'Quitter la ligue', danger: true });
    if (!ok) return;
    if (await act(() => g.leaveLeague(l.id), 'Tu as quitté « ' + l.name + ' »')) { if (g.league?.id === l.id) g.setScope(null); back('/ligues'); }
  };
  const newCode = async () => {
    const ok = await confirm({ title: 'Changer le code ?', body: 'L’ancien code et l’ancien lien ne marcheront plus. Les membres restent dans la ligue.', confirmLabel: 'Changer le code' });
    if (ok) act(() => g.newLeagueCode(l.id), 'Nouveau code : l’ancien ne marche plus');
  };
  const remove = async () => {
    const ok = await confirm({ title: 'Supprimer « ' + l.name + ' » ?', body: 'La ligue disparaît pour ses ' + membres(l.members.length) + '. Leurs pronos et leurs points ne bougent pas.', confirmLabel: 'Supprimer la ligue', danger: true });
    if (!ok) return;
    if (await act(() => g.deleteLeague(l.id), 'Ligue supprimée')) { if (g.league?.id === l.id) g.setScope(null); back('/ligues'); }
  };
  const row = (icon, label, onClick, hint, tone) => <button type="button" onClick={onClick} disabled={busy} className="mp-press-soft" style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '10px 4px', background: 'none', border: 'none', borderBottom: '1px solid var(--line-dark)', color: tone === 'danger' ? '#F28B9A' : 'var(--text-on-dark)', textAlign: 'left', cursor: 'pointer', font: '600 15px/1.2 var(--font-ui)' }}>
    <Icon name={icon} size={22} color={tone === 'danger' ? '#F28B9A' : 'var(--or-300)'} />
    <span style={{ flex: 1 }}>{label}{hint && <span className="faint" style={{ display: 'block', marginTop: 3, fontWeight: 600 }}>{hint}</span>}</span>
  </button>;

  return (
    <Screen label={'Ligue ' + l.name}>
      <TopBar eyebrow={'Ligue' + (ROLE[l.role] ? ' · tu es ' + ROLE[l.role].toLowerCase() : '')} title={l.name} right={retour} />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4, paddingBottom: 28 }}>
        <Card tone="glow">
          <Eyebrow>Code d’invitation</Eyebrow>
          <div key={l.code} className="mp-fade" aria-label={'Code ' + l.code.split('').join(' ')} style={{ font: '600 34px/1 var(--font-mono)', letterSpacing: '.14em', color: 'var(--or-300)', margin: '12px 0 8px' }}>{spacedCode(l.code)}</div>
          <div className="muted" style={{ marginBottom: 14 }}>Envoie le lien : on rejoint en un geste, avec les pronos qu’on a déjà.</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button icon="share-network" onClick={() => shareLeague(l)} style={{ flex: 1, height: 48 }}>Inviter</Button>
            <Button variant="secondary" icon="trophy" onClick={showRanking} style={{ flex: 1, height: 48 }}>Classement</Button>
          </div>
        </Card>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><Eyebrow>Membres</Eyebrow><span style={{ marginLeft: 'auto', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{l.members.length}</span></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: '-8px -6px 0' }}>
          {members.map((m) => {
            const p = byId[m.id], x = rankOf[m.id], me = m.id === g.uid;
            const canAct = !me && (l.role === 'owner' || (l.role === 'admin' && m.role === 'member'));
            return <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 60, padding: '6px 4px 6px 10px', borderRadius: 'var(--r-md)', background: me ? 'rgba(201,165,90,.12)' : 'transparent', border: me ? '1px solid var(--line-dark-strong)' : '1px solid transparent' }}>
              <Avatar name={nameOf(m.id)} src={p?.avatar} size={38} crown={stage >= 1 && x?.rank === 1} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: '700 15px/1.2 var(--font-ui)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameOf(m.id)}{me ? ' · toi' : ''}</div>
                <div className="faint" style={{ marginTop: 3 }}>{!p ? 'Vient d’arriver' : stage >= 1 && x ? ordinal(x.rank) + ' · ' + x.total + ' pts · avant ' + x.avant + ' · pendant ' + x.pendant : 'Top 12 : ' + p.now.top12 + '/12 · Top 3 : ' + p.now.top3 + '/3'}</div>
              </div>
              {ROLE[m.role] && <Badge tone={m.role === 'owner' ? 'gold' : 'neutral'}>{ROLE[m.role]}</Badge>}
              {canAct ? <IconButton icon="dots-three-vertical" label={'Gérer ' + nameOf(m.id)} size={48} onClick={() => setSheet({ kind: 'member', id: m.id })} /> : <span style={{ width: 8 }} />}
            </div>;
          })}
        </div>
        {l.members.length < 2 && <div className="faint">Tu es seul·e pour l’instant : touche « Inviter » pour envoyer le lien.</div>}

        <div>
          {canManage && <Eyebrow style={{ margin: '8px 0 4px' }}>Gérer la ligue</Eyebrow>}
          {canManage && row('pencil-simple', 'Renommer la ligue', () => setSheet({ kind: 'rename' }))}
          {canManage && row('arrows-clockwise', 'Changer le code d’invitation', newCode, 'L’ancien lien ne marchera plus')}
          {row('sign-out', 'Quitter la ligue', leave, l.role === 'owner' && heir ? nameOf(heir.id) + ' prendra la main' : !others.length ? 'Tu es seul·e : elle sera supprimée' : null, 'danger')}
          {l.role === 'owner' && others.length > 0 && row('trash', 'Supprimer la ligue', remove, 'Pour tous ses membres', 'danger')}
        </div>
      </div>
      {sheet && createPortal(<Sheet label={sheet.kind === 'rename' ? 'Renommer la ligue' : 'Membre'} onClose={() => setSheet(null)} maxHeight="80%">
        {sheet.kind === 'rename' ? <RenameLeague l={l} /> : <MemberActions l={l} id={sheet.id} name={nameOf(sheet.id)} />}
      </Sheet>, root())}
    </Screen>
  );
}

function RenameLeague({ l }) {
  const g = useGame();
  const { toast } = useFeedback();
  const box = useRef(null);
  const [name, setName] = useState(l.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    const n = name.replace(/\s+/g, ' ').trim();
    if (n.length < 2 || n.length > 40) return setError('Le nom de la ligue fait entre 2 et 40 caractères.');
    setBusy(true);
    try { await g.renameLeague(l.id, n); toast('Ligue renommée : « ' + n + ' »'); closeSheet(box.current); } catch (err) { setError(explain(err)); setBusy(false); }
  };
  return <form ref={box} onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
    <div style={{ font: '500 26px/1.15 var(--font-display)' }}>Renommer la ligue</div>
    <TextField label="Nom de la ligue" name="league" autoComplete="off" value={name} onChange={(v) => setName(v.slice(0, 40))} hint="Visible par ses membres." error={error} />
    <Button type="submit" block icon="check" disabled={busy || name.trim() === l.name}>{busy ? 'Un instant…' : 'Enregistrer'}</Button>
  </form>;
}

// Ce que le proprio (ou un modo, sur un membre simple) peut faire pour quelqu'un.
function MemberActions({ l, id, name }) {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const box = useRef(null);
  const m = l.members.find((x) => x.id === id);
  if (!m) return <div className="muted">{name} n’est plus dans la ligue.</div>;
  const owner = l.role === 'owner';
  const run = async (fn, done) => { try { await fn(); toast(done); } catch (e) { toast(explain(e), 'error'); } };
  // Les confirmations s'ouvrent une fois ce panneau refermé (un seul panneau à la fois, le retour reste simple).
  const then = (fn) => { closeSheet(box.current); setTimeout(fn, 360); };
  const row = (icon, label, onClick, hint, tone) => <button type="button" onClick={onClick} className="mp-press-soft" style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '10px 4px', background: 'none', border: 'none', borderBottom: '1px solid var(--line-dark)', color: tone === 'danger' ? '#F28B9A' : 'var(--text-on-dark)', textAlign: 'left', cursor: 'pointer', font: '600 15px/1.2 var(--font-ui)' }}>
    <Icon name={icon} size={22} color={tone === 'danger' ? '#F28B9A' : 'var(--or-300)'} />
    <span style={{ flex: 1 }}>{label}{hint && <span className="faint" style={{ display: 'block', marginTop: 3, fontWeight: 600 }}>{hint}</span>}</span>
  </button>;
  return <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Avatar name={name} src={g.allPlayers.find((p) => p.id === id)?.avatar} size={48} />
      <div style={{ minWidth: 0 }}>
        <div style={{ font: '500 24px/1.15 var(--font-display)', overflowWrap: 'anywhere' }}>{name}</div>
        <div className="faint" style={{ marginTop: 3 }}>{ROLE[m.role] || 'Membre'} de « {l.name} »</div>
      </div>
    </div>
    <div>
      {owner && (m.role === 'admin'
        ? row('shield-slash', 'Retirer le rôle de modo', () => then(() => run(() => g.setLeagueRole(l.id, id, 'member'), name + ' redevient membre')))
        : row('shield-check', 'Nommer modo', () => then(() => run(() => g.setLeagueRole(l.id, id, 'admin'), name + ' est modo')), 'Peut renommer, changer le code et retirer des membres'))}
      {owner && row('crown-simple', 'Lui passer la main', () => then(async () => {
        if (await confirm({ title: 'Passer la main à ' + name + ' ?', body: name + ' devient proprio de « ' + l.name + ' ». Toi, tu restes modo.', confirmLabel: 'Passer la main' })) run(() => g.setLeagueRole(l.id, id, 'owner'), name + ' est proprio de la ligue');
      }), 'Tu deviens modo')}
      {row('user-minus', 'Retirer de la ligue', () => then(async () => {
        if (await confirm({ title: 'Retirer ' + name + ' ?', body: name + ' sort du classement de « ' + l.name + ' ». Ses pronos ne bougent pas, et il ou elle pourra revenir avec le code (change-le si besoin).', confirmLabel: 'Retirer', danger: true })) run(() => g.removeLeagueMember(l.id, id), name + ' ne fait plus partie de la ligue');
      }), null, 'danger')}
    </div>
  </div>;
}
