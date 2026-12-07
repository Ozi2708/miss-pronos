// Fiche d'une Miss, en panneau du bas : photos (portrait officiel et maillot), infos, portrait chinois,
// et ce qu'elle représente pour toi et pour le groupe. S'ouvre de partout avec useMissSheet()(id).
// Le panneau pose sa propre entrée d'historique : le geste retour le referme.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet, Badge, Button, Icon, missLabel } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { useFeedback } from './feedback.jsx';
import { fr1, ordinal } from './shared.jsx';
import { status, favorites, PODIUM_LABELS, TOP3_LABELS } from '../game.js';
import { duelRanking, duelWhy } from '../game-duel.js';
import { useFiches, maillotUrl, cultureLabel, frDate, metres } from '../lib/fiches.js';
import { markSeen } from '../lib/seen.js';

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

const SLIDE_W = 220, GAP = 12;

/** Portrait officiel puis photos en maillot, à faire glisser. Les points suivent la photo centrée. */
function Gallery({ m, count, credit, out }) {
  const slides = [{ src: m.photo, label: 'Portrait officiel' }];
  for (let n = 1; n <= count; n++) slides.push({ src: maillotUrl(m.id, n), label: 'En maillot', credit });
  const [i, setI] = useState(0);
  const onScroll = (e) => setI(Math.min(slides.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / (SLIDE_W + GAP)))));
  const cur = slides[Math.min(i, slides.length - 1)];
  return (
    <div>
      <div className="scroll" onScroll={onScroll} aria-label={'Photos de ' + missLabel(m)}
        style={{ display: 'flex', gap: GAP, overflowX: 'auto', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', padding: '2px calc(50% - ' + SLIDE_W / 2 + 'px) 4px', margin: '0 calc(-1 * var(--gutter))' }}>
        {slides.map((s, k) => (
          <img key={s.src} src={s.src} alt={missLabel(m) + (k ? ' en maillot, photo ' + k : ', portrait officiel')} loading={k ? 'lazy' : 'eager'} decoding="async"
            style={{ flex: '0 0 ' + SLIDE_W + 'px', width: SLIDE_W, height: SLIDE_W * 1.5, objectFit: 'cover', objectPosition: '50% 18%', borderRadius: 'var(--r-lg)', scrollSnapAlign: 'center', background: 'var(--nuit-800)', boxShadow: '0 0 0 1px var(--line-dark)', filter: out ? 'grayscale(1) brightness(.7)' : 'none' }} />
        ))}
      </div>
      {slides.length > 1 && <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 10 }}>
        {slides.map((s, k) => <span key={s.src} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, background: k === i ? 'var(--or-400)' : 'rgba(247,241,230,.22)', transition: 'background-color var(--dur-base) ease' }} />)}
      </div>}
      <div className="faint center" style={{ marginTop: 6, minHeight: 18 }}>{cur.label}{cur.credit ? ' · Photo ' + cur.credit : ''}</div>
    </div>
  );
}

/** Une ligne d'info : icône, intitulé, valeur. */
function Fact({ icon, label, children, gold }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '11px 0', borderTop: '1px solid var(--line-dark)' }}>
      <span style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: gold ? 'rgba(201,165,90,.14)' : 'rgba(247,241,230,.05)', color: gold ? 'var(--or-300)' : 'var(--text-on-dark-2)' }}><Icon name={icon} size={17} /></span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="faint" style={{ font: 'var(--text-eyebrow)', letterSpacing: '.12em', textTransform: 'uppercase' }}>{label}</div>
        <div style={{ marginTop: 3, font: '500 15px/1.4 var(--font-ui)', color: gold ? 'var(--or-300)' : 'var(--text-on-dark-1)', textWrap: 'pretty' }}>{children}</div>
      </div>
    </div>
  );
}

const Title = ({ children, sub }) => (
  <div style={{ marginBottom: 6 }}>
    <div style={{ font: '500 20px/1.2 var(--font-display)' }}>{children}</div>
    {sub && <div className="faint" style={{ marginTop: 2 }}>{sub}</div>}
  </div>
);

/** Portrait chinois ou entretien : les premières réponses, puis tout sur demande. */
function Interview({ itw }) {
  const [all, setAll] = useState(false);
  const shown = all ? itw.qr : itw.qr.slice(0, 5);
  return (
    <div style={{ marginTop: 22 }}>
      <Title sub={'D’après ' + itw.media + (itw.date ? ', ' + frDate(itw.date) : '')}>{itw.titre}</Title>
      {shown.map(([q, r]) => (
        <div key={q} style={{ padding: '10px 0', borderTop: '1px solid var(--line-dark)' }}>
          <div className="faint" style={{ font: '600 12px/1.3 var(--font-ui)' }}>{q}</div>
          <div style={{ marginTop: 3, font: '500 15px/1.4 var(--font-ui)', textWrap: 'pretty' }}>{r}</div>
        </div>
      ))}
      {itw.qr.length > 5 && <Button variant="ghost" size="sm" icon={all ? 'caret-up' : 'caret-down'} onClick={() => setAll((a) => !a)} style={{ height: 48 }}>{all ? 'Moins' : 'Voir les ' + itw.qr.length + ' réponses'}</Button>}
    </div>
  );
}

