// Classement : la course au titre du groupe, de l'avant-show au couronnement. Quatre vues :
// Joueurs (classement, points encore possibles, départage), Soirée (évolution des rangs, manche par manche),
// Miss (favorites du groupe d'après les pronos, jury du groupe d'après les notes), Trophées (calculés, dévoilés au verdict).
// Tout vient du barème commun (game.js) et des résultats publiés par la régie : rien n'est saisi à la main.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TopBar, IconButton, StageRail, SegmentedControl, Card, PlayerRow, Avatar, Button, Badge, Icon, BoardingPass, Trophy, AnimatedNumber, GoldBurst, Sheet, TextField, useFlip } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { goTab, navigate } from '../lib/nav.js';
import { share, appUrl } from '../lib/share.js';
import { useFeedback } from '../components/feedback.jsx';
import { explain } from '../lib/errors.js';
import { Screen, Eyebrow, Tap, ordinal, fr1, pts, showDate } from '../components/shared.jsx';
import { useMissSheet } from '../components/MissSheet.jsx';
import { LeagueChips, useShareLeague } from './Ligues.jsx';
import { BilanLink } from './MissBilan.jsx';
import { useFiches, cultureLabel, frDate } from '../lib/fiches.js';

const CultureQuiz = lazy(() => import('../components/CultureQuiz.jsx'));
import { PHASES, ROUNDS, MAX, PRONO_MAX, LIVE_MAX, AT_STAKE, BAREME, MAXES, PARTS, partMax, standings, tieNote, round, favorites, status, trophies, lines, isReady } from '../game.js';

export function Classement() {
  const g = useGame();
  const { toast } = useFeedback();
  const [view, setView] = useState('joueurs');
  const [sheet, setSheet] = useState(null);
  const stage = g.stage;
  const shareLeague = useShareLeague();
  // Fondu seulement quand on change de ligue (pas à chaque ouverture de l'onglet).
  const scopeKey = g.league?.id || 'all';
  const firstScope = useRef(scopeKey);
  const invite = async () => {
    if (g.league) return shareLeague(g.league);
    const r = await share({ title: 'Miss Pronos', text: 'Viens jouer avec nous à Miss Pronos pour Miss France 2027 (groupe « ' + g.groupName + ' ») :', url: appUrl() });
    if (r === 'copied') toast('Lien copié : colle-le dans la conversation du groupe');
  };
  return (
    <Screen label="Classement">
      <TopBar eyebrow={<span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.scopeLabel + ' · ' + g.scopeName}</span>} title="Classement" right={<>
        {g.league ? <IconButton icon="gear-six" label="Gérer la ligue" size={48} onClick={() => navigate('/ligues/' + g.league.id)} />
          : g.isAdmin && <IconButton icon="pencil-simple" label="Renommer le groupe" size={48} onClick={() => setSheet({ kind: 'rename' })} />}
        <IconButton icon="info" label="Comment on compte les points" size={48} onClick={() => setSheet({ kind: 'bareme' })} />
        <IconButton icon="user-plus" label={g.league ? 'Inviter dans la ligue' : 'Inviter'} size={48} onClick={invite} /></>} />
      <div style={{ paddingBottom: 14 }}><LeagueChips /></div>
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 16 }}><StageRail stages={PHASES} current={stage + 1} /></div>
      <div className="pad" style={{ paddingBottom: 18 }}>
        <SegmentedControl value={view} onChange={setView} options={[{ value: 'joueurs', label: 'Joueurs' }, { value: 'soiree', label: 'Soirée' }, { value: 'miss', label: 'Miss' }, { value: 'trophees', label: 'Trophées' }]} />
      </div>
      {/* Changer de ligue rafraîchit la vue d'un fondu : on voit que la liste a changé, sans faire croire à un changement de rang. */}
      <div key={scopeKey} className={firstScope.current !== scopeKey ? 'mp-fade' : undefined}>
        {view === 'joueurs' && <ClJoueurs open={(id) => setSheet({ kind: 'player', id })} bareme={() => setSheet({ kind: 'bareme' })} />}
        {view === 'soiree' && <ClSoiree />}
        {view === 'miss' && <>{stage >= 1 && <div className="pad" style={{ paddingBottom: 16 }}><BilanLink /></div>}<ClMiss /></>}
        {view === 'trophees' && <ClTrophees />}
      </div>
      {sheet && createPortal(<Sheet label={sheet.kind === 'bareme' ? 'Barème' : sheet.kind === 'rename' ? 'Renommer le groupe' : 'Joueur'} onClose={() => setSheet(null)} maxHeight={sheet.kind === 'rename' ? '70%' : undefined}>
        {sheet.kind === 'bareme' ? <ClBareme /> : sheet.kind === 'rename' ? <ClRename /> : <ClPlayer id={sheet.id} />}
      </Sheet>, document.getElementById('root'))}
    </Screen>
  );
}

