// La coquille de l'app : session, onglets (vrais chemins, geste retour Android), intro, profil.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FeedbackProvider } from './components/feedback.jsx';
import { GameProvider, useGame } from './store/game-store.jsx';
import { MissSheetProvider } from './components/MissSheet.jsx';
import { goTab, useRoute } from './lib/nav.js';
import { TabBar, IntroVideo, Button } from './ds/index.js';
import { Wordmark } from './components/shared.jsx';
import { Auth } from './screens/Auth.jsx';
import { Join } from './screens/Join.jsx';
import { Home } from './screens/Home.jsx';
import { Pronos } from './screens/Pronos.jsx';
import { Live } from './screens/Live.jsx';
import { Duel } from './screens/Duel.jsx';
import { LesMiss } from './screens/LesMiss.jsx';
import { Classement } from './screens/Classement.jsx';
import { Regie } from './screens/Regie.jsx';
import { ProfileSheet } from './screens/Profile.jsx';
import { InstallSheet, PasswordSheet } from './components/InstallSheet.jsx';
import { Ligues, Ligue, InviteSheet } from './screens/Ligues.jsx';
import { MissBilan } from './screens/MissBilan.jsx';

const TABS = [
  { id: '/', label: 'Accueil', icon: 'house' },
  { id: '/miss', label: 'Les Miss', icon: 'users-four' },
  { id: '/pronos', label: 'Pronos', icon: 'envelope-simple' },
  { id: '/live', label: 'Live', icon: 'broadcast' },
  { id: '/duel', label: 'Duel', icon: 'cards' },
  { id: '/classement', label: 'Classement', icon: 'trophy' },
];
const INTRO_SEEN = 'mp-intro-vue';
const INTRO = { src: '/intro.mp4', poster: '/intro-poster.jpg' };

export default function App() {
  return (
    <FeedbackProvider>
      <GameProvider>
        <MissSheetProvider>
          <Shell />
        </MissSheetProvider>
      </GameProvider>
    </FeedbackProvider>
  );
}

function Splash({ error, onRetry }) {
  return (
    <div data-app-stage="">
      <div className="splash">
        <Wordmark size={44} />
        {error ? <>
          <div className="muted center" style={{ maxWidth: 300 }}>{error}</div>
          <Button variant="secondary" icon="arrows-clockwise" onClick={onRetry}>Réessayer</Button>
        </> : <div className="faint">Chargement…</div>}
      </div>
    </div>
  );
}

function Shell() {
  const g = useGame();
  const { page, sub, path } = useRoute();
  const [intro, setIntro] = useState(false);
  const [profile, setProfile] = useState(false);
  const [panel, setPanel] = useState(null); // 'install' (comment installer) ou 'password' (mon mot de passe)

  // L'intro « Comment ça marche ? » : d'office à la première arrivée dans le groupe, puis depuis l'accueil.
  useEffect(() => {
    if (g.status !== 'in') return;
    try { if (!localStorage.getItem(INTRO_SEEN)) setIntro(true); } catch { /* rien */ }
  }, [g.status]);
  const closeIntro = (reason) => {
    try { localStorage.setItem(INTRO_SEEN, '1'); } catch { /* rien */ }
    setIntro(false);
    if (reason === 'cta') goTab(g.pronoOpen ? '/pronos' : '/live');
  };

  if (g.status === 'loading') return <Splash />;
  if (g.status === 'error') return <Splash error={g.loadError} onRetry={g.retryLoad} />;
  if (g.status === 'out') return <div data-app-stage=""><Auth /></div>;
  if (g.status === 'join') return <div data-app-stage=""><Join /></div>;

  const tab = page === '' ? '/' : '/' + page;
  const openIntro = () => setIntro(true);
  const openProfile = () => setProfile(true);
  const openInstall = () => setPanel('install');
  let screen;
  if (page === 'pronos') screen = <Pronos />;
  else if (page === 'live') screen = <Live pick={sub} />;
  else if (page === 'duel') screen = <Duel />;
  else if (page === 'miss') screen = sub === 'bilan' ? <MissBilan /> : <LesMiss />;
  else if (page === 'classement') screen = <Classement />;
  else if (page === 'regie' && g.isAdmin) screen = <Regie />;
  else if (page === 'ligues') screen = sub ? <Ligue id={sub} /> : <Ligues />;
  else screen = <Home openIntro={openIntro} openProfile={openProfile} openInstall={openInstall} />;
  const root = document.getElementById('root');
  const tabs = TABS.map((t) => (t.id === '/live' ? { ...t, live: g.stage >= 0 && g.stage < 3 } : t));

  return (
    <>
      <div data-app-stage="">
        <div key={path} data-screen-label={tab} style={{ position: 'absolute', inset: 0 }}>{screen}</div>
        <div className="tabs"><TabBar items={tabs} active={page === 'ligues' ? '/classement' : TABS.some((t) => t.id === tab) ? tab : '/'} onChange={goTab} /></div>
      </div>
      {profile && createPortal(<ProfileSheet onClose={() => setProfile(false)} openIntro={openIntro} openInstall={openInstall} openPassword={() => setPanel('password')} />, root)}
      {panel === 'install' && createPortal(<InstallSheet onClose={() => setPanel(null)} />, root)}
      {panel === 'password' && createPortal(<PasswordSheet onClose={() => setPanel(null)} />, root)}
      {g.invite && !intro && <InviteSheet />}
      {intro && createPortal(<IntroVideo src={INTRO.src} poster={INTRO.poster} onClose={closeIntro} ctaLabel={g.pronoOpen ? 'Faire mes pronos' : 'Aller au Live'} />, root)}
    </>
  );
}
