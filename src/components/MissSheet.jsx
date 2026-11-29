// Fiche d'une Miss, en panneau du bas : portrait officiel, infos, et ce qu'elle représente pour toi et pour le groupe.
// S'ouvre de partout avec useMissSheet()(id). Le panneau pose sa propre entrée d'historique : le geste retour le referme.
import { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet, MissPortrait, Badge, Button, Icon, missLabel } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { useFeedback } from './feedback.jsx';
import { fr1, ordinal } from './shared.jsx';
import { status, favorites, PODIUM_LABELS, TOP3_LABELS } from '../game.js';
import { duelRanking, duelWhy } from '../game-duel.js';

const Ctx = createContext(() => {});
export const useMissSheet = () => useContext(Ctx);

export function MissSheetProvider({ children }) {
  const [id, setId] = useState(null);
  const open = useCallback((missId) => setId(missId), []);
  const root = typeof document !== 'undefined' ? document.getElementById('root') : null;
  return (
    <Ctx.Provider value={open}>
      {children}
      {root && id && createPortal(<MissSheet id={id} onClose={() => setId(null)} />, root)}
    </Ctx.Provider>
  );
}

/** Une ligne « Pour toi » ou « Le groupe » : icône, intitulé, valeur. */
function Fact({ icon, label, children, gold }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '11px 0', borderTop: '1px solid var(--line-dark)' }}>
      <span style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: gold ? 'rgba(201,165,90,.14)' : 'rgba(247,241,230,.05)', color: gold ? 'var(--or-300)' : 'var(--text-on-dark-2)' }}><Icon name={icon} size={17} /></span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="faint" style={{ font: 'var(--text-eyebrow)', letterSpacing: '.12em', textTransform: 'uppercase' }}>{label}</div>
        <div style={{ marginTop: 3, font: '500 15px/1.35 var(--font-ui)', color: gold ? 'var(--or-300)' : 'var(--text-on-dark-1)', textWrap: 'pretty' }}>{children}</div>
      </div>
    </div>
  );
}

function MissSheet({ id, onClose }) {
  const g = useGame();
  const { toast } = useFeedback();
  const m = g.byId[id];
  if (!m) return null;
  const { stage, R, mine, players } = g;
  const st = status(id, stage, R);

  // Pour toi : prono d'avant-show, revotes du live, duels, notes.
  const in12 = mine.prono.top12.includes(id);
  const t3 = mine.prono.top3.indexOf(id);
  const prono = t3 >= 0 ? TOP3_LABELS[t3] + ' dans ton Top 3' : in12 ? 'Dans ton Top 12' : 'Pas dans ton Top 12';
  const liveTop12 = mine.live.top12 ?? mine.prono.top12;
  const pod = mine.live.podium.indexOf(id);
  const live = stage >= 2 && pod >= 0 ? 'Ton podium : ' + PODIUM_LABELS[pod]
    : stage >= 1 && mine.live.top5.includes(id) ? 'Dans ton Top 5 du live'
    : stage >= 0 && liveTop12.includes(id) ? 'Dans ton Top 12 revoté' : null;
  const duel = duelRanking(g.candidates, mine.duels).find((x) => x.id === id);
  const myAvg = g.myAvg(id);

  // Le groupe : jury de la soirée, et ses pronos une fois fermés (avant, personne ne voit ceux des autres).
  const jury = g.groupNote(id), jurors = g.groupJurors(id);
  const fav = stage >= 0 ? favorites(players, g.candidates).find((x) => x.id === id) : null;

  const full = mine.prono.top12.length >= 12;
  const toggle = () => {
    g.setProno((p) => ({ top12: in12 ? p.top12.filter((x) => x !== id) : [...p.top12, id], top3: in12 ? p.top3.map((x) => (x === id ? null : x)) : p.top3 }));
    toast(in12 ? missLabel(m) + ' retirée de ton Top 12' : missLabel(m) + ' ajoutée à ton Top 12');
  };

  return (
    <Sheet label={missLabel(m)} onClose={onClose} maxHeight="92%">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingBottom: 4 }}>
        <MissPortrait miss={m} width={232} showSash={false} status={st?.tone === 'out' ? 'out' : undefined} />
        <div style={{ font: 'var(--text-mono)', letterSpacing: 'var(--ls-mono)', color: 'var(--or-300)', marginTop: 16 }}>N°{String(m.number).padStart(2, '0')}</div>
        <div style={{ font: '500 30px/1.1 var(--font-display)', margin: '6px 0 4px', textWrap: 'balance' }}>{missLabel(m)}</div>
        <div style={{ font: '600 17px/1.3 var(--font-ui)' }}>{m.name}</div>
        <div className="muted" style={{ marginTop: 4 }}>{[m.age && m.age + ' ans', m.ville].filter(Boolean).join(' · ')}</div>
        {st && <div style={{ marginTop: 12 }}><Badge tone={st.tone === 'gold' ? 'gold' : 'neutral'}>{st.label}</Badge></div>}
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ font: '500 20px/1.2 var(--font-display)', marginBottom: 6 }}>Pour toi</div>
        <Fact icon="envelope-simple" label="Ton prono" gold={in12}>{prono}</Fact>
        {live && <Fact icon="broadcast" label="Ton live" gold>{live}</Fact>}
        <Fact icon="cards" label="Tes duels">{duel.seen ? ordinal(duel.rank).replace('1er', '1re') + ' sur ' + g.candidates.length + ' · ' + duelWhy(duel) : 'Pas encore vue en duel'}</Fact>
        {myAvg != null && <Fact icon="crown-simple" label="Ta note">{fr1(myAvg)} couronne{myAvg >= 2 ? 's' : ''} sur 5</Fact>}
      </div>

      {(jury != null || fav) && <div style={{ marginTop: 18 }}>
        <div style={{ font: '500 20px/1.2 var(--font-display)', marginBottom: 6 }}>Le groupe</div>
        {fav && <Fact icon="users-three" label="Pronos du groupe">Dans {fav.top12} Top 12 sur {players.length}{fav.mf ? ' · Miss France pour ' + fav.mf : ''}</Fact>}
        {jury != null && <Fact icon="gavel" label="Jury du groupe">{fr1(jury)} couronne{jury >= 2 ? 's' : ''} sur 5 · {jurors} juré{jurors > 1 ? 's' : ''}</Fact>}
      </div>}

      {g.pronoOpen && <div style={{ marginTop: 20 }}>
        <Button block variant={in12 ? 'secondary' : 'primary'} icon={in12 ? 'minus-circle' : 'plus-circle'} disabled={!in12 && full} onClick={toggle}>{in12 ? 'Retirer de mon Top 12' : 'Ajouter à mon Top 12'}</Button>
        {!in12 && full && <div className="faint center" style={{ marginTop: 8 }}>Ton Top 12 est complet : retire une Miss pour faire de la place.</div>}
      </div>}
    </Sheet>
  );
}