// ---------- Joueurs ----------
// Mémoire de ce qui a déjà été vu (entre deux visites de l'onglet), par classement (groupe ou ligue) :
// on ne rejoue que ce qui change vraiment, pas un simple changement de ligue.
const clSeenBy = {};
// Points affichés : combinés, d'avant le show ou du live (gardé entre deux visites de l'onglet).
const clPart = { v: 'all' };
function ClJoueurs({ open, bareme }) {
  const g = useGame();
  const { stage, players, R } = g;
  const [partPick, setPartPick] = useState(clPart.v);
  const setPart = (v) => { clPart.v = v; setPartPick(v); };
  const P = stage >= 1 ? partPick : 'all';
  const clSeen = (clSeenBy[(g.league?.id || 'all') + ':' + P] ||= { leader: undefined, podium: undefined, final: false });
  const { toast } = useFeedback();
  const [nudged, setNudged] = useState({});
  const listRef = useRef(null);
  useFlip(listRef, stage);
  const pad = { padding: '0 var(--gutter)' };
  const table = standings(players, Math.max(stage, 0), R, P);
  const when = showDate(g.show?.locks_at);
  useEffect(() => {
    if (stage < 0) { clSeen.leader = 'none'; clSeen.podium = ''; return; }
    clSeen.leader = stage >= 1 ? table[0]?.id : 'none';
    clSeen.podium = table.slice(0, 3).map((x) => x.id).join('|');
    if (stage === 3) clSeen.final = true;
  });

  if (stage < 0) {
    const ready = players.filter(isReady).length;
    const nudge = async (p) => {
      const missing = 12 - p.now.top12 + 3 - p.now.top3;
      const r = await share({ title: 'Miss Pronos', text: p.name + ', il te reste ' + missing + ' choix pour compléter ton invitation Miss Pronos avant ' + when.time + ' :', url: appUrl() });
      if (r === 'shared' || r === 'copied') setNudged((n) => ({ ...n, [p.id]: true }));
      if (r === 'copied') toast('Message copié : envoie-le à ' + p.name);
    };
    return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card tone="glow">
        <div style={{ font: '500 36px/1.05 var(--font-display)', margin: '2px 0 8px' }}>{MAX} pts <i style={{ color: 'var(--or-300)' }}>en jeu</i></div>
        <div className="muted" style={{ marginBottom: 14 }}>{when.day} à {when.time}. Pronos d’avant-show : {PRONO_MAX} pts (30 %) · revotes pendant le show : {LIVE_MAX} pts (70 %). Le classement s’allume à l’annonce du Top 12.</div>
        <Button variant="secondary" size="sm" icon="info" onClick={bareme}>Comment on compte les points</Button>
      </Card>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><Eyebrow>Les invitations</Eyebrow><span style={{ marginLeft: 'auto', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{ready}/{players.length} complètes</span></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: '-6px -6px 0' }}>
        {players.map((p) => {
          const done = isReady(p);
          return <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 60, padding: '8px 10px', borderRadius: 'var(--r-md)', background: p.me ? 'rgba(201,165,90,.12)' : 'transparent', border: p.me ? '1px solid var(--line-dark-strong)' : '1px solid transparent' }}>
            <Avatar name={p.name} src={p.avatar} size={38} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: '700 15px/1.2 var(--font-ui)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}{p.me ? ' · toi' : ''}</div>
              <div className="faint" style={{ marginTop: 3 }}>Top 12 : {p.now.top12}/12 · Top 3 : {p.now.top3}/3</div>
            </div>
            {done ? <Badge tone="success">Prête</Badge>
              : p.me ? <Button size="sm" onClick={() => goTab('/pronos')}>Compléter</Button>
              : nudged[p.id] ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, font: 'var(--text-caption)', color: 'var(--or-300)' }}><Icon name="check" size={13} />Relancé·e</span>
              : <Button variant="secondary" size="sm" icon="bell-ringing" onClick={() => nudge(p)}>Relancer</Button>}
          </div>;
        })}
      </div>
      {players.length < 2 && <div className="faint">Tu es seul·e pour l’instant : invite {g.league ? 'tes proches' : 'le groupe'} avec le bouton en haut à droite.</div>}
      <div className="faint">Les pronos ferment à {when.time}. Une invitation incomplète marque moins : chaque Miss manquante au Top 12, c’est {BAREME.prono.top12} pts possibles en moins.</div>
    </div>;
  }

  const me = table.find((x) => x.me), lead = table[0].total, second = table[1];
  // La couronne change de tête, le podium se reforme, et au verdict la poussière d'or tombe sur le vainqueur (une fois).
  const leader = stage >= 1 ? table[0].id : 'none', podiumKey = table.slice(0, 3).map((x) => x.id).join('|');
  const crownPop = clSeen.leader !== undefined && clSeen.leader !== leader;
  const podiumMoved = stage >= 1 && clSeen.podium !== undefined && clSeen.podium !== podiumKey;
  const finalBurst = stage === 3 && !clSeen.final;
  const live = stage >= 1 && stage < 3;
  const ties = [];
  table.forEach((x, i) => { const y = table[i + 1]; if (y && x.total === y.total && stage >= 1) ties.push([x, y, tieNote(x, y, P)]); });
  const split = (x) => 'Avant ' + x.avant + ' · pendant ' + x.pendant;
  const detail = (x) => {
    if (stage === 0) return x.prono.top12.length < 12 ? x.prono.top12.length + ' Miss en prono · encore ' + x.left + ' possibles' : 'Encore ' + x.left + ' pts possibles';
    if (stage === 3) return P === 'prono' ? 'Top 12 ' + x.lines[0].hits + '/12 · Top 3 ' + x.lines[3].hits + '/3' + (x.mfProno ? ' · Miss France ✓' : '')
      : P === 'live' ? 'Top 12 ' + x.lines[1].hits + '/12 · Top 5 ' + x.lines[2].hits + '/5 · podium ' + x.lines[4].hits + '/5'
      : split(x) + (x.mfProno ? ' · Miss France ✓' : '');
    return P === 'all' ? split(x) + ' · encore ' + x.left : '+' + x.gained + ' · encore ' + x.left + ' possibles';
  };
  const sorted = stage === 0 ? table.slice().sort((a, b) => b.left - a.left || (a.me ? -1 : b.me ? 1 : a.name.localeCompare(b.name, 'fr'))) : table;
  const podium = table.length >= 3 ? [1, 0, 2] : table.map((_, i) => i);

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    {stage >= 1 && <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SegmentedControl value={P} onChange={setPart} options={PARTS} />
      <div className="faint">{P === 'prono' ? 'Les pronos d’avant-show seulement : ' + PRONO_MAX + ' pts en jeu (30 %).' : P === 'live' ? 'Les revotes pendant le show seulement : ' + LIVE_MAX + ' pts en jeu (70 %).' : 'Avant + pendant le show : ' + MAX + ' pts en jeu.'}</div>
    </div>}
    <div style={pad}>
      {stage === 0
        ? <Card tone="glow"><div style={{ font: '500 26px/1.15 var(--font-display)', marginBottom: 6 }}>Tout le monde à 0</div><div className="muted">Les pronos sont fermés. Premiers points à l’annonce du Top 12 : jusqu’à {AT_STAKE[1]} pts d’un coup (prono + revote).</div></Card>
        : <Card tone="glow" onClick={() => open(me.id)} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ textAlign: 'center', minWidth: 64 }}><div key={me.rank} className="mp-fade" style={{ font: '500 44px/1 var(--font-display)', color: 'var(--or-300)' }}>{ordinal(me.rank)}</div><div className="faint" style={{ marginTop: 4 }}>sur {table.length}</div></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: '700 22px/1.2 var(--font-ui)', marginBottom: 4 }}><AnimatedNumber value={me.total} /> pts{P !== 'all' ? <span style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-3)' }}> · {P === 'prono' ? 'avant le show' : 'pendant le show'}</span> : stage === 3 ? <span style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-3)' }}> · classement final</span> : <span style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-3)' }}> · avant {me.avant} · pendant {me.pendant}</span>}</div>
              <div className="muted">
                {table.length < 2 ? 'Seul·e dans le groupe' : me.rank === 1 ? (me.gapDown ? me.gapDown + ' pts d’avance sur ' + second.name : 'Ex aequo avec ' + second.name) : (lead - me.total) + ' pts derrière ' + table[0].name}
                {stage < 3 && <> · {me.inRace ? 'encore ' + me.left + ' pts possibles' : 'plus assez de points pour finir 1er'}</>}
              </div>
            </div>
            <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
          </Card>}
    </div>

    {stage >= 1 && <div key={podiumKey} style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 22, padding: '8px 0 0' }}>
      {finalBurst && <GoldBurst count={28} spread={150} x="50%" y="38px" delay={260} />}
      {podium.map((i) => { const x = table[i]; return <button key={x.id} type="button" onClick={() => open(x.id)} className={'mp-press' + (podiumMoved ? ' mp-rise' : '')} style={{ animationDelay: podiumMoved ? [0, 60, 100][i] + 'ms' : undefined, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, minWidth: 64, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
        <Avatar name={x.name} src={x.avatar} size={i === 0 ? 70 : 54} crown={x.rank === 1} crownPop={crownPop && i === 0} ring={x.me} />
        <span style={{ font: '700 13px/1 var(--font-ui)', maxWidth: 96, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.name}</span>
        <span style={{ font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{x.total} pts</span>
        <span style={{ font: '600 ' + (i === 0 ? 26 : 20) + 'px/1 var(--font-display)', color: 'var(--or-400)' }}>{x.rank}</span>
      </button>; })}
    </div>}

    <div style={{ ...pad, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <Eyebrow>{stage === 3 ? 'Classement final' : stage === 0 ? 'Points encore possibles' : 'Course au titre'}</Eyebrow>
      {stage < 3 && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 10, font: 'var(--text-caption)', color: 'var(--text-on-dark-3)' }}>
        {stage >= 1 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 4, borderRadius: 2, background: 'var(--grad-gold)' }} />acquis</span>}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 4, borderRadius: 2, background: 'rgba(201,165,90,.32)' }} />possible</span>
        {stage >= 1 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 2, height: 10, borderRadius: 1, background: 'var(--ivoire-50)', opacity: 0.7 }} />le 1er</span>}
      </span>}
    </div>
    <div ref={listRef} style={{ position: 'relative', padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 2, marginTop: -8 }}>
      {sorted.map((x) => <div key={x.id} data-flip={x.id}><PlayerRow crownPop={crownPop && x.rank === 1} rank={stage === 0 ? '–' : x.rank} name={x.name} avatar={x.avatar} me={x.me} points={x.total} delta={stage >= 2 ? x.move : 0}
        detail={detail(x)} max={partMax(P)} potential={stage < 3 ? x.left : 0} lead={live ? lead : null}
        tag={stage >= 1 && x.tieWith.length && table.filter((y) => y.rank === x.rank).length > 1 ? 'Ex aequo' : live && !x.inRace ? 'Hors course' : null}
        out={live && !x.inRace} onClick={() => open(x.id)} /></div>)}
    </div>
    {ties.filter((t) => t[2] !== 'ex aequo').map(([a, b, why]) => <div key={a.id + b.id} style={{ ...pad, display: 'flex', gap: 8, font: 'var(--text-caption)', color: 'var(--text-on-dark-2)', textWrap: 'pretty' }}>
      <Icon name="scales" size={15} color="var(--or-300)" /><span>{a.name} et {b.name} à {a.total} pts : {a.name} devant, {why}.</span>
    </div>)}
    {live && table.some((x) => !x.inRace) && <div className="faint" style={pad}>« Hors course » : même en marquant tous les points encore possibles, pas assez pour rattraper le 1er.</div>}
    <div style={pad}><Button variant="ghost" size="sm" icon="info" onClick={bareme}>Comment on compte les points</Button></div>
  </div>;
}