function MissSheet({ id, onClose }) {
  const g = useGame();
  const { toast } = useFeedback();
  const fiches = useFiches();
  useEffect(() => { markSeen(id); }, [id]);
  const m = g.byId[id];
  if (!m) return null;
  const f = fiches?.miss?.[id];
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
  const idLine = [m.age && m.age + ' ans', metres(f?.taille), f?.commune || m.ville].filter(Boolean).join(' · ');

  return (
    <Sheet label={missLabel(m)} onClose={onClose} maxHeight="92%">
      <Gallery m={m} count={f?.maillots || 0} credit={fiches?.meta?.credit_maillots} out={st?.tone === 'out'} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginTop: 12 }}>
        <div style={{ font: 'var(--text-mono)', letterSpacing: 'var(--ls-mono)', color: 'var(--or-300)' }}>N°{String(m.number).padStart(2, '0')}</div>
        <div style={{ font: '500 30px/1.1 var(--font-display)', margin: '6px 0 4px', textWrap: 'balance' }}>{missLabel(m)}</div>
        <div style={{ font: '600 17px/1.3 var(--font-ui)' }}>{m.name}</div>
        <div className="muted" style={{ marginTop: 4, textWrap: 'balance' }}>{idLine}</div>
        {st && <div style={{ marginTop: 12 }}><Badge tone={st.tone === 'gold' ? 'gold' : 'neutral'}>{st.label}</Badge></div>}
      </div>

      <div style={{ marginTop: 22 }}>
        <Title>Pour toi</Title>
        <Fact icon="envelope-simple" label="Ton prono" gold={in12}>{prono}</Fact>
        {live && <Fact icon="broadcast" label="Ton live" gold>{live}</Fact>}
        <Fact icon="cards" label="Tes duels">{duel.seen ? ordinal(duel.rank).replace('1er', '1re') + ' sur ' + g.candidates.length + ' · ' + duelWhy(duel) : 'Pas encore vue en duel'}</Fact>
        {myAvg != null && <Fact icon="crown-simple" label="Ta note">{fr1(myAvg)} couronne{myAvg >= 2 ? 's' : ''} sur 5</Fact>}
      </div>

      {f && <div style={{ marginTop: 22 }}>
        <Title>Qui est-elle&nbsp;?</Title>
        {f.activite && <Fact icon="briefcase" label="Ce qu’elle fait">{f.activite}</Fact>}
        {f.parcours && <Fact icon="path" label="Son parcours">{f.parcours}</Fact>}
        {f.cause && <Fact icon="hand-heart" label="Sa cause">{f.cause}</Fact>}
        {f.election?.date && <Fact icon="crown-simple" label="Élection régionale">Élue {missLabel(m)} le {frDate(f.election.date)}{f.election.lieu ? ' à ' + f.election.lieu : ''}</Fact>}
        <Fact icon="exam" label="Test de culture G" gold={!!f.cg}>{cultureLabel(f.cg)}</Fact>
        {f.instagram && <a href={f.instagram} target="_blank" rel="noopener noreferrer" className="mp-press"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, marginTop: 8, borderRadius: 'var(--r-pill)', border: '1px solid var(--line-dark-strong)', background: 'rgba(201,165,90,.08)', color: 'var(--or-300)', font: '700 14px/1 var(--font-ui)', textDecoration: 'none' }}>
          <Icon name="instagram-logo" size={18} />Son Instagram<Icon name="arrow-square-out" size={15} />
        </a>}
      </div>}

      {f?.interviews?.map((itw) => <Interview key={itw.titre + itw.media} itw={itw} />)}

      {(jury != null || fav) && <div style={{ marginTop: 22 }}>
        <Title>Le groupe</Title>
        {fav && <Fact icon="users-three" label={g.league ? 'Pronos de la ligue' : 'Pronos du groupe'}>Dans {fav.top12} Top 12 sur {players.length}{fav.mf ? ' · Miss France pour ' + fav.mf : ''}</Fact>}
        {jury != null && <Fact icon="gavel" label="Jury du groupe">{fr1(jury)} couronne{jury >= 2 ? 's' : ''} sur 5 · {jurors} juré{jurors > 1 ? 's' : ''}</Fact>}
      </div>}

      {g.pronoOpen && <div style={{ position: 'sticky', bottom: 0, zIndex: 2, margin: '20px calc(-1 * var(--gutter)) calc(-1 * (env(safe-area-inset-bottom, 0px) + 28px))', padding: '12px var(--gutter) calc(env(safe-area-inset-bottom, 0px) + 14px)', background: 'var(--nuit-900)', borderTop: '1px solid var(--line-dark)', boxShadow: '0 -12px 24px rgba(3,6,20,.45)' }}>
        <Button block variant={in12 ? 'secondary' : 'primary'} icon={in12 ? 'minus-circle' : 'plus-circle'} disabled={!in12 && full} onClick={toggle} style={{ height: 48 }}>{in12 ? 'Retirer de mon Top 12' : 'Ajouter à mon Top 12'}</Button>
        {!in12 && full && <div className="faint center" style={{ marginTop: 8 }}>Ton Top 12 est complet : retire une Miss pour faire de la place.</div>}
      </div>}
    </Sheet>
  );
}
