// Mon profil : installer l'app, revoir l'intro, la régie (admins), se déconnecter, quitter le groupe.
import { useRef, useState } from 'react';
import { Sheet, Avatar, Button, TextField, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { useInstall } from '../lib/install.js';
import { navigate } from '../lib/nav.js';
import { useFeedback } from '../components/feedback.jsx';
import { explain } from '../lib/errors.js';

export function ProfileSheet({ onClose, openIntro, openInstall, openPassword }) {
  const g = useGame();
  const { toast, confirm } = useFeedback();
  const install = useInstall();
  const box = useRef(null);
  const [pseudo, setPseudo] = useState(g.player?.pseudo || '');
  const fromProfile = !!g.profile?.pseudo;
  const closeThen = (fn) => {
    box.current?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]')?.click();
    setTimeout(fn, 360);
  };
  const row = (icon, label, onClick, hint, tone) => (
    <button type="button" onClick={onClick} className="mp-press-soft" style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '10px 4px', background: 'none', border: 'none', borderBottom: '1px solid var(--line-dark)', color: tone === 'danger' ? '#F28B9A' : 'var(--text-on-dark)', textAlign: 'left', cursor: 'pointer', font: '600 15px/1.2 var(--font-ui)' }}>
      <Icon name={icon} size={22} color={tone === 'danger' ? '#F28B9A' : 'var(--or-300)'} />
      <span style={{ flex: 1 }}>{label}{hint && <span className="faint" style={{ display: 'block', marginTop: 3, fontWeight: 600 }}>{hint}</span>}</span>
      <Icon name="caret-right" size={16} color="var(--text-on-dark-3)" />
    </button>
  );

  const saveName = async () => {
    const name = pseudo.trim();
    if (name.length < 2 || name.length > 24) return toast('Ton pseudo fait entre 2 et 24 caractères.', 'error');
    try { await g.rename(name); toast('Pseudo enregistré'); } catch (e) { toast(explain(e), 'error'); }
  };
  const leave = async () => {
    const ok = await confirm({ title: 'Quitter le groupe ?', body: 'Tes pronos, tes notes, tes revotes et tes duels Miss France seront effacés pour de bon, et tu sortiras de tes ligues. Ton compte et Le Grand Prono ne bougent pas.', confirmLabel: 'Quitter et tout effacer', danger: true });
    if (!ok) return;
    try { await g.leave(); toast('Tu as quitté le groupe'); } catch (e) { toast(explain(e), 'error'); }
  };

  return (
    <Sheet label="Mon profil" onClose={onClose}>
      <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar name={g.myName} src={g.profile?.avatar_url} size={56} ring />
          <div style={{ minWidth: 0 }}>
            <div style={{ font: '500 26px/1.1 var(--font-display)', overflowWrap: 'anywhere' }}>{g.myName}</div>
            <div className="faint" style={{ marginTop: 4, overflowWrap: 'anywhere' }}>{g.session?.user?.email}</div>
          </div>
        </div>
        {fromProfile
          ? <div className="faint">Ton pseudo et ta photo viennent de ton profil du Grand Prono.</div>
          : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <TextField label="Pseudo" name="nickname" autoComplete="nickname" value={pseudo} onChange={setPseudo} />
              <Button variant="secondary" size="sm" icon="check" onClick={saveName} disabled={pseudo.trim() === (g.player?.pseudo || '')}>Enregistrer le pseudo</Button>
            </div>}
        <div>
          {!install.installed && install.canPrompt && row('download-simple', 'Installer l’app', async () => { const r = await install.prompt(); if (r === 'accepted') toast('Miss Pronos est sur ton écran d’accueil'); }, 'Sur l’écran d’accueil, en plein écran')}
          {!install.installed && !install.canPrompt && row('device-mobile', 'Installer l’app', () => closeThen(openInstall), install.kind.startsWith('ios') ? 'Sur iPhone : les étapes dans Safari' : 'Sur l’écran d’accueil, en plein écran')}
          {row('key', 'Mon mot de passe', () => closeThen(openPassword), 'Pour te connecter sans e-mail, utile dans l’app iPhone')}
          {row('users-three', 'Mes ligues', () => navigate('/ligues'), g.leagues.length ? g.leagues.length + ' ligue' + (g.leagues.length > 1 ? 's' : '') + ' · créer, rejoindre, gérer' : 'Joue contre tes proches')}
          {row('play-circle', 'Revoir « Comment ça marche ? »', () => closeThen(openIntro))}
          {g.isAdmin && row('broadcast', 'Régie de la soirée', () => navigate('/regie'), 'Lancer le show, publier les résultats')}
          {row('sign-out', 'Se déconnecter', () => closeThen(g.signOut))}
          {row('trash', 'Quitter le groupe', () => closeThen(leave), 'Efface tes données Miss France', 'danger')}
        </div>
        <div className="faint center">Miss Pronos {__APP_VERSION__}</div>
      </div>
    </Sheet>
  );
}