// ---------- Soirée ----------
function ClSoiree() {
  const g = useGame();
  const { stage } = g;
  const upcoming = [1, 2, 3].filter((r) => r > stage);
  const parts = { 1: 'Prono Top 12 (' + MAXES.p12 + ') + revote Top 12 (' + MAXES.l12 + ')', 2: 'Revote Top 5', 3: 'Prono Top 3 (' + MAXES.p3 + ') + podium du live (' + MAXES.pod + ')' };
  return <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
    {stage < 1 && <div className="muted">Les points tombent en trois fois, à chaque annonce. Le fil de la soirée se dessine dès le Top 12.</div>}
    {stage >= 1 && g.players.length > 1 && <ClRankTrail />}
    {[3, 2, 1].filter((r) => r <= stage).map((r) => <ClRound key={r} r={r} />)}
    {upcoming.map((r) => <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 'var(--r-md)', border: '1px dashed rgba(247,241,230,.16)' }}>
      <Icon name="clock" size={18} color="var(--text-on-dark-3)" />
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ font: '500 17px/1.2 var(--font-display)' }}>{ROUNDS[r]}</div><div className="faint" style={{ marginTop: 2 }}>{parts[r]}</div></div>
      <span style={{ font: '700 14px/1 var(--font-ui)', color: 'var(--or-300)', whiteSpace: 'nowrap' }}>{AT_STAKE[r]} pts</span>
    </div>)}
  </div>;
}

