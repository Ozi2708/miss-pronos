// Première venue : on rejoint le groupe. Le pseudo vient du profil du Grand Prono ; sans profil, on en choisit un ici.
import { useState } from 'react';
import { Button, Card, Avatar, Icon } from '../ds/index.js';
import { useGame } from '../store/game-store.jsx';
import { explain } from '../lib/errors.js';
import { Screen, Wordmark, Eyebrow, showDate } from '../components/shared.jsx';
import { TextField } from '../ds/index.js';
import { MAX } from '../game.js';

export function Join() {
  const g = useGame();
  const known = g.profile?.pseudo;
  const [pseudo, setPseudo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const when = showDate(g.show?.locks_at);

  async function join(e) {
    e.preventDefault();
    setError(null);
    const name = pseudo.trim();
    if (!known && (name.length < 2 || name.length > 24)) return setError('Ton pseudo fait entre 2 et 24 caractères.');
    setBusy(true);
    try { await g.join(known ? null : name); } catch (err) { setError(explain(err)); setBusy(false); }
  }

  return (
    <Screen tabs={false} label="Rejoindre le groupe">
      <form onSubmit={join} className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 22, paddingTop: 18 }}>
        <Wordmark size={40} />
        <div>
          <Eyebrow>Groupe · {g.groupName}</Eyebrow>
          <div style={{ font: '500 34px/1.1 var(--font-display)', margin: '12px 0 8px', textWrap: 'balance' }}>{known ? <>Bienvenue, <i style={{ color: 'var(--or-300)' }}>{known}</i></> : 'Bienvenue'}</div>
          <div className="muted">{when ? when.day + ' à ' + when.time + ', TF1. ' : ''}{MAX} pts en jeu : tes pronos avant le show, puis tes revotes à chaque annonce.</div>
        </div>
        <Card tone="glow" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar name={known || pseudo || '?'} src={g.profile?.avatar_url} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: 'var(--text-h3)' }}>{known || pseudo || 'Ton pseudo'}</div>
            <div className="faint" style={{ marginTop: 2 }}>{known ? 'Ton pseudo du Grand Prono' : 'Visible par le groupe'}</div>
          </div>
        </Card>
        {!known && <TextField label="Ton pseudo" name="nickname" autoComplete="nickname" icon="user" value={pseudo} onChange={setPseudo} placeholder="Comme on t’appelle" />}
        {g.invite && <div className="faint" style={{ display: 'flex', gap: 8 }}><Icon name="ticket" size={16} color="var(--or-300)" style={{ marginTop: 1 }} />On t’a invité·e dans une ligue : tu pourras la rejoindre juste après.</div>}
        {error && <div role="alert" style={{ font: 'var(--text-small)', color: '#F28B9A' }}>{error}</div>}
        <Button type="submit" size="lg" block disabled={busy} icon="crown-simple">{busy ? 'Un instant…' : 'Rejoindre le groupe'}</Button>
        <button type="button" className="linkbtn" style={{ alignSelf: 'center' }} onClick={g.signOut}>Changer de compte</button>
      </form>
    </Screen>
  );
}
