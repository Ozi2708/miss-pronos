// Pronos d'avant-show, en deux étapes : 1) ton Top 12, 2) ton Top 3 parmi tes 12. Fermés au début de la cérémonie.
// Chaque ajout ou retrait est enregistré tout de suite : pas de bouton « Valider », on peut s'arrêter à tout moment.
import { useRef, useState } from 'react';
import { TopBar, SegmentedControl, MissTile, RankSlot, Button, BoardingPass, PointsPill, GoldBurst, Card, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { goTab } from '../lib/nav.js';
import { Screen, SavedLine, showDate } from '../components/shared.jsx';
import { TOP3_LABELS, standings, BAREME } from '../game.js';

export function Pronos() {
  const g = useGame();
  const { mine, byId, label, pronoOpen } = g;
  const { top12 } = mine.prono;
  const top3 = mine.prono.top3.map((id) => (id && top12.includes(id) ? id : null));
  const full = top12.length === 12;
  const [step, setStep] = useState(full ? 'mf' : 'top12');
  const [last, setLast] = useState(null);
  const [slot, setSlot] = useState(null);
  // Moments rares : le 12e choix (Top 12 complet) et le carton d'invitation qui sort quand la Miss France est choisie.
  const [burst, setBurst] = useState(0);
  const hadMf = useRef(!!top3[0]);
  const target = slot != null ? slot : top3.findIndex((x) => !x);
  const when = showDate(g.show?.locks_at);
  const me = g.stage >= 1 ? standings(g.players, g.stage, g.R).find((x) => x.me) : null;
  const saveState = g.saving.prono;

  const toggle12 = (id) => {
    if (!pronoOpen) return;
    const on = top12.includes(id);
    if (!on && full) { setLast({ text: 'Ton Top 12 est complet : retire une Miss pour en ajouter une', warn: true }); return; }
    g.setProno((p) => ({ top12: on ? p.top12.filter((x) => x !== id) : [...p.top12, id], top3: on ? p.top3.map((x) => (x === id ? null : x)) : p.top3 }));
    setLast({ text: byId[id].region + (on ? ' retirée' : ' ajoutée') });
    if (!on && top12.length === 11) setBurst((b) => b + 1);
  };
  const place = (id) => {
    if (!pronoOpen || target < 0) return;
    g.setProno((p) => { const t = p.top3.map((x) => (x === id ? null : x)); t[target] = id; return { ...p, top3: t }; });
    setLast({ text: label(id) + ' · ' + TOP3_LABELS[target].replace(' 2027', '') });
    setSlot(null);
  };
  const removeAt = (i) => { if (!pronoOpen) return; g.setProno((p) => { const t = [...p.top3]; t[i] = null; return { ...p, top3: t }; }); setLast({ text: TOP3_LABELS[i].replace(' 2027', '') + ' libérée' }); };

  const lockedNote = !pronoOpen && (
    <div className="pad" style={{ marginBottom: 14 }}>
      <Card padding={14} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Icon name="lock-simple" size={22} color="var(--or-300)" />
        <div style={{ flex: 1 }} className="muted">Tes pronos sont fermés depuis {when.time}. Pendant la soirée, tu revotes dans le Live.</div>
        <Button size="sm" variant="secondary" onClick={() => goTab('/live')}>Live</Button>
      </Card>
    </div>
  );

  return (
    <Screen label="Mes pronos">
      <TopBar eyebrow={pronoOpen ? 'Avant le show · ferme à ' + when.time : 'Avant le show · fermé'} title="Mes pronos" right={me ? <PointsPill points={me.total} /> : null} />
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 14 }}>
        <SegmentedControl value={step} onChange={(v) => { setStep(v); setLast(null); setSlot(null); }} options={[{ value: 'top12', label: '1 · Top 12 · ' + top12.length + '/12' }, { value: 'mf', label: '2 · Top 3' }]} />
      </div>
      {lockedNote}

      {step === 'top12' && <>
        <div className="pad" style={{ paddingBottom: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>Choisis les 12 Miss qui iront en demi-finale. <b style={{ color: 'var(--or-300)' }}>+{BAREME.prono.top12} pts</b> par bonne Miss.</div>
          {pronoOpen && <Button variant="secondary" size="sm" icon="cards" onClick={() => goTab('/duel')}>Tu hésites ?</Button>}
        </div>
        <div className="grid4 pad">
          {g.candidates.map((m) => <MissTile key={m.id} miss={m} width={80} selected={top12.includes(m.id)} dim={(full || !pronoOpen) && !top12.includes(m.id)} onClick={pronoOpen ? () => toggle12(m.id) : undefined} />)}
        </div>
        {pronoOpen && <div className="dock">
          {burst > 0 && full && <GoldBurst playKey={burst} count={20} spread={110} x="50%" y="34px" />}
          {last?.warn ? <div className="mp-fade" style={{ textAlign: 'center', font: 'var(--text-caption)', color: 'var(--or-300)' }}>{last.text}</div>
            : <SavedLine state={last ? saveState : null} text={last ? (full && burst ? 'Top 12 complet · ' : '') + last.text : null} idle={'Chaque choix est enregistré tout de suite · ' + top12.length + '/12'} />}
          <div style={{ height: 8 }} />
          <Button block variant={full ? 'primary' : 'secondary'} iconRight="arrow-right" onClick={() => { setStep('mf'); setLast(null); }}>Étape 2 : mon Top 3</Button>
        </div>}
      </>}

      {step === 'mf' && <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ font: 'var(--text-small)', color: 'var(--text-on-dark-2)' }}>Parmi tes 12, ton podium. <b style={{ color: 'var(--or-300)' }}>+{BAREME.prono.mf} pts</b> pour Miss France, <b style={{ color: 'var(--or-300)' }}>+{BAREME.prono.dauphine}</b> par dauphine à la bonne place.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {TOP3_LABELS.map((l, i) => <RankSlot key={i} rank={i + 1} label={l} miss={top3[i] ? byId[top3[i]] : null} highlight={pronoOpen && target === i} onClick={pronoOpen ? () => setSlot(i) : undefined} onRemove={pronoOpen ? () => removeAt(i) : undefined} />)}
        </div>
        {top12.length === 0 && <div className="faint">{pronoOpen ? 'Ajoute d’abord des Miss à ton Top 12.' : 'Tu n’avais pas choisi de Top 12.'}</div>}
        {pronoOpen && target >= 0 && top12.length > 0 && <div style={{ font: 'var(--text-caption)', color: 'var(--text-gold)' }}>Touche une Miss pour « {TOP3_LABELS[target]} »</div>}
        <div className="grid4">
          {top12.map((id) => <MissTile key={id} miss={byId[id]} width={80} selected={top3.includes(id)} onClick={pronoOpen ? () => place(id) : undefined} />)}
        </div>
        {pronoOpen && top12.length > 0 && top12.length < 12 && <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => setStep('top12')}>Compléter mon Top 12 ({top12.length}/12)</Button>}
        {top3[0] && <>
          <div style={{ position: 'relative' }}>
            {!hadMf.current && <GoldBurst count={18} spread={120} x="35%" y="50%" delay={420} />}
            <BoardingPass print={!hadMf.current} title="Prono · Miss France" to="MF27" pick={label(top3[0])} points={BAREME.prono.mf} code={top3[0].slice(0, 3).toUpperCase() + '-' + String(byId[top3[0]].number).padStart(2, '0')} gate="A1" passenger={g.myName} status={pronoOpen ? 'open' : g.stage >= 3 ? (top3[0] === g.R.podium[0] ? 'won' : 'lost') : 'locked'} />
          </div>
          {pronoOpen && <SavedLine state={last ? saveState : 'saved'} text={(last ? last.text + ' · ' : '') + 'modifiable jusqu’à ' + when.time} />}
        </>}
      </div>}
    </Screen>
  );
}