// Évolution des rangs : une ligne par joueur, la personne choisie en or, les autres en retrait ; noms au bout des lignes.
function ClRankTrail() {
  const g = useGame();
  const { stage, players, R } = g;
  const [sel, setSel] = useState(g.uid);
  const W = 310, top = 46, rowH = 34, n = players.length, H = top + rowH * (n - 1) + 24;
  const cols = [1, 2, 3], x0 = 26, x1 = W - 108;
  const xOf = (c) => x0 + ((x1 - x0) * (c - 1)) / 2;
  const tables = cols.map((c) => (c <= stage ? standings(players, c, R) : null));
  const yOf = (c, id) => top + rowH * tables[c - 1].findIndex((p) => p.id === id);
  const order = tables[stage - 1];
  const path = (id) => cols.filter((c) => c <= stage).map((c, i) => (i ? 'L' : 'M') + xOf(c) + ' ' + yOf(c, id)).join(' ');
  const draw = order.map((p) => p.id).filter((id) => id !== sel).concat(sel);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  return <Card padding={16}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}><Eyebrow>Évolution du classement</Eyebrow><span className="faint" style={{ marginLeft: 'auto' }}>touche un nom</span></div>
    <div style={{ position: 'relative', width: W, maxWidth: '100%', margin: '0 auto' }}>
      <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label={'Rangs de ' + nameOf(sel) + ' : ' + cols.filter((c) => c <= stage).map((c) => ROUNDS[c] + ' ' + ordinal(tables[c - 1].find((p) => p.id === sel).rank)).join(', ')}>
        {cols.map((c) => <g key={c}>
          <line x1={xOf(c)} x2={xOf(c)} y1={top - 8} y2={H - 16} stroke="rgba(247,241,230,.1)" strokeWidth="1" />
          <text x={xOf(c)} y={14} textAnchor="middle" fill={c <= stage ? 'var(--text-on-dark-2)' : 'var(--text-on-dark-3)'} style={{ font: '600 11px/1 var(--font-ui)' }}>{['Top 12', 'Top 5', 'Sacre'][c - 1]}</text>
        </g>)}
        {Array.from({ length: n }, (_, i) => <text key={i} x={4} y={top + rowH * i + 4} fill="var(--text-on-dark-3)" style={{ font: '500 11px/1 var(--font-mono)' }}>{i + 1}</text>)}
        {draw.map((id) => { const on = id === sel; return <g key={id}>
          <path d={path(id)} fill="none" strokeLinejoin="round" strokeLinecap="round" style={{ stroke: on ? 'var(--or-400)' : 'rgba(247,241,230,.26)', strokeWidth: on ? 2.5 : 2, transition: 'stroke 200ms ease' }} />
          {cols.filter((c) => c <= stage).map((c) => <circle key={c} cx={xOf(c)} cy={yOf(c, id)} r={on ? 5 : 3.5} fill={on ? 'var(--or-400)' : 'var(--nuit-500)'} stroke="var(--surface-1)" strokeWidth="2" />)}
          {on && cols.filter((c) => c <= stage).map((c) => <text key={'t' + c} x={xOf(c)} y={yOf(c, id) - 10} textAnchor="middle" fill="var(--text-on-dark)" style={{ font: '700 10.5px/1 var(--font-ui)' }}>{tables[c - 1].find((p) => p.id === id).total}</text>)}
        </g>; })}
      </svg>
      {order.map((p, i) => <button key={p.id} type="button" onClick={() => setSel(p.id)} aria-pressed={p.id === sel}
        style={{ position: 'absolute', left: ((x1 + 14) / W) * 100 + '%', top: ((top + rowH * i - 13) / H) * 100 + '%', display: 'flex', alignItems: 'center', gap: 6, height: 26, maxWidth: 104, padding: '0 6px 0 0', background: 'none', border: 'none', cursor: 'pointer', color: p.id === sel ? 'var(--or-300)' : 'var(--text-on-dark-2)', font: (p.id === sel ? '700' : '500') + ' 12px/1 var(--font-ui)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        <Avatar name={p.name} src={p.avatar} size={20} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
      </button>)}
    </div>
  </Card>;
}

function ClRound({ r }) {
  const g = useGame();
  const R0 = round(g.players, r, g.R, g.label);
  const max = Math.max(...R0.pts.map((x) => x.pts), 1);
  const mine = R0.pts.find((x) => x.me);
  return <Card padding={16}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}><div style={{ font: '500 22px/1.15 var(--font-display)' }}>{R0.title}</div><span className="faint" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>{R0.atStake} pts en jeu</span></div>
    <div className="muted" style={{ marginBottom: 12 }}>
      Meilleure manche : <b style={{ color: 'var(--or-300)' }}>{R0.best.map((x) => x.name).join(', ')}</b> (+{R0.best[0].pts}) · toi +{mine.pts} · moyenne +{R0.avg}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} role="list" aria-label={'Points de la manche ' + r}>
      {R0.pts.map((x) => <div key={x.id} role="listitem" style={{ display: 'grid', gridTemplateColumns: '84px 1fr 40px', alignItems: 'center', gap: 8 }}>
        <span style={{ font: (x.me ? '700' : '500') + ' 12px/1 var(--font-ui)', color: x.me ? 'var(--or-300)' : 'var(--text-on-dark-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.name}</span>
        <span style={{ height: 10, borderRadius: '0 4px 4px 0', background: 'rgba(247,241,230,.06)', position: 'relative' }}>
          <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: (x.pts / max) * 100 + '%', minWidth: x.pts ? 3 : 0, borderRadius: '0 4px 4px 0', background: x.me ? 'var(--grad-gold)' : 'rgba(201,165,90,.45)' }} />
        </span>
        <span style={{ font: '700 12px/1 var(--font-ui)', color: 'var(--text-on-dark)', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>+{x.pts}</span>
      </div>)}
    </div>
    {R0.facts.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line-dark)' }}>
      {R0.facts.slice(0, 3).map((f, i) => <div key={i} style={{ display: 'flex', gap: 8, font: 'var(--text-small)', color: 'var(--text-on-dark-2)', textWrap: 'pretty' }}><Icon name={f.icon} size={16} color="var(--or-300)" style={{ marginTop: 2 }} /><span>{f.text}</span></div>)}
    </div>}
  </Card>;
}

