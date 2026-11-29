// Duel de Miss : hors concours, pour aider à choisir. Chaque duel affine un classement Elo, enregistré sur le compte.
import { useState } from 'react';
import { TopBar, DuelArena, ProgressBar, Button, SegmentedControl, MissPortrait } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { goTab } from '../lib/nav.js';
import { Screen } from '../components/shared.jsx';
import { eloUpdate, nextPair } from '../game.js';
import { useFeedback } from '../components/feedback.jsx';

const GOAL = 30;

export function Duel() {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const ids = g.candidates.map((m) => m.id);
  const duels = g.mine.duels;
  const [view, setView] = useState('duel');
  const [pair, setPair] = useState(() => nextPair(ids, duels.counts || {}));
  const ranking = g.candidates.map((m) => ({ m, r: (duels.ratings || {})[m.id] ?? 1500 })).sort((a, b) => b.r - a.r || a.m.number - b.m.number);

  const onPick = (w, l) => {
    g.setDuels((d) => {
      const counts = { ...d.counts, [w.id]: (d.counts[w.id] || 0) + 1, [l.id]: (d.counts[l.id] || 0) + 1 };
      setPair(nextPair(ids, counts));
      return { n: d.n + 1, ratings: eloUpdate(d.ratings || {}, w.id, l.id), counts };
    });
  };
  // Repartir de zéro : les duels et le classement qu'ils construisent. Les pronos ne bougent pas.
  const resetDuels = async () => {
    const ok = await confirm({ title: 'Recommencer tes duels ?', body: 'Tes ' + duels.n + ' duel' + (duels.n > 1 ? 's' : '') + ' et ton classement seront effacés. Tes pronos ne bougent pas.', confirmLabel: 'Tout effacer', danger: true });
    if (!ok) return;
    g.setDuels(() => ({ n: 0, ratings: {}, counts: {} }));
    setPair(nextPair(ids, {}));
    setView('duel');
    toast('Duels remis à zéro');
  };
  const fill = async () => {
    const top12 = ranking.slice(0, 12).map((x) => x.m.id);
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
        {ranking.slice(0, 12).map(({ m }, i) => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 10px 6px 6px', borderRadius: 'var(--r-md)', background: i < 5 ? 'rgba(201,165,90,.08)' : 'transparent', border: '1px solid var(--line-dark)' }}>
            <MissPortrait miss={m} width={44} showSash={false} />
            <div style={{ flex: 1 }}><div style={{ font: '500 17px/1.1 var(--font-display)', textWrap: 'balance' }}>{g.label(m.id)}</div><div className="faint">{m.name}</div></div>
            <span style={{ font: '600 20px/1 var(--font-display)', color: i < 5 ? 'var(--or-400)' : 'var(--text-on-dark-3)' }}>{i + 1}</span>
          </div>
        ))}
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
