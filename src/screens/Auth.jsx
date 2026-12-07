// Connexion : les comptes sont ceux du Grand Prono (même projet). Lien magique par défaut, mot de passe en option.
import { useState } from 'react';
import { Button, SegmentedControl, TextField, Card, Icon, MissPortrait } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { explain } from '../lib/errors.js';
import { Screen, Wordmark, Eyebrow } from '../components/shared.jsx';
import { isIOS, isStandalone } from '../lib/install.js';

// App installée sur iPhone : elle ne partage pas la connexion de Safari, et un lien reçu par e-mail s'ouvre dans Safari.
// On s'y connecte donc par mot de passe.
const iosApp = typeof window !== 'undefined' && isIOS() && isStandalone();

export function Auth() {
  const g = useGame();
  const [mode, setMode] = useState(iosApp ? 'password' : 'link');
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError('Cette adresse e-mail est invalide.');
    if (mode === 'password' && password.length < 8) return setError('Le mot de passe fait au moins 8 caractères.');
    setBusy(true);
    try {
      if (mode === 'link') { await g.signInLink(address); setSent(address); }
      else if (signup) { const r = await g.signUp(address, password); if (r?.needsConfirmation) setSent(address); }
      else await g.signInPassword(address, password);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  const faces = g.candidates.filter((c) => ['tahiti', 'guadeloupe', 'provence', 'normandie', 'martinique'].includes(c.id));
  return (
    <Screen tabs={false} label="Connexion">
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 22, paddingTop: 18 }}>
        <Wordmark size={40} />
        <div>
          <Eyebrow>Miss France 2027 · Les Miss et la mode</Eyebrow>
          <div style={{ font: '500 38px/1.05 var(--font-display)', margin: '12px 0 8px', textWrap: 'balance' }}>Qui sera <i style={{ color: 'var(--or-300)' }}>couronnée</i>&nbsp;?</div>
          <div className="muted">Tes pronos avant le show, tes notes et tes revotes pendant la soirée, le classement du groupe en direct.</div>
          {g.invite && <div className="faint" style={{ display: 'flex', gap: 8, marginTop: 12 }}><Icon name="ticket" size={16} color="var(--or-300)" style={{ marginTop: 1 }} />On t’a invité·e dans une ligue : connecte-toi ou crée ton compte, puis tu la rejoindras.</div>}
        </div>
        <div aria-hidden="true" style={{ display: 'flex', gap: 8, margin: '0 calc(-1 * var(--gutter))', padding: '0 var(--gutter)', overflow: 'hidden' }}>
          {faces.map((m) => <MissPortrait key={m.id} miss={m} width={76} />)}
        </div>

        {sent ? (
          <Card tone="glow">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Icon name="envelope-simple-open" size={26} color="var(--or-300)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ font: 'var(--text-h3)' }}>Regarde ta boîte mail</div>
                <div className="muted">Un lien de connexion est parti vers {sent}. Ouvre-le sur ce téléphone. Pense aux indésirables.{iosApp && ' Sur iPhone, il s’ouvrira dans Safari : choisis-y un mot de passe (Profil → Mon mot de passe), puis reviens dans l’app pour t’y connecter avec.'}</div>
                <div><Button variant="ghost" size="sm" icon="arrow-left" onClick={() => setSent(null)}>Changer d’adresse</Button></div>
              </div>
            </div>
          </Card>
        ) : (
          <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {iosApp && <div className="faint" style={{ display: 'flex', gap: 8 }}><Icon name="device-mobile" size={16} color="var(--or-300)" style={{ marginTop: 1, flexShrink: 0 }} />Dans l’app installée, connecte-toi avec ton mot de passe. Pas encore de mot de passe ? « Créer un compte » si tu es nouveau, sinon demande un lien : il s’ouvrira dans Safari, où tu pourras en choisir un.</div>}
            <SegmentedControl value={mode} onChange={(v) => { setMode(v); setError(null); }} options={[{ value: 'link', label: 'Lien par e-mail' }, { value: 'password', label: 'Mot de passe' }]} />
            <TextField label="E-mail" type="email" name="email" autoComplete="email" inputMode="email" icon="envelope-simple" value={email} onChange={setEmail} placeholder="toi@exemple.fr" />
            {mode === 'password' && <TextField label="Mot de passe" type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} icon="lock-simple" value={password} onChange={setPassword} hint={signup ? '8 caractères minimum.' : undefined} />}
            {error && <div role="alert" style={{ font: 'var(--text-small)', color: '#F28B9A' }}>{error}</div>}
            <Button type="submit" size="lg" block disabled={busy} icon={mode === 'link' ? 'paper-plane-tilt' : 'sign-in'}>
              {busy ? 'Un instant…' : mode === 'link' ? 'Recevoir mon lien' : signup ? 'Créer mon compte' : 'Me connecter'}
            </Button>
            {mode === 'password' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="linkbtn" onClick={() => setSignup(!signup)}>{signup ? 'J’ai déjà un compte' : 'Créer un compte'}</button>
                {!signup && <button type="button" className="linkbtn" onClick={() => { setMode('link'); setError(null); }}>Mot de passe oublié ?</button>}
              </div>
            )}
            <div className="faint">Tu joues déjà au Grand Prono ? Même e-mail, même compte.</div>
          </form>
        )}
      </div>
    </Screen>
  );
}