// ---------- Miss ----------
export function ClFace({ id, size = 40 }) {
  const g = useGame();
  const m = g.byId[id];
  return <span style={{ position: 'relative', width: size, height: size, flexShrink: 0, borderRadius: 10, overflow: 'hidden', background: 'var(--nuit-700)' }}>
    {m?.photo && <img src={m.photo} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 6%' }} />}
  </span>;
}
export function ClStatus({ id }) {
  const g = useGame();
  const st = status(id, g.stage, g.R);
  if (!st) return null;
  const c = st.tone === 'gold' ? { color: 'var(--or-300)', border: '1px solid rgba(201,165,90,.45)', background: 'rgba(201,165,90,.12)' } : st.tone === 'out' ? { color: 'var(--text-on-dark-3)', border: '1px solid rgba(247,241,230,.12)', background: 'transparent' } : { color: 'var(--text-on-dark-2)', border: '1px solid rgba(247,241,230,.16)', background: 'transparent' };
  return <span style={{ ...c, flexShrink: 0, padding: '3px 8px', borderRadius: 'var(--r-pill)', font: '600 10px/1.3 var(--font-ui)', letterSpacing: '.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{st.label}</span>;
}
function ClMiss() {
  const g = useGame();
  const { stage, players, R } = g;
  const [mode, setMode] = useState('fav');
  const [all, setAll] = useState(false);
  const openMiss = useMissSheet();
  const pad = { padding: '0 var(--gutter)' };
  const chip = (v, label) => <button type="button" onClick={() => { setMode(v); setAll(false); }} aria-pressed={mode === v} className="mp-press" style={{ flexShrink: 0, minHeight: 48, padding: '0 16px', borderRadius: 'var(--r-pill)', border: '1px solid ' + (mode === v ? 'var(--or-500)' : 'rgba(247,241,230,.14)'), background: mode === v ? 'rgba(201,165,90,.14)' : 'transparent', color: mode === v ? 'var(--or-300)' : 'var(--text-on-dark-2)', font: '700 13px/1 var(--font-ui)', cursor: 'pointer', transition: 'background var(--dur-base) ease, color var(--dur-base) ease, border-color var(--dur-base) ease, transform var(--dur-press) var(--ease-out)' }}>{label}</button>;
  const chips = <div className="scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 calc(-1 * var(--gutter))', padding: '0 var(--gutter)' }}>{chip('fav', 'Favorites')}{chip('jury', 'Jury du groupe')}{chip('culture', 'Culture G')}</div>;
  const row = (id, i, main, sub, right, meta) => <Tap key={id} onClick={() => openMiss(id)} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '8px 0', borderBottom: '1px solid var(--line-dark)' }}>
    <span style={{ width: 20, textAlign: 'center', font: i < 3 ? '600 17px/1 var(--font-display)' : '500 12px/1 var(--font-mono)', color: i < 3 ? 'var(--or-400)' : 'var(--text-on-dark-3)' }}>{i + 1}</span>
    <ClFace id={id} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ font: '500 16px/1.15 var(--font-display)', textWrap: 'balance' }}>{main}</div>
      <div className="faint" style={{ marginTop: 3 }}>{sub}</div>
      {meta}
    </div>
    {right}
  </Tap>;

  if (mode === 'culture') return <ClCulture chips={chips} row={row} />;

  if (mode === 'fav') {
    if (stage < 0) return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>{chips}
      <Card padding={18}><Icon name="envelope-simple" size={26} color="var(--or-300)" /><div style={{ font: '500 20px/1.2 var(--font-display)', margin: '10px 0 6px' }}>Les favorites se dévoilent à {showDate(g.show.locks_at).time}</div><div className="muted">Tant que les pronos sont ouverts, personne ne voit ceux des autres. À la fermeture : qui le groupe voit gagner, et qui il a oublié.</div></Card>
    </div>;
    const fav = favorites(players, g.candidates);
    if (!fav.length) return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>{chips}<div className="muted">Personne n’a fait de prono avant le show.</div></div>;
    const crown = fav.slice().sort((a, b) => b.mf - a.mf)[0];
    const list = all ? fav : fav.slice(0, 8);
    return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {chips}
      <Card tone="glow" padding={16} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <ClFace id={crown.id} size={56} />
        <div style={{ minWidth: 0 }}>
          <div style={{ font: '500 20px/1.15 var(--font-display)', marginBottom: 4 }}>{g.label(crown.id)}</div>
          <div className="muted">La favorite du groupe : {crown.mf} joueur{crown.mf > 1 ? 's' : ''} sur {players.length} la voi{crown.mf > 1 ? 'ent' : 't'} Miss France{stage >= 3 ? ' · ' + (status(crown.id, 3, R) || { label: 'hors podium' }).label : ''}</div>
        </div>
      </Card>
      <div className="faint">D’après les pronos d’avant-show des {players.length} joueurs : combien l’ont dans leur Top 12.</div>
      <div>
        {list.map((f, i) => row(f.id, i, g.label(f.id), 'Dans ' + f.top12 + ' Top 12 sur ' + players.length + (f.mf ? ' · Miss France pour ' + f.mf : ''), <ClStatus id={f.id} />,
          <div aria-hidden="true" style={{ height: 4, marginTop: 6, borderRadius: 2, background: 'rgba(247,241,230,.06)' }}><div style={{ width: (f.top12 / players.length) * 100 + '%', height: '100%', borderRadius: 2, background: 'rgba(201,165,90,.6)' }} /></div>))}
      </div>
      {fav.length > 8 && <Button variant="ghost" size="sm" icon={all ? 'caret-up' : 'caret-down'} onClick={() => setAll((a) => !a)}>{all ? 'Moins' : 'Voir les ' + fav.length + ' Miss choisies'}</Button>}
    </div>;
  }

  const rated = g.candidates.filter((m) => g.groupNote(m.id) != null);
  if (stage < 0 && !rated.length) return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>{chips}
    <Card padding={18}><Icon name="gavel" size={26} color="var(--or-300)" /><div style={{ font: '500 20px/1.2 var(--font-display)', margin: '10px 0 6px' }}>Le jury se réunit pendant les défilés</div><div className="muted" style={{ marginBottom: 14 }}>Pendant le show, chacun note les Miss depuis le Live. Ici, le classement des Miss selon le groupe, face au vrai résultat.</div><Button variant="secondary" size="sm" icon="broadcast" onClick={() => goTab('/live')}>Voir le Live</Button></Card>
  </div>;
  const jury = rated.map((m) => ({ id: m.id, g: g.groupNote(m.id), n: g.groupJurors(m.id), me: g.myAvg(m.id) })).sort((a, b) => b.g - a.g || a.id.localeCompare(b.id));
  const list = all ? jury : jury.slice(0, 10);
  const winner = R.podium[0], wRank = jury.findIndex((x) => x.id === winner) + 1;
  const in12 = jury.slice(0, 12).filter((x) => R.top12.includes(x.id)).length;
  return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>
    {chips}
    {stage >= 1 && jury.length >= 12 && <Card tone="glow" padding={16}>
      <div style={{ font: '500 19px/1.25 var(--font-display)', textWrap: 'pretty' }}>{stage >= 3 && wRank > 0 ? <>Le groupe plaçait {g.label(winner)} {ordinal(wRank).replace('1er', '1re')} : elle est Miss France.</> : <>{in12} des 12 Miss préférées du groupe sont dans le Top 12 officiel.</>}</div>
    </Card>}
    <div className="faint">{g.league ? 'Moyenne des couronnes données par tous les joueurs du groupe « ' + g.groupName + ' » : les notes sont communes à tout le monde.' : 'Moyenne des couronnes données par les jurés du groupe pendant la soirée.'}</div>
    <div>
      {list.map((j, i) => row(j.id, i, g.label(j.id), (j.me != null ? 'Toi : ' + fr1(j.me) : 'Pas encore notée par toi') + ' · ' + j.n + ' juré' + (j.n > 1 ? 's' : ''),
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, font: '700 14px/1 var(--font-ui)', color: 'var(--or-300)' }}><Icon name="crown-simple" weight="fill" size={14} />{fr1(j.g)}</span>
          <ClStatus id={j.id} />
        </div>))}
    </div>
    {jury.length > 10 && <Button variant="ghost" size="sm" icon={all ? 'caret-up' : 'caret-down'} onClick={() => setAll((a) => !a)}>{all ? 'Moins' : 'Voir les ' + jury.length + ' Miss notées'}</Button>}
  </div>;
}

