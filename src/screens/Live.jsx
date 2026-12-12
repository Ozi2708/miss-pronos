// Live : tenir toute la soirée. Deux usages, du début à la fin :
// 1) analyser chaque Miss quand elle passe (notes par critère, mon jury, moyenne du groupe) ;
// 2) revoter à chaque étape : Top 12, puis Top 5 parmi les 12, puis podium parmi les 5. Chaque vote ferme à l'annonce.
// La régie fait avancer les étapes ; l'annonce arrive en direct sur tous les téléphones.
// Dès que l'annonce commence, la régie ferme les votes : le revote en cours se verrouille partout, les notes restent possibles.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TopBar, PointsPill, IconButton, StageRail, RevoteCard, MissPortrait, MissTile, RankSlot, Button, Icon, Scorecard, Sheet, Shine, GoldBurst, Card, Countdown } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { back, goTab, navigate } from '../lib/nav.js';
import { Screen, Eyebrow, SavedLine, fr1, ordinal, showDate } from '../components/shared.jsx';
import { Badge } from '../ds/index.js';
import { STAGES, BAREME, PODIUM_LABELS, standings, score, lines, hitsIn } from '../game.js';

const PTS = BAREME.live;
// L'annonce déjà fêtée sur ce téléphone : revenir sur l'onglet ne rejoue rien.
const SEEN = 'mp-live-vu';
const seenStage = () => { try { return Number(localStorage.getItem(SEEN) ?? -1); } catch { return -1; } };

