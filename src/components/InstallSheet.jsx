// Installer Miss Pronos sur l'écran d'accueil, expliqué pour le téléphone qu'on a en main.
// Android (Chrome) : l'installation se fait en un geste quand Chrome la propose, sinon par le menu ⋮.
// iPhone : aucun bouton possible, il faut passer par « Partager › Ajouter à l'écran d'accueil » (et, depuis iOS 26,
// « Partager » est rangé dans le menu « ••• » de Safari). L'app installée sur iPhone ne garde pas la connexion de
// Safari et les liens par e-mail s'ouvrent dans Safari : on propose donc de choisir un mot de passe avant.
import { useRef, useState } from 'react';
import { Sheet, Button, Card, Icon, TextField } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { useFeedback } from './feedback.jsx';
import { useInstall, iosMajor } from '../lib/install.js';
import { explain } from '../lib/errors.js';
import { appUrl } from '../lib/share.js';
import { Eyebrow } from './shared.jsx';

const SNOOZE = 'mp-install-plus-tard';
const closeSheet = (el) => el?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]')?.click();

// Un bouton d'iPhone ou de Chrome, dessiné en petit pour qu'on le reconnaisse à l'écran.
function Key({ icon, children }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', margin: '0 2px', borderRadius: 'var(--r-pill)', background: 'rgba(247,241,230,.1)', border: '1px solid rgba(247,241,230,.16)', color: 'var(--text-on-dark)', font: '700 13px/1.3 var(--font-ui)', whiteSpace: 'nowrap', verticalAlign: '1px' }}>
    {icon && <Icon name={icon} size={14} />}{children}
  </span>;
}

function Steps({ items }) {
  return <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
    {items.map((t, i) => <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <span aria-hidden="true" style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', background: 'rgba(201,165,90,.16)', color: 'var(--or-300)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '700 14px/1 var(--font-ui)' }}>{i + 1}</span>
      <span style={{ font: 'var(--text-body)', lineHeight: 1.55, paddingTop: 2 }}>{t}</span>
    </li>)}
  </ol>;
}

const ADD = 'Ajouter à l’écran d’accueil';
function stepsFor(kind) {
  if (kind === 'ios-safari' && iosMajor() >= 26) return [
    <>Touche <Key>•••</Key> à droite de la barre d’adresse.</>,
    <>Touche <Key icon="export">Partager</Key>.</>,
    <>Fais défiler vers le bas et touche <Key icon="plus-square">{ADD}</Key>.</>,
    <>Laisse « Ouvrir en tant qu’app web » activé, puis touche <Key>Ajouter</Key>.</>,
  ];
  if (kind === 'ios-safari') return [
    <>Touche le bouton <Key icon="export">Partager</Key> en bas de l’écran.</>,
    <>Fais défiler vers le bas et touche <Key icon="plus-square">Sur l’écran d’accueil</Key>.</>,
    <>Touche <Key>Ajouter</Key> en haut à droite.</>,
  ];
  if (kind === 'ios-chrome') return [
    <>Touche le bouton <Key icon="export">Partager</Key> en haut à droite, dans la barre d’adresse.</>,
    <>Fais défiler vers le bas et touche <Key icon="plus-square">{ADD}</Key>.</>,
    <>Touche <Key>Ajouter</Key>.</>,
  ];
  if (kind === 'android') return [
    <>Touche <Key>⋮</Key> en haut à droite de Chrome.</>,
    <>Touche <Key icon="download-simple">Installer l’application</Key> ou <Key icon="plus-square">{ADD}</Key>.</>,
    <>Confirme avec <Key>Installer</Key>.</>,
  ];
  return null;
}

/** Choisir son mot de passe (connexion sans e-mail, indispensable dans l'app installée sur iPhone). */
export function PasswordForm({ onDone }) {
  const g = useGame();
  const { toast } = useFeedback();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setError('Le mot de passe fait au moins 8 caractères.');
    setBusy(true); setError(null);
    try { await g.setPassword(pw); setDone(true); setPw(''); toast('Mot de passe enregistré'); onDone?.(); } catch (err) { setError(explain(err)); } finally { setBusy(false); }
  };
  if (done) return <div role="status" className="mp-fade" style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--or-300)', font: '600 15px/1.4 var(--font-ui)' }}><Icon name="check-circle" weight="fill" size={22} />C’est enregistré : connecte-toi avec ton e-mail et ce mot de passe.</div>;
  return <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {/* Pour que le trousseau de l'iPhone ou Google enregistre l'e-mail avec le mot de passe. */}
    <input type="email" name="username" autoComplete="username" value={g.session?.user?.email || ''} readOnly hidden />
    <TextField label="Mot de passe" type="password" name="new-password" autoComplete="new-password" icon="lock-simple" value={pw} onChange={setPw} hint={error ? undefined : '8 caractères minimum. Ton e-mail : ' + (g.session?.user?.email || '')} error={error} />
    <Button type="submit" block icon="check" disabled={busy || pw.length < 8}>{busy ? 'Un instant…' : 'Enregistrer mon mot de passe'}</Button>
  </form>;
}

export function PasswordSheet({ onClose }) {
  const box = useRef(null);
  return <Sheet label="Mon mot de passe" onClose={onClose} maxHeight="80%">
    <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
      <div style={{ font: '500 26px/1.15 var(--font-display)' }}>Mon mot de passe</div>
      <div className="muted">Pour te connecter sans attendre d’e-mail, par exemple dans l’app installée sur iPhone. Même compte que Le Grand Prono : ce mot de passe y marche aussi.</div>
      <PasswordForm onDone={() => setTimeout(() => closeSheet(box.current), 1600)} />
    </div>
  </Sheet>;
}

