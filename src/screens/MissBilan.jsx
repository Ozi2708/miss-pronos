// Tops & flops des Miss : ce que le groupe (ou la ligue affichée) avait vu — pronos d'avant-show, revotes du live,
// notes de la soirée — face au verdict officiel. Tout est calculé par missVerdict (game.js) : rien n'est saisi à la main.
import { TopBar, Card, Button, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { back, goTab, navigate } from '../lib/nav.js';
import { Screen, Eyebrow, Tap, fr1 } from '../components/shared.jsx';
import { useMissSheet } from '../components/MissSheet.jsx';
import { ClFace, ClStatus } from './Classement.jsx';
import { missVerdict } from '../game.js';

const plural = (n, one, many) => (n > 1 ? many : one);

/** Le raccourci vers la page, posé sur l'accueil, l'onglet Les Miss et Classement → Miss (dès l'annonce du Top 12). */
export function BilanLink() {
  const g = useGame();
  if (g.stage < 1) return null;
  return <Tap label="Voir les tops et flops des Miss" onClick={() => navigate('/miss/bilan')} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 64, padding: 16, borderRadius: 'var(--r-lg)', background: 'linear-gradient(180deg,var(--nuit-700),var(--nuit-800))', boxShadow: 'var(--glow-gold)', color: 'var(--text-on-dark)' }}>
    <span aria-hidden="true" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(201,165,90,.14)', color: 'var(--or-300)' }}><Icon name="ranking" size={22} /></span>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ font: '500 19px/1.15 var(--font-display)' }}>Tops & flops des Miss</div>
      <div className="faint" style={{ marginTop: 3 }}>{g.stage >= 3 ? 'Favorites tombées, surprises, coups de cœur : le groupe face au verdict.' : 'Le groupe face aux résultats, mis à jour à chaque annonce.'}</div>
    </div>
    <Icon name="caret-right" size={18} color="var(--text-on-dark-3)" />
  </Tap>;
}

