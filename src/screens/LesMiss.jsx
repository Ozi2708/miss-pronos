// Les Miss : les 31 candidates à découvrir, en portrait ou en maillot. Chaque carte ouvre la fiche.
// Les fiches pas encore ouvertes sont signalées « À découvrir » (gardé sur l'appareil).
import { useMemo, useState } from 'react';
import { TopBar, SegmentedControl, Icon, missLabel } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { Screen, Tap } from '../components/shared.jsx';
import { BilanLink } from './MissBilan.jsx';
import { useMissSheet } from '../components/MissSheet.jsx';
import { useFiches, maillotUrl, metres } from '../lib/fiches.js';
import { useSeen } from '../lib/seen.js';
import { status } from '../game.js';

const LOOK_KEY = 'mp-miss-tenue';
const readLook = () => { try { return localStorage.getItem(LOOK_KEY) || 'portrait'; } catch { return 'portrait'; } };

export function LesMiss() {
  const g = useGame();
  const fiches = useFiches();
  const seen = useSeen();
  const openMiss = useMissSheet();
  const [look, setLookState] = useState(readLook);
  const [filter, setFilter] = useState('all');
  const setLook = (v) => { try { localStorage.setItem(LOOK_KEY, v); } catch { /* rien */ } setLookState(v); };

  const { stage, R, mine } = g;
  const my12 = mine.prono.top12;
  const unseen = g.candidates.filter((m) => !seen.has(m.id));
  const filters = [
    { id: 'all', label: 'Toutes', n: g.candidates.length },
    { id: 'mine', label: 'Mon Top 12', n: my12.length },
    { id: 'new', label: 'À découvrir', n: unseen.length },
    ...(stage >= 1 ? [{ id: 'top12', label: 'Top 12 officiel', n: R.top12.length }] : []),
  ];
  const list = filter === 'mine' ? g.candidates.filter((m) => my12.includes(m.id))
    : filter === 'new' ? unseen
    : filter === 'top12' ? g.candidates.filter((m) => R.top12.includes(m.id))
    : g.candidates;

  const chip = (f) => (
    <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className="mp-press"
      style={{ flexShrink: 0, minHeight: 48, padding: '0 16px', borderRadius: 'var(--r-pill)', border: '1px solid ' + (filter === f.id ? 'var(--or-500)' : 'rgba(247,241,230,.14)'), background: filter === f.id ? 'rgba(201,165,90,.14)' : 'transparent', color: filter === f.id ? 'var(--or-300)' : 'var(--text-on-dark-2)', font: '700 13px/1 var(--font-ui)', cursor: 'pointer', transition: 'background var(--dur-base) ease, color var(--dur-base) ease, border-color var(--dur-base) ease, transform var(--dur-press) var(--ease-out)' }}>
      {f.label} <span style={{ opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>{f.n}</span>
    </button>
  );

  const empty = filter === 'mine' ? (g.pronoOpen ? 'Ton Top 12 est vide. Ouvre une fiche, puis « Ajouter à mon Top 12 ».' : 'Tu n’as pas fait de Top 12 avant le show.')
    : filter === 'new' ? 'Tu as ouvert les 31 fiches. Tu connais toutes les Miss.' : null;

  return (
    <Screen label="Les Miss">
      <TopBar eyebrow="Miss France 2027 · 31 candidates" title="Les Miss" />
      <div className="pad" style={{ paddingTop: 4 }}>
        <SegmentedControl value={look} onChange={setLook} options={[{ value: 'portrait', label: 'Portraits' }, { value: 'maillot', label: 'En maillot' }]} />
      </div>
      <div className="pad muted" style={{ marginTop: 14 }}>
        {unseen.length ? <>Tu en as découvert <b style={{ color: 'var(--or-300)' }}>{g.candidates.length - unseen.length}</b> sur {g.candidates.length}. Touche une Miss pour ouvrir sa fiche.</> : 'Tu as découvert les 31 Miss. Touche une carte pour revoir sa fiche.'}
      </div>
      {stage >= 1 && <div className="pad" style={{ marginTop: 14 }}><BilanLink /></div>}
      <div className="scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '12px var(--gutter) 4px' }}>{filters.map(chip)}</div>

      {filter === 'all' && <EnBref fiches={fiches} open={openMiss} />}

      {empty && !list.length
        ? <div className="pad muted" style={{ marginTop: 18 }}>{empty}</div>
        : <div className="pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginTop: 14 }}>
            {list.map((m) => <MissCard key={m.id} m={m} look={look} mine={my12.includes(m.id)} fresh={!seen.has(m.id)} out={status(m.id, stage, R)?.tone === 'out'} onOpen={() => openMiss(m.id)} />)}
          </div>}
    </Screen>
  );
}

function MissCard({ m, look, mine, fresh, out, onOpen }) {
  const src = look === 'maillot' ? maillotUrl(m.id, 1) : m.photo;
  return (
    <Tap onClick={onOpen} style={{ position: 'relative', aspectRatio: '3 / 4', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'radial-gradient(90% 60% at 50% 30%,var(--nuit-600),var(--nuit-800) 70%)', boxShadow: mine ? '0 0 0 2px var(--or-400), var(--glow-gold)' : '0 0 0 1px var(--line-dark)' }}>
      <img src={src} alt="" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 16%', filter: out ? 'grayscale(1) brightness(.6)' : 'none' }} />
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(6,10,28,0) 52%,rgba(6,10,28,.88) 100%)' }} />
      <span style={{ position: 'absolute', top: 8, left: 8, font: '500 10px/1 var(--font-mono)', letterSpacing: 'var(--ls-mono)', color: 'var(--or-300)', background: 'rgba(6,10,28,.55)', padding: '4px 6px', borderRadius: 6 }}>N°{String(m.number).padStart(2, '0')}</span>
      {mine ? <span title="Dans ton Top 12" style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: '50%', background: 'var(--grad-gold)', color: 'var(--on-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,.4)' }}><Icon name="check" size={14} /></span>
        : fresh && <span style={{ position: 'absolute', top: 8, right: 8, padding: '4px 7px', borderRadius: 'var(--r-pill)', background: 'rgba(235,179,194,.92)', color: 'var(--nuit-950)', font: '700 10px/1 var(--font-ui)', letterSpacing: '.04em' }}>À découvrir</span>}
      <span style={{ position: 'absolute', left: 10, right: 10, bottom: 10, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ font: '500 18px/1.1 var(--font-display)', color: 'var(--ivoire-50)', textWrap: 'balance' }}>{missLabel(m)}</span>
        <span style={{ font: '600 12.5px/1.2 var(--font-ui)', color: 'var(--ivoire-50)', opacity: 0.9 }}>{m.name}</span>
        <span style={{ font: '500 11.5px/1.2 var(--font-ui)', color: 'var(--text-on-dark-2)' }}>{m.age} ans · {m.ville}</span>
      </span>
    </Tap>
  );
}

