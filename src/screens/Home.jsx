import { Countdown, Button, Card, ProgressBar, PointsPill, Icon, Badge, MissPortrait, Avatar, IconButton } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { goTab, navigate } from '../lib/nav.js';
import { Screen, Wordmark, Eyebrow, showDate, ordinal } from '../components/shared.jsx';
import { BilanLink } from './MissBilan.jsx';
import { MAX, STAGES, standings, isReady } from '../game.js';
import { useMissSheet } from '../components/MissSheet.jsx';
import { InstallCard } from '../components/InstallSheet.jsx';

export function Home({ openIntro, openProfile, openInstall }) {
  const g = useGame();
  const { stage, players, R, mine } = g;
  const n12 = mine.prono.top12.length, n3 = mine.prono.top3.filter(Boolean).length;
  const table = standings(players, Math.max(stage, 0), R);
  const me = table.find((x) => x.me);
  const ready = players.filter(isReady).length;
  const when = showDate(g.show?.locks_at);
  const groupLine = stage < 1
    ? ready + ' invitation' + (ready > 1 ? 's' : '') + ' complète' + (ready > 1 ? 's' : '') + ' sur ' + table.length + ' · ' + MAX + ' pts en jeu'
    : me.rank === 1
      ? 'Tu es 1er sur ' + table.length + (table.length > 1 ? (me.gapDown ? ' · ' + me.gapDown + ' pts d’avance' : ' · ex aequo') : '')
      : 'Tu es ' + ordinal(me.rank) + ' sur ' + table.length + ' · ' + (table[0].total - me.total) + ' pts du 1er';
  const strip = g.candidates.slice(19).concat(g.candidates.slice(0, 19));
  const openMiss = useMissSheet();

  return (
    <Screen label="Accueil">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px var(--gutter)' }}>
        <Wordmark />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {stage >= 1 && <PointsPill points={me.total} />}
          {g.isAdmin && <IconButton icon="sliders-horizontal" label="Régie de la soirée" size={48} onClick={() => navigate('/regie')} />}
          <button type="button" onClick={openProfile} aria-label="Mon profil" className="mp-press" style={{ width: 48, height: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
            <Avatar name={g.myName} src={g.profile?.avatar_url} size={38} ring />
          </button>
        </div>
      </div>

      <div style={{ padding: '18px var(--gutter) 6px', textAlign: 'center' }}>
        <Eyebrow>Miss France 2027 · Les Miss et la mode</Eyebrow>
        <div style={{ font: '500 40px/1.05 var(--font-display)', margin: '12px 0 6px', textWrap: 'balance' }}>{stage >= 3 ? <>Miss France est <i style={{ color: 'var(--or-300)' }}>couronnée</i></> : <>Qui sera <i style={{ color: 'var(--or-300)' }}>couronnée</i>&nbsp;?</>}</div>
        <div style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>{when.day} · {when.time} · TF1 · Arena Futuroscope</div>
        {stage < 0
          ? <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0 4px' }}><Countdown target={g.show.locks_at} size={40} /></div>
          : <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
              {stage < 3 ? <Button variant="live" icon="broadcast" onClick={() => goTab('/live')}>En direct · {STAGES[stage].label}</Button>
                : <Button icon="crown-simple" onClick={() => goTab('/live')}>{g.label(R.podium[0])}</Button>}
            </div>}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}><Button variant="secondary" size="sm" icon="play" onClick={openIntro}>Comment ça marche&nbsp;?</Button></div>
      </div>
      {stage >= 1 && <div className="pad" style={{ marginTop: 14 }}><BilanLink /></div>}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 8px 0 var(--gutter)' }}>
        <Eyebrow>Les 31 candidates</Eyebrow>
        <Button variant="ghost" size="sm" iconRight="arrow-right" onClick={() => goTab('/miss')} style={{ height: 48 }}>Tout voir</Button>
      </div>
      <div className="scroll" style={{ display: 'flex', gap: 10, padding: '4px 0 6px 20px', overflowX: 'auto' }} aria-label="Les 31 candidates">
        {strip.map((m) => <button key={m.id} type="button" onClick={() => openMiss(m.id)} aria-label={'Fiche de ' + g.label(m.id)} className="mp-press" style={{ flexShrink: 0, padding: 0, border: 'none', background: 'none', borderRadius: 'var(--r-md)', cursor: 'pointer' }}>
          <MissPortrait miss={m} size="sm" status={stage >= 1 && !R.top12.includes(m.id) ? 'out' : undefined} />
        </button>)}
        <span style={{ flex: '0 0 10px' }} />
      </div>

      <div style={{ padding: '16px var(--gutter)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {stage < 0 ? (
          <Card tone="glow">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}><Badge>Avant la cérémonie</Badge><span style={{ marginLeft: 'auto', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>Ferme à {when.time}</span></div>
            <div style={{ font: '500 24px/1.15 var(--font-display)', marginBottom: 14 }}>Prépare ton invitation</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <ProgressBar value={n12} max={12} label="Mon Top 12" valueLabel={n12 + '/12'} />
              <ProgressBar value={n3} max={3} label="Mon Top 3" valueLabel={n3 + '/3'} tone="poudre" />
            </div>
            <Button block icon="envelope-simple" onClick={() => goTab('/pronos')}>{n12 === 12 && n3 === 3 ? 'Revoir mon invitation' : n12 ? 'Continuer mes pronos' : 'Faire mes pronos'}</Button>
          </Card>
        ) : stage < 3 ? (
          <Card tone="glow" onClick={() => goTab('/live')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}><Badge tone="live" dot>En direct</Badge><span style={{ marginLeft: 'auto', font: 'var(--text-mono)', color: 'var(--text-on-dark-3)' }}>{STAGES[stage].label}</span></div>
            <div style={{ font: '500 24px/1.15 var(--font-display)', marginBottom: 6 }}>{stage === 0 ? 'Note les Miss, revote ton Top 12' : stage === 1 ? 'Le Top 12 est tombé : choisis ton Top 5' : 'Les 5 finalistes : ton podium'}</div>
            <div className="muted">{g.votesClosed ? <><Icon name="lock-simple" size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />Votes fermés : l’annonce est en cours, les résultats arrivent.</> : <>Pronos d’avant-show enregistrés{n12 < 12 ? ' (' + n12 + '/12)' : ''}. Chaque revote ferme à l’annonce suivante.</>}</div>
          </Card>
        ) : (
          <Card tone="glow" onClick={() => goTab('/classement')}>
            <div style={{ font: '500 24px/1.15 var(--font-display)', marginBottom: 6 }}>Soirée terminée</div>
            <div className="muted">Tu finis {ordinal(me.rank)} avec {me.total} pts. Le palmarès du groupe t’attend.</div>
          </Card>
        )}
        <InstallCard onGuide={openInstall} />
        {stage < 0 && <Card onClick={() => goTab('/duel')} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(235,179,194,.14)', color: 'var(--poudre-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="cards" size={26} /></div>
          <div style={{ flex: 1 }}><div style={{ font: 'var(--text-h3)' }}>Tu hésites ?</div><div style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>Fais des duels, on construit ton classement.</div></div>
          <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
        </Card>}
        <Card onClick={() => goTab('/classement')} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(201,165,90,.14)', color: 'var(--or-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="trophy" size={26} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ font: 'var(--text-h3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.scopeLabel} « {g.scopeName} »</div><div style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>{groupLine}</div></div>
          <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
        </Card>
      </div>
    </Screen>
  );
}