// ---------- Culture G : les notes publiées du test des Miss, et le test pour soi ----------
function ClCulture({ chips, row }) {
  const g = useGame();
  const fiches = useFiches();
  const [quiz, setQuiz] = useState(false);
  const pad = { padding: '0 var(--gutter)' };
  const t = fiches?.meta?.test;
  const root = document.getElementById('root');
  return <div style={{ ...pad, display: 'flex', flexDirection: 'column', gap: 14 }}>
    {chips}
    <div className="faint">{t ? 'Test passé le ' + frDate(t.date) + ' à ' + t.lieu + ' : actualité, histoire, français, anglais, logique… Note sur 20, bonus à part. Seules les 7 meilleures notes ont été publiées.' : 'Chargement du test…'}</div>
    {t && <div>
      {t.notes.map((n) => row(n.id, n.rang - 1, g.label(n.id), (g.byId[n.id]?.name || '') + ' · ' + cultureLabel(fiches.miss[n.id]?.cg).replace(/^[^·]+· /, ''),
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, font: '700 14px/1 var(--font-ui)', color: 'var(--or-300)', fontVariantNumeric: 'tabular-nums' }}><Icon name="exam" size={14} />{String(n.note).replace('.', ',')}/20</span>))}
    </div>}
    <Card tone="glow" padding={18}>
      <div style={{ font: '500 20px/1.2 var(--font-display)', marginBottom: 6 }}>Et toi, combien tu aurais eu&nbsp;?</div>
      <div className="muted" style={{ marginBottom: 14 }}>10 questions tirées du vrai test des Miss. Réponds dans ta tête, retourne la carte, et compare ta note à la leur.</div>
      <Button block icon="exam" onClick={() => setQuiz(true)} style={{ height: 48 }}>Faire le test</Button>
    </Card>
    {quiz && createPortal(<Suspense fallback={null}><CultureQuiz onClose={() => setQuiz(false)} top={t?.notes?.[0]} label={g.label} /></Suspense>, root)}
  </div>;
}

