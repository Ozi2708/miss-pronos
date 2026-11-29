// Duel de Miss : hors concours, pour aider à choisir. Chaque duel affine un classement Elo, enregistré sur le compte.
import { useState } from 'react';
import { TopBar, DuelArena, ProgressBar, Button, SegmentedControl, MissPortrait, Card, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { goTab } from '../lib/nav.js';
import { Screen, Tap } from '../components/shared.jsx';
import { nextPair } from '../game.js';
import { playDuel, duelRanking, duelWhy, emptyDuels } from '../game-duel.js';
import { useFeedback } from '../components/feedback.jsx';
import { useMissSheet } from '../components/MissSheet.jsx';

const GOAL = 30;

export function Duel() {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const ids = g.candidates.map((m) => m.id);
  const duels = g.mine.duels;
  const [view, setView] = useState('duel');
  const [pair, setPair] = useState(() => nextPair(ids, duels.counts || {}));
  const [all, setAll] = useState(false);
  const [last, setLast] = useState(null); // le dernier duel de la séance, pour montrer le calcul sur un vrai exemple
  const openMiss = useMissSheet();
  const ranking = duelRanking(g.candidates, duels);

  const onPick = (w, l) => {
    g.setDuels((d) => {
      const next = playDuel(d, w.id, l.id);
      setPair(nextPair(ids, next.counts));
      setLast({ w: w.id, l: l.id, gain: Math.round(next.ratings[w.id] - (d.ratings?.[w.id] ?? 1500)) });
      return next;
    });
  };
  // Repartir de zéro : les duels et le classement qu'ils construisent. Les pronos ne bougent pas.
  const resetDuels = async () => {
    const ok = await confirm({ title: 'Recommencer tes duels ?', body: 'Tes ' + duels.n + ' duel' + (duels.n > 1 ? 's' : '') + ' et ton classement seront effacés. Tes pronos ne bougent pas.', confirmLabel: 'Tout effacer', danger: true });
    if (!ok) return;
    g.setDuels(() => emptyDuels());
    setLast(null);
    setPair(nextPair(ids, {}));
    setView('duel');
    toast('Duels remis à zéro');
  };
  const fill = async () => {
    const top12 = ranking.slice(0, 12).map((x) => x.id);
    const hasPicks = g.mine.prono.top12.length > 0;
    if (hasPicks && !(await confirm({ title: 'Remplacer ton Top 12 ?', body: 'Tes 12 Miss et ton Top 3 seront remplacés par ce classement. Tu pourras encore tout modifier jusqu’à la fermeture.', confirmLabel: 'Remplacer' }))) return;
    g.setProno(() => ({ top12, top3: top12.slice(0, 3) }));
    toast('Top 12 et Top 3 remplis d’après tes duels');
    goTab('/pronos');
  };

  return (
    <Screen label="Duel de Miss">
      <TopBar eyebrow="Hors concours · pour t’aider" title="Duel de Miss" />
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 18 }}><SegmentedControl value={view} onChange={setView} options={[{ value: 'duel', label: 'Duel' }, { value: 'rank', label: 'Mon classement' }]} /></div>
      {view === 'duel' ? <div className="pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <div style={{ font: '500 24px/1.15 var(--font-display)', textAlign: 'center' }}>Laquelle préfères-tu&nbsp;?</div>
        <DuelArena left={g.byId[pair[0]]} right={g.byId[pair[1]]} onPick={onPick} round={duels.n + 1} width={350} />
        <div style={{ width: '100%' }}><ProgressBar value={Math.min(duels.n, GOAL)} max={GOAL} label="Fiabilité de ton classement" valueLabel={duels.n + ' duel' + (duels.n > 1 ? 's' : '')} tone="poudre" /></div>
        <Button variant="ghost" size="sm" icon="arrows-clockwise" onClick={() => setPair(nextPair(ids, duels.counts || {}))}>Passer ce duel</Button>
        {duels.n > 0 && <Button variant="ghost" size="sm" icon="arrow-counter-clockwise" onClick={resetDuels}>Recommencer mes duels</Button>}
      </div> : <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {duels.n === 0 && <div className="muted" style={{ marginBottom: 6 }}>Fais quelques duels : ton classement se construit au fil de tes choix.</div>}
        <DuelHow last={last} label={g.label} />
        {(all ? ranking : ranking.slice(0, 12)).map((x) => (
          <Tap key={x.id} onClick={() => openMiss(x.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 64, padding: '6px 12px 6px 6px', borderRadius: 'var(--r-md)', background: x.rank <= 5 ? 'rgba(201,165,90,.08)' : 'transparent', border: '1px solid var(--line-dark)' }}>
            <MissPortrait miss={x.m} width={44} showSash={false} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: '500 17px/1.1 var(--font-display)', textWrap: 'balance' }}>{g.label(x.id)}</div>
              <div className="faint" style={{ marginTop: 2 }}>{x.m.name}</div>
              <div style={{ marginTop: 4, font: '500 12px/1.3 var(--font-ui)', color: x.seen ? 'var(--text-on-dark-2)' : 'var(--text-on-dark-3)', fontVariantNumeric: 'tabular-nums' }}>{duelWhy(x)}</div>
            </div>
            <span style={{ font: '600 20px/1 var(--font-display)', color: x.rank <= 5 ? 'var(--or-400)' : 'var(--text-on-dark-3)' }}>{x.rank}</span>
          </Tap>
        ))}
        <Button variant="ghost" size="sm" icon={all ? 'caret-up' : 'caret-down'} onClick={() => setAll((a) => !a)}>{all ? 'Voir seulement le Top 12' : 'Voir les ' + ranking.length + ' Miss'}</Button>
        <div style={{ marginTop: 10 }}>
          {g.pronoOpen
            ? <Button block icon="magic-wand" disabled={duels.n < 5} onClick={fill}>Remplir mon Top 12 avec ce classement</Button>
            : <div className="faint center">Les pronos sont fermés : ce classement reste pour le plaisir.</div>}
          {g.pronoOpen && duels.n < 5 && <div className="faint center" style={{ marginTop: 8 }}>Encore {5 - duels.n} duel{5 - duels.n > 1 ? 's' : ''} avant de pouvoir remplir ton Top 12.</div>}
          {duels.n > 0 && <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}><Button variant="ghost" size="sm" icon="arrow-counter-clockwise" onClick={resetDuels}>Recommencer mes duels</Button></div>}
        </div>
      </div>}
    </Screen>
  );
}

// Comment le classement est calculé, en clair, avec le dernier duel comme exemple chiffré.
function DuelHow({ last, label }) {
  return (
    <Card padding={16} style={{ marginBottom: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Icon name="scales" size={18} color="var(--or-300)" />
        <div style={{ font: '500 18px/1.2 var(--font-display)' }}>Comment je les classe</div>
      </div>
      <div className="muted" style={{ display: 'flex', flexDirection: 'column', gap: 6, textWrap: 'pretty' }}>
        <div>Chaque Miss part à 1&nbsp;500&nbsp;points. À chaque duel, celle que tu choisis prend des points à l’autre, jusqu’à 32.</div>
        <div>Battre une Miss bien classée rapporte beaucoup, battre une Miss en bas du classement presque rien : c’est la méthode Elo, celle des échecs.</div>
        <div>Les Miss sont rangées par points. À égalité, par numéro.</div>
      </div>
      {last && <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line-dark)', font: '500 13px/1.4 var(--font-ui)', color: 'var(--or-300)', textWrap: 'pretty' }}>
        Ton dernier duel : {label(last.w)} bat {label(last.l)}, +{last.gain}&nbsp;pts pour elle, −{last.gain}&nbsp;pts pour l’autre.
      </div>}
    </Card>
  );
}