export function Live({ pick }) {
  const g = useGame();
  const { mine, R, byId, label, players } = g;
  const stage = g.stage;
  const s = Math.max(0, stage);
  const closed = g.votesClosed;
  const live = { top12: mine.live.top12 ?? mine.prono.top12, top5: mine.live.top5, podium: mine.live.podium };
  const [slot, setSlot] = useState(null);
  const [rating, setRating] = useState(null);
  // fresh : l'annonce qui vient de tomber (célébrée une fois par téléphone).
  const [fresh, setFresh] = useState(() => (stage >= 1 && seenStage() < stage ? stage : null));
  const lastStage = useRef(stage);
  useEffect(() => {
    if (stage !== lastStage.current) { if (stage > lastStage.current && stage >= 1) setFresh(stage); lastStage.current = stage; setSlot(null); }
    try { if (stage >= 1) localStorage.setItem(SEEN, String(stage)); } catch { /* rien */ }
  }, [stage]);
  useEffect(() => { if (closed) setSlot(null); }, [closed]);

  const avg = g.myAvg;
  const byNotes = (ids) => ids.slice().sort((a, b) => (avg(b) || 0) - (avg(a) || 0));
  const allIds = g.candidates.map((m) => m.id);
  const pool = s === 0 ? allIds : s === 1 ? R.top12 : R.top5;
  const rated = (ids) => ids.filter((id) => avg(id) != null).length;
  const group = (field, max) => ({ done: players.filter((p) => (p.now?.[field] ?? 0) >= max).length, total: players.length });

  if (pick === 'top12' || pick === 'top5') {
    const open = (pick === 'top12' ? stage <= 0 : stage === 1) && !closed;
    if (!open) return <PickClosed announcing={closed} />;
    return <LivePick field={pick} max={pick === 'top12' ? 12 : 5} from={pick === 'top12' ? allIds : R.top12} chosen={live[pick]} />;
  }

  const me = standings(players, s, R).find((x) => x.me);
  const before = s >= 1 ? score(me, s - 1, R).total : 0;
  const pron12 = hitsIn(mine.prono.top12, R.top12);
  const p3 = lines(me, 3, R)[3];
  const hits12 = hitsIn(live.top12, R.top12), hits5 = hitsIn(live.top5, R.top5);
  const exact = live.podium.filter((id, i) => id && R.podium[i] === id).length;
  const podiumPts = (live.podium[0] && live.podium[0] === R.podium[0] ? PTS.mf : 0) + live.podium.slice(1).filter((id, i) => id && R.podium[i + 1] === id).length * PTS.rang;
  const strip = (ids, w = 44) => <div className="scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>{ids.length ? ids.map((id) => <MissPortrait key={id} miss={byId[id]} width={w} />) : <span className="faint">Aucune Miss choisie pour l’instant.</span>}</div>;
  const when = showDate(g.show?.locks_at);
  const setPodiumAt = (i, id) => g.setLive('podium', (p) => { const n = p.map((x) => (x === id ? null : x)); n[i] = id; return n; });

  return (
    <Screen label="Live">
      <TopBar eyebrow={stage < 0 ? 'TF1 · ' + when.day + ' · ' + when.time : stage < 3 ? 'En direct · TF1' : 'Soirée terminée'} title="Live" right={(s >= 1 || g.isAdmin) ? <>{s >= 1 && <PointsPill points={me.total} delta={me.total - before || null} />}{g.isAdmin && <IconButton icon="sliders-horizontal" label="Régie de la soirée" size={48} onClick={() => navigate('/regie')} />}</> : null} />
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 16 }}><StageRail stages={STAGES} current={stage < 0 ? -1 : stage} /></div>
      {closed && <VotesClosed />}
      {g.onStage.length > 0 && <div style={{ marginBottom: 14 }}><OnStageStrip open={setRating} /></div>}

      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {stage < 0 && <Card tone="glow">
          <Eyebrow>Avant le show</Eyebrow>
          <div style={{ font: '500 24px/1.15 var(--font-display)', margin: '8px 0 6px' }}>Le direct démarre {when.day.toLowerCase()} à {when.time}</div>
          <div className="muted" style={{ marginBottom: 14 }}>Pendant le show : tu notes chaque Miss quand elle passe, puis tu revotes ton Top 12, ton Top 5 et ton podium avant chaque annonce. Tu peux déjà repérer les visages ci-dessous.</div>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Countdown target={g.show.locks_at} size={34} /></div>
        </Card>}

        {stage === 0 && <RevoteCard status={closed ? 'locked' : 'open'} eyebrow="Avant l’annonce" title="Ton Top 12, dernière chance" hint={closed ? 'Ton Top 12 est figé : place à l’annonce. Ton prono d’avant-show reste acquis.' : 'Ton prono d’avant-show reste acquis. Ajoute des Miss au fil des passages, depuis leur fiche ou ici : chaque ajout est enregistré.'}
          points={'+' + PTS.top12 + ' pts / Miss'} count={live.top12.length} max={12} closes={closed ? 'Fermé · annonce en cours' : 'Ferme à l’annonce du Top 12'} group={group('live12', 12)}
          saved={g.saving['live:top12'] === 'saved' ? 'Enregistré' : null} editLabel="Ajouter ou retirer des Miss" onEdit={() => navigate('/live/top12')}
          onSuggest={rated(allIds) >= 12 ? () => g.setLive('top12', byNotes(allIds).slice(0, 12)) : undefined}>
          {strip(live.top12)}
        </RevoteCard>}

        {stage >= 1 && <div className={fresh === 1 ? 'mp-rise' : undefined}><Shine play={fresh === 1} playKey="t12" delay={420}><RevoteCard celebrate={fresh === 1} status="revealed" eyebrow="Annonce du Top 12" title="Le Top 12 est tombé"
          hint={'Revote : ' + hits12 + ' Miss sur 12. Ton prono d’avant-show en avait ' + pron12 + ' : +' + pron12 * BAREME.prono.top12 + ' pts de plus.'} result={{ hits: hits12, max: 12, gained: hits12 * PTS.top12 }}>
          {stage === 1 && strip(R.top12)}
        </RevoteCard></Shine></div>}

        {stage === 1 && <div className={fresh === 1 ? 'mp-rise' : undefined} style={{ animationDelay: '70ms' }}><RevoteCard status={closed ? 'locked' : 'open'} eyebrow="Parmi les 12" title="Ton Top 5" hint={closed ? 'Ton Top 5 est figé : place à l’annonce.' : 'Les 12 repassent sur scène : note-les, puis choisis tes 5 finalistes.'}
          points={'+' + PTS.top5 + ' pts / Miss'} count={live.top5.length} max={5} closes={closed ? 'Fermé · annonce en cours' : 'Ferme à l’annonce du Top 5'} group={group('live5', 5)}
          saved={g.saving['live:top5'] === 'saved' ? 'Enregistré' : null} editLabel="Ajouter ou retirer des Miss" onEdit={() => navigate('/live/top5')}
          onSuggest={rated(R.top12) >= 5 ? () => g.setLive('top5', byNotes(R.top12).slice(0, 5)) : undefined}>
          {strip(live.top5)}
        </RevoteCard></div>}

        {stage >= 2 && <div className={fresh === 2 ? 'mp-rise' : undefined}><Shine play={fresh === 2} playKey="t5" delay={420}><RevoteCard celebrate={fresh === 2} status="revealed" eyebrow="Annonce du Top 5" title="Les 5 finalistes" hint={'Tu en avais ' + hits5 + ' sur 5.'} result={{ hits: hits5, max: 5, gained: hits5 * PTS.top5 }}>
          {stage === 2 && strip(R.top5)}
        </RevoteCard></Shine></div>}

        {stage === 2 && <div className={fresh === 2 ? 'mp-rise' : undefined} style={{ animationDelay: '70ms' }}><RevoteCard status={closed ? 'locked' : 'open'} eyebrow="Parmi les 5" title="Ton podium" hint={closed ? 'Ton podium est figé : place au verdict.' : 'Miss France +' + PTS.mf + ' pts, +' + PTS.rang + ' par dauphine au bon rang.'}
          count={live.podium.filter(Boolean).length} max={5} closes={closed ? 'Fermé · verdict en cours' : 'Ferme avant le verdict'} saved={g.saving['live:podium'] === 'saved' ? 'Enregistré à chaque choix' : null} group={group('podium', 5)}
          onSuggest={rated(R.top5) >= 5 ? () => g.setLive('podium', byNotes(R.top5)) : undefined}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PODIUM_LABELS.map((l, i) => <RankSlot key={i} rank={i + 1} label={l} miss={live.podium[i] ? byId[live.podium[i]] : null} highlight={slot === i} onClick={closed ? undefined : () => setSlot(i)} onRemove={closed ? undefined : () => g.setLive('podium', (p) => { const n = [...p]; n[i] = null; return n; })} />)}
            {slot != null && !closed && <>
              <div style={{ font: 'var(--text-caption)', color: 'var(--text-gold)', paddingTop: 2 }}>Touche une finaliste pour « {PODIUM_LABELS[slot]} »</div>
              <div className="scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                {R.top5.filter((id) => !live.podium.includes(id)).map((id) => <MissPortrait key={id} miss={byId[id]} width={64} onClick={() => { setPodiumAt(slot, id); const next = live.podium.findIndex((x, j) => !x && j !== slot); setSlot(next >= 0 ? next : null); }} />)}
              </div>
            </>}
          </div>
        </RevoteCard></div>}

        {stage === 3 && <div className={fresh === 3 ? 'mp-rise' : undefined} style={{ position: 'relative' }}>{fresh === 3 && <GoldBurst count={26} spread={150} x="50%" y="34%" delay={180} />}<RevoteCard celebrate={fresh === 3} status="revealed" eyebrow="Couronnement" title={label(R.podium[0]) + ' est Miss France 2027'}
          hint={(live.podium[0] === R.podium[0] ? 'Tu l’avais vue gagner. ' : '') + exact + ' place' + (exact > 1 ? 's' : '') + ' exacte' + (exact > 1 ? 's' : '') + ' sur ton podium. Prono Top 3 d’avant-show : ' + p3.detail + (p3.pts ? ' (+' + p3.pts + ' pts)' : '') + '.'} result={{ hits: exact, max: 5, gained: podiumPts }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 'var(--r-md)', background: 'rgba(201,165,90,.1)', border: '1px solid var(--line-dark-strong)' }}>
            <span style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>Ta soirée · {ordinal(me.rank)} du groupe</span>
            <span style={{ font: '600 24px/1 var(--font-display)', color: 'var(--or-300)' }}>{me.total} pts</span>
          </div>
          <Button block icon="trophy" onClick={() => goTab('/classement')}>Voir le classement du groupe</Button>
        </RevoteCard></div>}
      </div>

      {stage < 3 && <LiveAnalyse pool={pool} open={setRating} />}
      {rating && createPortal(<QuickRate id={rating} stage={s} live={live} onClose={() => setRating(null)} />, document.getElementById('root'))}
    </Screen>
  );
}