// ---------- Trophées ----------
let clPalmaresSeen = false;
const CL_WAVE = [0, 40, 75, 105, 130, 150, 165];
function ClTrophees() {
  const g = useGame();
  const { stage, players, R } = g;
  const { toast } = useFeedback();
  const [wave] = useState(() => stage >= 3 && !clPalmaresSeen);
  useEffect(() => { if (stage >= 3) clPalmaresSeen = true; }, [stage]);
  const T = trophies(players, stage, R, g.label);
  const stateOf = (t) => (!t.ready ? 'locked' : !t.winners.length ? 'empty' : t.final ? 'won' : 'provisional');
  const everyone = stage >= 3 && players.length > 1 && players.every((p) => T.some((t) => t.winnerIds.includes(p.id)));
  const mineT = T.filter((t) => stateOf(t) === 'won' && t.winnerIds.includes(g.uid));
  const sharePalmares = async () => {
    const txt = 'Miss Pronos 2027 · ' + g.scopeName + '\n' + T.filter((t) => t.winners.length).map((t) => '• ' + t.title + ' : ' + t.winners.join(', ') + (t.value ? ' (' + t.value + ')' : '')).join('\n');
    const r = await share({ title: 'Palmarès Miss Pronos', text: txt });
    if (r === 'copied') toast('Palmarès copié : colle-le dans le groupe');
    if (r === 'failed') toast('Copie impossible ici', 'error');
  };
  return <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
    <div className="muted">{stage >= 3 ? (everyone ? 'Palmarès de la soirée : tout le monde repart avec un trophée.' : 'Palmarès de la soirée.') : 'Le palmarès se dévoile au couronnement. Certains trophées ont déjà un tenant provisoire.'}</div>
    {stage >= 3 && <Card tone="glow" padding={16} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Icon name="trophy" size={26} color="var(--or-300)" />
      <div className="muted" style={{ flex: 1 }}>{mineT.length ? <>Tu repars avec <b style={{ color: 'var(--or-300)' }}>{mineT.map((t) => t.title).join(' et ')}</b>.</> : 'Pas de trophée pour toi cette fois.'}</div>
    </Card>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
      {T.map((t, i) => <div key={t.id} className={wave ? 'mp-rise' : undefined} style={wave ? { position: 'relative', animationDelay: CL_WAVE[i] + 'ms', display: 'grid' } : { position: 'relative', display: 'grid' }}>
        {wave && t.winnerIds.includes(g.uid) && stateOf(t) === 'won' && <GoldBurst count={16} spread={90} x="30px" y="34px" delay={CL_WAVE[i] + 380} />}
        <Trophy icon={t.icon} title={t.title} rule={t.rule} winners={t.winners} value={t.value} state={stateOf(t)} highlight={t.winnerIds.includes(g.uid) && stateOf(t) !== 'locked'} emptyLabel={t.empty}
          lockedLabel={t.id === 'severe' || t.id === 'coeur' ? 'Dès les premières notes' : t.id === 'poker' || t.id === 'fidele' ? 'À l’annonce du Top 12' : 'Se dévoile au couronnement'} />
      </div>)}
    </div>
    {stage >= 3 && <Button block icon="share-network" onClick={sharePalmares}>Partager le palmarès</Button>}
  </div>;
}

// ---------- Fiches ----------
function ClPlayer({ id }) {
  const g = useGame();
  const { stage, players, R } = g;
  const table = standings(players, Math.max(stage, 0), R);
  const p = table.find((x) => x.id === id), me = table.find((x) => x.me);
  if (!p) return <div className="muted">Ce joueur a quitté le groupe.</div>;
  const L = lines(p, stage, R);
  const sec = (t) => <div style={{ font: 'var(--text-eyebrow)', letterSpacing: 'var(--ls-eyebrow)', textTransform: 'uppercase', color: 'var(--text-gold)', margin: '20px 0 8px' }}>{t}</div>;
  const labels = ['Miss France', '1re dauphine', '2e dauphine'];
  const top3 = (pl, title) => <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div className="faint">{title}</div>
    {labels.map((l, i) => { const mid = pl.prono.top3[i]; const ok = stage >= 3 && mid && R.podium[i] === mid; return <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
      {mid ? <ClFace id={mid} size={34} /> : <span style={{ width: 34, height: 34, borderRadius: 10, border: '1px dashed rgba(247,241,230,.2)', flexShrink: 0 }} />}
      <div style={{ minWidth: 0 }}><div style={{ font: '600 10px/1.2 var(--font-ui)', letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-on-dark-3)' }}>{l}</div><div style={{ font: '600 12px/1.25 var(--font-ui)', color: ok ? 'var(--or-300)' : 'var(--text-on-dark)' }}>{mid ? g.byId[mid].region : '—'}{stage >= 3 && mid ? (ok ? ' ✓' : ' ✗') : ''}</div></div>
    </div>; })}
  </div>;
  const common = p.prono.top12.filter((x) => me.prono.top12.includes(x)).length;
  const onlyHim = p.prono.top12.filter((x) => !me.prono.top12.includes(x));
  return <div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Avatar name={p.name} src={p.avatar} size={54} crown={stage >= 1 && p.rank === 1} ring={p.me} />
      <div style={{ minWidth: 0 }}>
        <div style={{ font: '500 26px/1.1 var(--font-display)', overflowWrap: 'anywhere' }}>{p.name}{p.me ? ' · toi' : ''}</div>
        <div className="muted" style={{ marginTop: 4 }}>{stage >= 1 ? ordinal(p.rank) + ' sur ' + table.length + ' · ' + pts(p.total) : 'Pas encore de points'}{stage < 3 ? ' · encore ' + p.left + ' possibles' : ''}</div>
      </div>
    </div>
    {sec('Détail des points')}
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {L.map((l) => <div key={l.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--line-dark)' }}>
        <Icon name={l.done ? (l.pts ? 'check-circle' : 'minus-circle') : 'clock'} weight={l.done && l.pts ? 'fill' : 'regular'} size={18} color={l.done && l.pts ? 'var(--or-300)' : 'var(--text-on-dark-3)'} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: '600 14px/1.2 var(--font-ui)' }}>{l.label}</div>
          <div className="faint" style={{ marginTop: 2 }}>{!p.me && stage < 0 ? 'masqué jusqu’à la fermeture' : l.detail}{!l.done ? ' · ' + ROUNDS[l.round].toLowerCase().replace('annonce du', 'à l’annonce du').replace(/^couronnement/, 'au couronnement') : ''}</div>
        </div>
        <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
          {l.done ? <span style={{ font: '700 15px/1 var(--font-ui)', color: l.pts ? 'var(--or-300)' : 'var(--text-on-dark-3)' }}>+{l.pts}</span> : <span className="faint">jusqu’à +{l.left}</span>}
          <span style={{ display: 'block', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)', marginTop: 3 }}>/ {l.max}</span>
        </span>
      </div>)}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', font: '600 14px/1 var(--font-ui)', color: 'var(--text-on-dark-2)' }}><span>Avant le show</span><span>{pts(p.avant)} / {PRONO_MAX}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', font: '600 14px/1 var(--font-ui)', color: 'var(--text-on-dark-2)' }}><span>Pendant le show</span><span>{pts(p.pendant)} / {LIVE_MAX}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', font: '700 15px/1 var(--font-ui)' }}><span>Total</span><span style={{ color: 'var(--or-300)' }}>{pts(p.total)} / {MAX}</span></div>
    </div>
    {p.me ? <>
      {sec('Ton carton d’invitation')}
      {p.prono.top3[0]
        ? <BoardingPass title="Prono · Miss France" to="MF27" pick={g.label(p.prono.top3[0])} points={BAREME.prono.mf} code={p.prono.top3[0].slice(0, 3).toUpperCase() + '-' + String(g.byId[p.prono.top3[0]].number).padStart(2, '0')} gate="A1" passenger={g.myName}
            status={stage >= 3 ? (p.prono.top3[0] === R.podium[0] ? 'won' : 'lost') : stage >= 0 ? 'locked' : 'open'} />
        : <div className="muted">Pas encore de Miss France choisie.</div>}
      {stage < 0 && <div style={{ marginTop: 12 }}><Button block variant="secondary" icon="envelope-simple" onClick={() => goTab('/pronos')}>Modifier mes pronos</Button></div>}
    </> : stage >= 0 ? <>
      {sec('Face à toi')}
      <div className="muted" style={{ marginBottom: 12 }}>
        {common} Miss en commun dans vos Top 12 d’avant-show.{onlyHim.length ? ' Les siennes en plus : ' + onlyHim.slice(0, 3).map((x) => g.byId[x].region).join(', ') + (onlyHim.length > 3 ? ' et ' + (onlyHim.length - 3) + ' autre' + (onlyHim.length > 4 ? 's' : '') : '') + '.' : ''}
      </div>
      <div style={{ display: 'flex', gap: 14 }}>{top3(p, 'Son Top 3')}{top3(me, 'Ton Top 3')}</div>
    </> : <>
      {sec('Son invitation')}
      <div className="muted">Top 12 : {p.now.top12}/12 · Top 3 : {p.now.top3}/3. Ses choix se dévoilent à la fermeture des pronos.</div>
    </>}
  </div>;
}