export function InstallSheet({ onClose }) {
  const g = useGame();
  const { toast } = useFeedback();
  const install = useInstall();
  const kind = install.kind;
  const ios = kind.startsWith('ios');
  const steps = stepsFor(kind);
  const copy = async () => {
    try { await navigator.clipboard.writeText(appUrl()); toast('Lien copié : colle-le dans ' + (ios ? 'Safari' : 'Chrome')); } catch { toast('Copie impossible : tape ' + appUrl().replace(/^https?:\/\//, ''), 'error'); }
  };
  return <Sheet label="Installer Miss Pronos" onClose={onClose} maxHeight="90%">
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: 8 }}>
      <div>
        <div style={{ font: '500 26px/1.15 var(--font-display)' }}>Installer Miss Pronos</div>
        <div className="muted" style={{ marginTop: 6 }}>Une icône sur ton écran d’accueil, en plein écran, sans barre d’adresse : comme une vraie appli, sans passer par un store.</div>
      </div>

      {ios && g.session && <Card padding={16}>
        <Eyebrow>Avant d’installer</Eyebrow>
        <div style={{ font: '500 20px/1.2 var(--font-display)', margin: '8px 0 6px' }}>Choisis un mot de passe</div>
        <div className="muted" style={{ marginBottom: 14 }}>Sur iPhone, l’app installée ne garde pas ta connexion de Safari, et les liens par e-mail s’ouvrent dans Safari. Tu t’y connecteras donc une fois avec ton e-mail et un mot de passe. Tu en as déjà un ? Passe directement aux étapes.</div>
        <PasswordForm />
      </Card>}

      {(kind === 'ios-inapp' || kind === 'android-inapp') && <div className="muted">
        Tu es dans le navigateur d’une autre appli (Instagram, Facebook…), qui ne sait pas installer. Touche <Key>•••</Key> puis <Key icon="compass">{ios ? 'Ouvrir dans Safari' : 'Ouvrir dans Chrome'}</Key>, ou copie le lien et colle-le dans {ios ? 'Safari' : 'Chrome'}.
        <div style={{ marginTop: 12 }}><Button variant="secondary" icon="copy" onClick={copy}>Copier le lien</Button></div>
      </div>}
      {kind === 'ios-other' && <div className="muted">
        Sur iPhone, le plus sûr pour installer, c’est Safari. Copie le lien, ouvre-le dans Safari, puis suis les étapes.
        <div style={{ marginTop: 12 }}><Button variant="secondary" icon="copy" onClick={copy}>Copier le lien</Button></div>
      </div>}
      {kind === 'desktop' && <div className="muted">Ouvre <b>{appUrl().replace(/^https?:\/\//, '')}</b> sur ton téléphone, puis reviens ici depuis ton profil : les étapes s’adapteront à ton téléphone.</div>}

      {steps && <div>
        <Eyebrow style={{ marginBottom: 14 }}>{kind === 'ios-chrome' ? 'Dans Chrome' : kind === 'android' ? 'Dans Chrome' : 'Dans Safari'}</Eyebrow>
        <Steps items={steps} />
      </div>}
      {ios && <div className="faint" style={{ display: 'flex', gap: 8 }}><Icon name="info" size={16} style={{ marginTop: 2, flexShrink: 0 }} />Ensuite, ouvre Miss Pronos depuis ton écran d’accueil et connecte-toi avec l’onglet « Mot de passe ». Si « {ADD} » n’apparaît pas, ouvre d’abord la page dans Safari.</div>}
      {kind === 'android' && <div className="faint">Ta connexion est gardée : l’app s’ouvre directement sur ton compte.</div>}
    </div>
  </Sheet>;
}

/** Carte de l'accueil, tant que l'app n'est pas installée sur le téléphone. « Plus tard » la cache deux jours. */
export function InstallCard({ onGuide }) {
  const install = useInstall();
  const { toast } = useFeedback();
  const [snoozed, setSnoozed] = useState(() => { try { return Date.now() < +(localStorage.getItem(SNOOZE) || 0); } catch { return false; } });
  if (install.installed || !install.mobile || snoozed) return null;
  const later = () => { try { localStorage.setItem(SNOOZE, String(Date.now() + 2 * 864e5)); } catch { /* rien */ } setSnoozed(true); };
  const go = async () => {
    if (!install.canPrompt) return onGuide();
    const r = await install.prompt();
    if (r === 'accepted') toast('Miss Pronos est sur ton écran d’accueil');
  };
  const ios = install.kind.startsWith('ios');
  return <Card padding={16}>
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 14, background: 'rgba(201,165,90,.14)', color: 'var(--or-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="device-mobile" size={26} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ font: 'var(--text-h3)' }}>Installe Miss Pronos</div>
        <div className="muted" style={{ marginTop: 4 }}>{ios ? 'Sur ton iPhone, en trois gestes depuis Safari : une icône sur l’écran d’accueil, en plein écran.' : 'Une icône sur ton écran d’accueil, en plein écran : plus pratique samedi soir.'}</div>
      </div>
    </div>
    <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
      <Button icon={install.canPrompt ? 'download-simple' : 'question'} onClick={go} style={{ flex: 1, height: 48 }}>{install.canPrompt ? 'Installer' : 'Comment faire'}</Button>
      <Button variant="ghost" onClick={later} style={{ height: 48 }}>Plus tard</Button>
    </div>
  </Card>;
}