function PickClosed({ announcing }) {
  return (
    <Screen label="Vote fermé">
      <TopBar title="Vote fermé" right={<Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/live')}>Retour</Button>} />
      <div className="pad muted">{announcing ? 'L’annonce a commencé : la régie a fermé les votes. Ton dernier choix enregistré compte.' : 'La régie vient de passer à l’étape suivante : ce vote est fermé.'}</div>
      <div className="pad" style={{ paddingTop: 16 }}><Button block variant="secondary" icon="arrow-left" onClick={() => back('/live')}>Revenir au Live</Button></div>
    </Screen>
  );
}

// Bandeau « votes fermés » : arrive en fondu sur tous les téléphones quand la régie ferme les votes.
function VotesClosed() {
  return (
    <div className="pad mp-fade" style={{ paddingBottom: 14 }}>
      <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 'var(--r-md)', background: 'var(--surface-1)', border: '1px solid var(--line-dark-strong)' }}>
        <Icon name="lock-simple" weight="fill" size={22} color="var(--or-300)" />
        <div style={{ minWidth: 0 }}>
          <div style={{ font: '600 16px/1.25 var(--font-ui)', color: 'var(--text-on-dark)' }}>Votes fermés · annonce en cours</div>
          <div style={{ font: 'var(--text-caption)', color: 'var(--text-on-dark-2)', marginTop: 2 }}>Ton dernier choix compte. Tu peux toujours noter les Miss.</div>
        </div>
      </div>
    </div>
  );
}

