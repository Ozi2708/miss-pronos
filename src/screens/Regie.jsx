// Régie de la soirée (admins du Grand Prono) : lancer le show, publier le Top 12, le Top 5 puis le podium.
// Chaque publication arrive tout de suite sur les téléphones et ferme le vote correspondant. La base vérifie la cohérence.
import { useState } from 'react';
import { TopBar, Button, Card, StageRail, MissTile, RankSlot, MissPortrait, TextField, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { back } from '../lib/nav.js';
import { useFeedback } from '../components/feedback.jsx';
import { explain } from '../lib/errors.js';
import { Screen, Eyebrow, SavedLine, showDate } from '../components/shared.jsx';
import { PHASES, PODIUM_LABELS } from '../game.js';

// <input type="datetime-local"> parle en heure locale du téléphone.
const toLocalInput = (iso) => { const d = new Date(iso); const z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); };

export function Regie() {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const { show, stage, byId, label } = g;
  const [busy, setBusy] = useState(false);
  const [d12, setD12] = useState(show.top12.length ? show.top12 : []);
  const [d5, setD5] = useState(show.top5.length ? show.top5 : []);
  const [dPod, setDPod] = useState(show.podium.length ? show.podium : [null, null, null, null, null]);
  const [slot, setSlot] = useState(0);
  const [name, setName] = useState(show.group_name);
  const [locks, setLocks] = useState(toLocalInput(show.locks_at));
  const when = showDate(show.locks_at);

  const publish = async (patch, { title, body, done, danger }) => {
    if (!(await confirm({ title, body, confirmLabel: 'Publier', danger }))) return;
    setBusy(true);
    try { await g.updateShow(patch); toast(done); } catch (e) { toast(explain(e), 'error'); } finally { setBusy(false); }
  };
  const toggle = (list, setList, max) => (id) => setList(list.includes(id) ? list.filter((x) => x !== id) : list.length < max ? [...list, id] : list);
  const placePod = (id) => { const n = dPod.map((x) => (x === id ? null : x)); n[slot] = id; setDPod(n); const next = n.findIndex((x) => !x); setSlot(next >= 0 ? next : slot); };

  const saveSettings = async () => {
    const at = new Date(locks);
    if (Number.isNaN(at.getTime())) return toast('Heure de fermeture invalide.', 'error');
    if (name.trim().length < 2) return toast('Le nom du groupe fait au moins 2 caractères.', 'error');
    setBusy(true);
    try { await g.updateShow({ group_name: name.trim(), locks_at: at.toISOString() }); toast('Réglages enregistrés'); } catch (e) { toast(explain(e), 'error'); } finally { setBusy(false); }
  };
  const stepBack = async () => {
    const to = show.stage - 1;
    if (to < -1) return;
    if (to === -1 && new Date(show.locks_at).getTime() <= Date.now()) return toast('L’heure de fermeture est passée : repousse-la d’abord pour rouvrir les pronos.', 'error');
    const what = ['rouvre les pronos d’avant-show', 'rouvre le revote du Top 12', 'rouvre le revote du Top 5', 'rouvre le podium'][to + 1];
    if (!(await confirm({ title: 'Revenir à « ' + PHASES[to + 1].label + ' » ?', body: 'Ça ' + what + ' pour tout le monde et retire les points de l’étape annulée. À n’utiliser que pour corriger une erreur.', confirmLabel: 'Revenir en arrière', danger: true }))) return;
    setBusy(true);
    try { await g.updateShow({ stage: to }); toast('Étape annulée'); } catch (e) { toast(explain(e), 'error'); } finally { setBusy(false); }
  };

  return (
    <Screen label="Régie de la soirée">
      <TopBar eyebrow="Réservé aux admins" title="Régie" right={<Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/')}>Retour</Button>} />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4 }}>
        <div className="muted">Ce que tu publies arrive tout de suite sur tous les téléphones et ferme le vote en cours. Suis l’ordre de l’émission.</div>
        <StageRail stages={PHASES} current={stage + 1} />
        {stage >= 0 && stage < 3 && <OnStage />}

        {stage < 0 && <Card tone="glow">
          <Eyebrow>Étape 1 · Lancement</Eyebrow>
          <div style={{ font: '500 22px/1.2 var(--font-display)', margin: '8px 0 6px' }}>Les pronos ferment seuls à {when.time}</div>
          <div className="muted" style={{ marginBottom: 14 }}>Le {when.day.toLowerCase()}, sans rien toucher. Lance le show plus tôt seulement si l’émission commence en avance.</div>
          <Button block variant="live" icon="broadcast" disabled={busy} onClick={() => publish({ stage: 0 }, { title: 'Lancer le show maintenant ?', body: 'Les pronos d’avant-show se ferment pour tout le monde, le revote du Top 12 s’ouvre.', done: 'Show lancé', danger: true })}>Lancer le show maintenant</Button>
        </Card>}

        {stage === 0 && <Card tone="glow">
          <Eyebrow>Étape 2 · Annonce du Top 12</Eyebrow>
          <div style={{ font: '500 22px/1.2 var(--font-display)', margin: '8px 0 12px' }}>Touche les 12 qualifiées · {d12.length}/12</div>
          <div className="grid4">{g.candidates.map((m) => <MissTile key={m.id} miss={m} width={72} selected={d12.includes(m.id)} dim={d12.length === 12 && !d12.includes(m.id)} onClick={() => toggle(d12, setD12, 12)(m.id)} />)}</div>
          <div style={{ height: 14 }} />
          <Button block disabled={busy || d12.length !== 12} icon="megaphone" onClick={() => publish({ stage: 1, top12: d12, top5: [], podium: [], on_stage: [] }, { title: 'Publier le Top 12 ?', body: d12.map((id) => byId[id].region).join(', ') + '. Le revote du Top 12 se ferme, les points tombent.', done: 'Top 12 publié' })}>Publier le Top 12</Button>
        </Card>}

        {stage === 1 && <Card tone="glow">
          <Eyebrow>Étape 3 · Annonce du Top 5</Eyebrow>
          <div style={{ font: '500 22px/1.2 var(--font-display)', margin: '8px 0 12px' }}>Touche les 5 finalistes · {d5.length}/5</div>
          <div className="grid4">{show.top12.map((id) => <MissTile key={id} miss={byId[id]} width={72} selected={d5.includes(id)} dim={d5.length === 5 && !d5.includes(id)} onClick={() => toggle(d5, setD5, 5)(id)} />)}</div>
          <div style={{ height: 14 }} />
          <Button block disabled={busy || d5.length !== 5} icon="megaphone" onClick={() => publish({ stage: 2, top5: d5, podium: [], on_stage: [] }, { title: 'Publier le Top 5 ?', body: d5.map((id) => byId[id].region).join(', ') + '. Le revote du Top 5 se ferme.', done: 'Top 5 publié' })}>Publier le Top 5</Button>
        </Card>}

        {stage === 2 && <Card tone="glow">
          <Eyebrow>Étape 4 · Couronnement</Eyebrow>
          <div style={{ font: '500 22px/1.2 var(--font-display)', margin: '8px 0 12px' }}>Le classement final des 5</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PODIUM_LABELS.map((l, i) => <RankSlot key={i} rank={i + 1} label={l} miss={dPod[i] ? byId[dPod[i]] : null} highlight={slot === i} onClick={() => setSlot(i)} onRemove={() => { const n = [...dPod]; n[i] = null; setDPod(n); setSlot(i); }} />)}
          </div>
          <div style={{ font: 'var(--text-caption)', color: 'var(--text-gold)', margin: '10px 0 6px' }}>Touche une finaliste pour « {PODIUM_LABELS[slot]} »</div>
          <div className="scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
            {show.top5.filter((id) => !dPod.includes(id)).map((id) => <MissPortrait key={id} miss={byId[id]} width={64} onClick={() => placePod(id)} />)}
          </div>
          <div style={{ height: 14 }} />
          <Button block disabled={busy || dPod.filter(Boolean).length !== 5} icon="crown-simple" onClick={() => publish({ stage: 3, podium: dPod, on_stage: [] }, { title: label(dPod[0]) + ' est Miss France 2027 ?', body: 'Podium : ' + dPod.map((id, i) => (i + 1) + '. ' + byId[id].region).join(' · ') + '. Le podium se ferme, le classement devient final.', done: 'Couronnement publié' })}>Publier le couronnement</Button>
        </Card>}

        {stage === 3 && <Card tone="glow" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Icon name="crown-simple" weight="fill" size={28} color="var(--or-300)" />
          <div className="muted" style={{ flex: 1 }}>Soirée terminée : {label(show.podium[0])} est Miss France 2027. Le classement est final.</div>
        </Card>}

        {show.stage >= 0 && <Button variant="ghost" icon="arrow-counter-clockwise" disabled={busy} onClick={stepBack}>Corriger : revenir à l’étape précédente</Button>}

        <Card>
          <Eyebrow>Réglages</Eyebrow>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
            <TextField label="Nom du groupe" value={name} onChange={setName} name="group" autoComplete="off" />
            <TextField label="Fermeture des pronos" type="datetime-local" value={locks} onChange={setLocks} name="locks" hint="Heure de ce téléphone. Par défaut : le début de la cérémonie." />
            <Button variant="secondary" disabled={busy} onClick={saveSettings}>Enregistrer les réglages</Button>
          </div>
        </Card>
      </div>
    </Screen>
  );
}