/** Quelques records pour piquer la curiosité : chaque tuile ouvre la fiche. */
function EnBref({ fiches, open }) {
  const g = useGame();
  const facts = useMemo(() => {
    const cs = g.candidates;
    if (!cs.length) return [];
    const by = (f) => cs.slice().sort(f);
    const old = by((a, b) => b.age - a.age)[0];
    const young = by((a, b) => a.age - b.age)[0];
    const out = [
      { id: old.id, label: 'La doyenne', value: old.age + ' ans' },
      { id: young.id, label: 'La benjamine', value: young.age + ' ans' },
    ];
    if (fiches?.miss) {
      const max = Math.max(...cs.map((m) => fiches.miss[m.id]?.taille || 0));
      cs.filter((m) => fiches.miss[m.id]?.taille === max).forEach((m) => out.push({ id: m.id, label: 'La plus grande', value: metres(max) }));
      const best = fiches.meta?.test?.notes?.[0];
      if (best) out.push({ id: best.id, label: 'Culture G', value: String(best.note).replace('.', ',') + '/20' });
    }
    return out;
  }, [g.candidates, fiches]);
  if (!facts.length) return null;
  return (
    <div style={{ marginTop: 14 }}>
      <div className="pad" style={{ font: '500 18px/1.2 var(--font-display)', marginBottom: 8 }}>En bref</div>
      <div className="scroll" style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 var(--gutter) 4px' }}>
        {facts.map((f) => {
          const m = g.byId[f.id];
          return (
            <Tap key={f.label + f.id} onClick={() => open(f.id)} style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 10, minHeight: 64, padding: '8px 14px 8px 8px', borderRadius: 'var(--r-md)', border: '1px solid var(--line-dark)', background: 'rgba(247,241,230,.03)' }}>
              <span style={{ position: 'relative', width: 46, height: 46, borderRadius: 10, overflow: 'hidden', flexShrink: 0, background: 'var(--nuit-700)' }}>
                {m?.photo && <img src={m.photo} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 6%' }} />}
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span className="faint" style={{ font: 'var(--text-eyebrow)', letterSpacing: '.12em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{f.label}</span>
                <span style={{ font: '500 15px/1.15 var(--font-display)', whiteSpace: 'nowrap' }}>{m ? missLabel(m) : ''}</span>
                <span style={{ font: '700 12px/1 var(--font-ui)', color: 'var(--or-300)' }}>{f.value}</span>
              </span>
            </Tap>
          );
        })}
      </div>
    </div>
  );
}