// Revote en plein écran : toutes les Miss possibles, classées selon mes notes de la soirée.
function LivePick({ field, max, from, chosen }) {
  const g = useGame();
  const [last, setLast] = useState(null);
  const byNotes = from.slice().sort((a, b) => (g.myAvg(b) || 0) - (g.myAvg(a) || 0));
  const toggle = (id) => {
    const on = chosen.includes(id);
    if (!on && chosen.length >= max) { setLast({ text: 'Complet : retire une Miss pour en ajouter une', warn: true }); return; }
    g.setLive(field, (l) => (on ? l.filter((x) => x !== id) : [...l, id]));
    setLast({ text: g.byId[id].region + (on ? ' retirée' : ' ajoutée') });
  };
  return (
    <Screen label={field === 'top12' ? 'Mon Top 12' : 'Mon Top 5'}>
      <TopBar eyebrow={field === 'top12' ? 'Revote · Top 12' : 'Revote · parmi les 12'} title={field === 'top12' ? 'Mon Top 12' : 'Mon Top 5'} right={<Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/live')}>Retour</Button>} />
      <div className="pad muted" style={{ paddingBottom: 12 }}>Classées selon tes notes de la soirée. Touche une Miss pour l’ajouter ou la retirer.</div>
      <div className="grid4 pad">
        {byNotes.map((id) => <MissTile key={id} miss={g.byId[id]} width={80} note={g.myAvg(id)} selected={chosen.includes(id)} dim={chosen.length === max && !chosen.includes(id)} onClick={() => toggle(id)} />)}
      </div>
      <div className="dock">
        {last?.warn ? <div className="mp-fade" style={{ textAlign: 'center', font: 'var(--text-caption)', color: 'var(--or-300)' }}>{last.text}</div>
          : <SavedLine state={last ? g.saving['live:' + field] : null} text={last ? last.text + ' · ' + chosen.length + '/' + max : null} idle={'Chaque choix est enregistré tout de suite · ' + chosen.length + '/' + max} />}
        <Button block variant="secondary" icon="check" onClick={() => back('/live')}>Terminé</Button>
      </div>
    </Screen>
  );
}

// Analyse en direct : retrouver la Miss en un coup d'œil (grille de visages, dans l'ordre des écharpes), puis sa fiche :
// les critères observables à cette étape et l'ajout au vote en cours.
function LiveAnalyse({ pool, open: setOpen }) {
  const g = useGame();
  const rated = pool.filter((id) => g.myAvg(id) != null).length;
  const jury = pool.map((id) => ({ id, a: g.myAvg(id) })).filter((x) => x.a != null).sort((a, b) => b.a - a.a);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 26 }}>
      <div className="pad" style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <Eyebrow>Qui est sur scène ?</Eyebrow>
        <span style={{ marginLeft: 'auto', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{rated}/{pool.length} notées</span>
      </div>
      <div className="pad muted">Repère l’écharpe à l’écran, touche son visage et note-la.</div>
      <div className="grid4 pad" style={{ paddingTop: 4 }}>
        {pool.map((id) => <MissTile key={id} miss={g.byId[id]} width={80} note={g.myAvg(id)} onClick={() => setOpen(id)} />)}
      </div>
      {jury.length > 0 && <div className="pad" style={{ paddingTop: 14 }}>
        <Eyebrow style={{ marginBottom: 10 }}>Mon jury · {jury.length} notée{jury.length > 1 ? 's' : ''}</Eyebrow>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {jury.slice(0, 5).map(({ id, a }, i) => <button type="button" key={id} onClick={() => setOpen(id)} className="mp-press-soft" style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '10px 12px', borderRadius: 'var(--r-md)', border: '1px solid var(--line-dark)', background: 'none', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
            <span style={{ width: 22, font: '600 18px/1 var(--font-display)', color: 'var(--or-400)' }}>{i + 1}</span>
            <span style={{ flex: 1, font: '500 17px/1.1 var(--font-display)', textWrap: 'balance' }}>{g.label(id)}</span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, font: '700 14px/1 var(--font-ui)', color: 'var(--or-300)' }}><Icon name="crown-simple" weight="fill" size={14} />{fr1(a)}</span>
              {g.groupNote(id) != null && <span style={{ font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>groupe {fr1(g.groupNote(id))}</span>}
            </span>
          </button>)}
        </div>
      </div>}
    </div>
  );
}