// Miss sur scène : la régie touche les Miss qui défilent ; chez tout le monde, elles passent en tête de la grille de notation.
// Chaque toucher est enregistré tout de suite (dernier état gagnant) ; chaque annonce vide la scène.
function OnStage() {
  const g = useGame();
  const pool = g.stage === 0 ? g.candidates.map((m) => m.id) : g.stage === 1 ? g.show.top12 : g.show.top5;
  const on = g.show.on_stage || [];
  const toggle = (id) => g.setOnStage(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  return (
    <Card tone="glow">
      <Eyebrow>Pendant le live · sur scène</Eyebrow>
      <div style={{ font: '500 22px/1.2 var(--font-display)', margin: '8px 0 6px' }}>Qui défile maintenant ?</div>
      <div className="muted" style={{ marginBottom: 12 }}>Touche les Miss à l’écran : elles passent en tête de la grille de notation de tout le monde. Retouche-les quand elles sortent.</div>
      <div className="grid4">{pool.map((id) => <MissTile key={id} miss={g.byId[id]} width={72} selected={on.includes(id)} onClick={() => toggle(id)} />)}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
        <SavedLine state={g.saving.onstage} text={on.length ? on.length + ' sur scène' : 'scène vide'} idle={on.length ? on.length + ' sur scène' : 'Personne sur scène'} />
        {on.length > 0 && <Button variant="secondary" size="sm" icon="eraser" onClick={() => g.setOnStage([])}>Plus personne sur scène</Button>}
      </div>
    </Card>
  );
}
