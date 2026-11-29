import { Icon } from '../ds/index.js';

export function Eyebrow({ children, color = 'var(--text-gold)', style }) {
  return <div style={{ font: 'var(--text-eyebrow)', letterSpacing: 'var(--ls-eyebrow)', textTransform: 'uppercase', color, ...style }}>{children}</div>;
}

/** Un écran qui défile (la barre d'onglets reste par-dessus, en bas). */
export function Screen({ children, tabs = true, label }) {
  return <main className={'screen scroll' + (tabs ? '' : ' no-tabs')} aria-label={label}>{children}</main>;
}

/** « Miss PRONOS » : le logo de l'app. */
export function Wordmark({ size = 34 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }} aria-label="Miss Pronos">
      <span style={{ font: '400 ' + size + 'px/1 var(--font-script)', color: 'var(--or-400)' }}>Miss</span>
      <span style={{ font: '600 ' + Math.round(size * 0.56) + 'px/1 var(--font-display)', letterSpacing: '.16em' }}>PRONOS</span>
    </div>
  );
}

/** Ligne d'état sous un choix : « Enregistré · … », ou l'erreur, ou une indication neutre.
 *  Pendant l'envoi, le texte est déjà là en retrait ; il passe à l'or quand la base confirme (couleur en transition,
 *  pas de fondu rejoué à chaque toucher : on enchaîne les choix des dizaines de fois). */
export function SavedLine({ state, text, idle }) {
  const ok = state === 'saved', busy = state === 'saving', err = state === 'error';
  const shown = err ? 'Pas enregistré · réessaie' : (ok || busy) && text ? 'Enregistré · ' + text : idle;
  return (
    <div role="status" aria-busy={busy || undefined}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 18, font: 'var(--text-caption)', textAlign: 'center', color: err ? '#F28B9A' : ok ? 'var(--or-300)' : 'var(--text-on-dark-3)', transition: 'color var(--dur-base) ease' }}>
      {(ok || busy || err) && text !== undefined && <Icon name={err ? 'warning-circle' : 'check-circle'} weight={ok || err ? 'fill' : 'regular'} size={14} />}
      {shown}
    </div>
  );
}

export const ordinal = (n) => (n === 1 ? '1er' : n + 'e');
export const fr1 = (n) => (n == null ? '–' : Number(n).toFixed(1).replace('.', ','));
export const pts = (n) => Number(n).toLocaleString('fr-FR') + ' pt' + (Math.abs(n) > 1 ? 's' : '');

/** « samedi 12 décembre · 21h10 » à l'heure de Paris. */
export function showDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(d);
  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(d).replace(':', 'h');
  return { day: day.charAt(0).toUpperCase() + day.slice(1), time };
}

/** Une ligne ou une carte qui se touche : rôle de bouton, clavier (Entrée, Espace) et retour d'appui du design system. */
export function Tap({ onClick, label, style, children }) {
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } };
  return <div role="button" tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={key} className="mp-press-soft" style={{ cursor: 'pointer', WebkitTapHighlightColor: 'transparent', ...style }}>{children}</div>;
}