// Les Miss que la régie a mises « sur scène » : en tête, au-dessus de la grille. Seules celles qui arrivent
// pendant qu'on regarde montent en place (revenir sur l'onglet ne rejoue rien) ; celles qui sortent disparaissent net.
function OnStageStrip({ open }) {
  const g = useGame();
  // Heure d'arrivée de chaque Miss sur scène (0 = déjà là à l'ouverture) : la montée garde sa classe le temps de se jouer.
  const arrived = useRef(null);
  if (arrived.current === null) arrived.current = new Map(g.onStage.map((id) => [id, 0]));
  const now = Date.now();
  g.onStage.forEach((id) => { if (!arrived.current.has(id)) arrived.current.set(id, now); });
  [...arrived.current.keys()].forEach((id) => { if (!g.onStage.includes(id)) arrived.current.delete(id); });
  const fresh = g.onStage.filter((id) => now - arrived.current.get(id) < 600);
  if (!g.onStage.length) return null;
  return (
    <div className="pad">
      <div style={{ borderRadius: 'var(--r-lg)', padding: '14px 14px 12px', background: 'var(--surface-1)', boxShadow: 'var(--glow-live)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Badge tone="live" dot>Sur scène</Badge>
          <span className="faint" style={{ marginLeft: 'auto' }}>D’après la régie · touche pour noter</span>
        </div>
        {/* En grille (et non plus en ligne à faire défiler) : toutes les Miss sur scène se voient d'un coup d'œil. */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: '12px 8px', justifyItems: 'center' }}>
          {g.onStage.map((id) => <div key={id} className={fresh.includes(id) ? 'mp-rise' : undefined}>
            <MissTile miss={g.byId[id]} width={72} note={g.myAvg(id)} onClick={() => open(id)} />
          </div>)}
        </div>
      </div>
    </div>
  );
}

function QuickRate({ id, stage, live, onClose }) {
  const g = useGame();
  const [added, setAdded] = useState(null);
  const m = g.byId[id];
  const notes = g.mine.notes[id] || {};
  // Ajouter la Miss au vote en cours, depuis sa fiche : enregistré tout de suite. Avant le show, il n'y a pas encore de vote.
  const key = g.stage < 0 ? null : stage === 0 ? 'top12' : stage === 1 ? 'top5' : 'podium';
  const max = key === 'top12' ? 12 : 5;
  const name = key === 'top12' ? 'mon Top 12' : key === 'top5' ? 'mon Top 5' : 'mon podium';
  const list = key === 'podium' ? live.podium.filter(Boolean) : key ? live[key] : [];
  const inIt = list.includes(id), full = list.length >= max;
  const eligible = key === 'top5' ? g.R.top12.includes(id) : key === 'podium' ? g.R.top5.includes(id) : !!key;
  const toggleVote = () => {
    if (!inIt && full) return;
    if (key === 'podium') g.setLive('podium', (p) => { const n = [...p]; const i = n.indexOf(id); if (i >= 0) n[i] = null; else n[n.indexOf(null)] = id; return n; });
    else g.setLive(key, (l) => (inIt ? l.filter((x) => x !== id) : [...l, id]));
    setAdded(inIt ? 'Retirée de ' + name : 'Ajoutée à ' + name);
  };
  const group = g.groupNote(id);
  return (
    <Sheet label={'Noter ' + g.label(id)} onClose={onClose} maxHeight="92%">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Scorecard miss={m} stage={stage} segment={stage === 0 ? 'Défilés' : stage === 1 ? 'Top 12 · discours' : 'Top 5 · question finale'} scores={notes} onChange={(sc) => g.setNote(id, sc)} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0 4px', font: 'var(--text-caption)', color: 'var(--text-on-dark-3)' }}>
          <SavedLine state={g.saving['note:' + id]} text="ta note" idle="Chaque couronne est enregistrée tout de suite" />
          {group != null && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--or-300)', whiteSpace: 'nowrap' }}><Icon name="users-three" size={14} />Groupe {fr1(group)}</span>}
        </div>
        {key && eligible && g.votesClosed && <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, font: 'var(--text-caption)', color: 'var(--text-on-dark-2)' }}><Icon name="lock-simple" size={14} />Votes fermés · {inIt ? 'dans ' + name : 'pas dans ' + name}</div>}
        {key && eligible && !g.votesClosed && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Button block variant={inIt ? 'secondary' : 'primary'} icon={inIt ? 'check' : 'plus'} disabled={!inIt && full} onClick={toggleVote}>{inIt ? 'Dans ' + name + ' · retirer' : full ? name.charAt(0).toUpperCase() + name.slice(1) + ' est complet' : 'Ajouter à ' + name}</Button>
          <div key={added || 'idle'} className={added ? 'mp-fade' : undefined} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, font: 'var(--text-caption)', color: added ? 'var(--or-300)' : 'var(--text-on-dark-3)' }}>{added && <Icon name="check-circle" weight="fill" size={14} />}{added ? 'Enregistré · ' + added : list.length + '/' + max + ' dans ' + name}</div>
        </div>}
      </div>
    </Sheet>
  );
}