function ClBareme() {
  const B = BAREME;
  const sec = (t) => <div style={{ font: 'var(--text-eyebrow)', letterSpacing: 'var(--ls-eyebrow)', textTransform: 'uppercase', color: 'var(--text-gold)', margin: '18px 0 6px' }}>{t}</div>;
  const line = (a, b, c) => <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--line-dark)' }}><span style={{ flex: 1, font: 'var(--text-small)', color: 'var(--text-on-dark)' }}>{a}</span><span style={{ font: '700 14px/1 var(--font-ui)', color: 'var(--or-300)', whiteSpace: 'nowrap' }}>{b}</span><span style={{ width: 52, textAlign: 'right', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{c}</span></div>;
  return <div>
    <div style={{ font: '500 26px/1.1 var(--font-display)' }}>Comment on compte</div>
    <div className="muted" style={{ marginTop: 6 }}>{MAX} pts en jeu par soirée : {PRONO_MAX} avant le show (30 %), {LIVE_MAX} pendant (70 %). Le classement se lit en combiné, avant ou pendant. Les notes et les duels ne rapportent rien : ils t’aident à choisir.</div>
    {sec('Avant le show · ' + PRONO_MAX + ' pts · pronos, fermés au début de la cérémonie')}
    {line('Top 12 : chaque Miss trouvée', '+' + B.prono.top12, MAXES.p12 + ' max')}
    {line('Miss France trouvée', '+' + B.prono.mf, '')}
    {line('1re et 2e dauphine à la bonne place', '+' + B.prono.dauphine + ' chacune', MAXES.p3 + ' max')}
    {sec('Pendant le show · ' + LIVE_MAX + ' pts · revotes')}
    {line('Top 12 : chaque Miss trouvée', '+' + B.live.top12, MAXES.l12 + ' max')}
    {line('Top 5 : chaque finaliste trouvée', '+' + B.live.top5, MAXES.l5 + ' max')}
    {line('Podium : Miss France', '+' + B.live.mf, '')}
    {line('Podium : chaque dauphine au bon rang', '+' + B.live.rang, MAXES.pod + ' max')}
    {sec('Quand tombent les points')}
    <div className="muted" style={{ lineHeight: 1.5 }}>Annonce du Top 12 : prono et revote du Top 12 ({AT_STAKE[1]} pts). Annonce du Top 5 : revote du Top 5 ({AT_STAKE[2]} pts). Couronnement : prono Top 3 et podium du live ({AT_STAKE[3]} pts).</div>
    {sec('En cas d’égalité')}
    <div className="muted" style={{ lineHeight: 1.5 }}>1. avoir trouvé Miss France dès l’avant-show ; 2. le plus de Miss du Top 12 trouvées en prono ; 3. le plus de places exactes sur le podium du live. Sinon, ex aequo.</div>
  </div>;
}

// Admins : renommer le groupe (visible partout : accueil, classement, palmarès partagé).
function ClRename() {
  const g = useGame();
  const { toast } = useFeedback();
  const box = useRef(null);
  const [name, setName] = useState(g.groupName);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const v = name.trim();
    if (v.length < 2 || v.length > 40) return toast('Le nom du groupe fait entre 2 et 40 caractères.', 'error');
    setBusy(true);
    try {
      await g.updateShow({ group_name: v });
      toast('Groupe renommé : « ' + v + ' »');
      box.current?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]')?.click();
    } catch (err) { toast(explain(err), 'error'); setBusy(false); }
  };
  return <form ref={box} onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
    <div style={{ font: '500 26px/1.15 var(--font-display)' }}>Renommer le groupe</div>
    <TextField label="Nom du groupe" name="group" autoComplete="off" value={name} onChange={setName} hint="Visible par tous les joueurs." />
    <Button type="submit" block icon="check" disabled={busy || name.trim() === g.groupName}>{busy ? 'Un instant…' : 'Enregistrer'}</Button>
  </form>;
}