export function MissBilan() {
  const g = useGame();
  const openMiss = useMissSheet();
  const s = g.stage;
  const v = missVerdict(g.players, g.candidates, s, g.R, g.groupNote);
  const support = (x) => (x.top12 ? 'Dans ' + x.top12 + ' Top 12 sur ' + v.n : 'Dans aucun Top 12') + (x.mf ? ' · Miss France pour ' + x.mf : '');
  const noteLine = (x) => 'Note du groupe ' + fr1(x.note) + ' · ' + g.groupJurors(x.id) + ' ' + plural(g.groupJurors(x.id), 'juré', 'jurés');
  const sections = v.ready ? [
    { key: 'tops', icon: 'check-circle', title: 'Le groupe avait vu juste', hint: s >= 2 ? 'Choisies par une large part du groupe avant le show, et finalistes.' : 'Choisies par une large part du groupe avant le show, et dans le Top 12.', items: v.tops, sub: support },
    { key: 'flops', icon: 'trend-down', title: 'Les favorites tombées', hint: 'Dans beaucoup de Top 12 avant le show, éliminées à l’annonce du Top 12.', items: v.flops, sub: support },
    { key: 'stopped', icon: 'x-circle', title: 'Stoppées au Top 12', hint: 'Dans les Top 5 du live, pas finalistes.', items: v.stopped, sub: (x) => 'Dans ' + x.live5 + ' Top 5 du live · ' + support(x).charAt(0).toLowerCase() + support(x).slice(1) },
    { key: 'surprises', icon: 'lightning', title: 'Les surprises', hint: 'Peu de joueurs y croyaient avant le show.', items: v.surprises, sub: support },
    { key: 'coeur', icon: 'heart', title: 'Le cœur du groupe', hint: 'Les mieux notées pendant la soirée, face au verdict.', items: v.coeur, sub: noteLine },
    { key: 'sous', icon: 'scales', title: 'Le jury a vu autre chose', hint: 'Parmi les moins bien notées par le groupe, et pourtant qualifiées.', items: v.sous, sub: noteLine },
  ].filter((x) => x.items.length) : [];
  const row = (x, sub) => <Tap key={x.id} label={'Fiche de ' + g.label(x.id)} onClick={() => openMiss(x.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 64, padding: '8px 0', borderBottom: '1px solid var(--line-dark)' }}>
    <ClFace id={x.id} size={48} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ font: '500 17px/1.15 var(--font-display)', textWrap: 'balance' }}>{g.label(x.id)}</div>
      <div className="faint" style={{ marginTop: 3 }}>{sub}</div>
    </div>
    <ClStatus id={x.id} />
  </Tap>;
  const figure = (value, text) => <Card padding={12} style={{ minWidth: 0 }}>
    <div style={{ font: '500 26px/1 var(--font-display)', color: 'var(--or-300)' }}>{value}</div>
    <div className="faint" style={{ marginTop: 6, fontSize: 12, lineHeight: 1.3 }}>{text}</div>
  </Card>;
  const w = v.winner;

  return (
    <Screen label="Tops & flops">
      <TopBar eyebrow={<span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.scopeLabel + ' · ' + g.scopeName}</span>} title="Tops & flops" right={<Button variant="ghost" size="sm" icon="arrow-left" onClick={() => back('/miss')}>Retour</Button>} />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 22, paddingTop: 4, paddingBottom: 28 }}>
        {!v.ready ? <Card padding={18}>
          <Icon name="ranking" size={26} color="var(--or-300)" />
          <div style={{ font: '500 20px/1.2 var(--font-display)', margin: '10px 0 6px' }}>{s < 1 ? 'Les tops et flops tombent à l’annonce du Top 12' : 'Personne n’a fait de prono avant le show'}</div>
          <div className="muted" style={{ marginBottom: s < 1 ? 14 : 0 }}>{s < 1 ? 'Ici, ce que le groupe avait vu (pronos, revotes et notes) face aux vrais résultats : favorites tombées, surprises, coups de cœur.' : 'Les tops et flops se calculent à partir des pronos d’avant-show.'}</div>
          {s < 1 && <Button variant="secondary" size="sm" icon={s >= 0 ? 'broadcast' : 'users-three'} onClick={() => goTab(s >= 0 ? '/live' : '/miss')}>{s >= 0 ? 'Voir le Live' : 'Voir les Miss'}</Button>}
        </Card> : <>
          <div className="muted">D’après les pronos d’avant-show des {v.n} {plural(v.n, 'joueur', 'joueurs')} {g.league ? 'de la ligue' : 'du groupe'}, leurs votes du live et les notes de la soirée{g.league ? ' (communes à tout le groupe)' : ''}.</div>
          {w && <Tap label={'Fiche de ' + g.label(w.id)} onClick={() => openMiss(w.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 'var(--r-lg)', background: 'linear-gradient(180deg,var(--nuit-700),var(--nuit-800))', boxShadow: 'var(--glow-gold)', color: 'var(--text-on-dark)' }}>
            <ClFace id={w.id} size={72} />
            <div style={{ minWidth: 0 }}>
              <Eyebrow>Miss France 2027</Eyebrow>
              <div style={{ font: '500 24px/1.1 var(--font-display)', margin: '6px 0 5px' }}>{g.label(w.id)}</div>
              <div className="muted" style={{ fontSize: 14 }}>{support(w).split(' · ')[0]} avant le show. {v.mfFound ? 'Miss France pour ' + v.mfFound + ' ' + plural(v.mfFound, 'joueur', 'joueurs') + ' dès l’avant-show' : 'Personne ne la voyait Miss France'}{w.liveMf ? (v.mfFound ? ', et pour ' : ', mais ') + w.liveMf + ' au live' : ''}.</div>
            </div>
          </Tap>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + (v.perfect5 != null ? 3 : 2) + ', minmax(0, 1fr))', gap: 8 }}>
            {figure(fr1(v.avg12) + '/12', 'Miss du Top 12 trouvées en moyenne avant le show')}
            {figure(v.best12 + '/12', 'Le meilleur Top 12 d’avant-show')}
            {v.perfect5 != null && figure(v.perfect5, plural(v.perfect5, 'Top 5 parfait au live', 'Top 5 parfaits au live'))}
          </div>
          {sections.map((x, i) => <section key={x.key} className="mp-rise" style={{ animationDelay: i * 50 + 'ms' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name={x.icon} size={18} color="var(--or-300)" /><h2 style={{ margin: 0, font: '500 21px/1.2 var(--font-display)' }}>{x.title}</h2></div>
            <div className="faint" style={{ margin: '4px 0 4px' }}>{x.hint}</div>
            {x.items.map((m) => row(m, x.sub(m)))}
          </section>)}
        </>}
      </div>
    </Screen>
  );
}
