// Messages brefs (toast) et confirmations (panneau du bas du design system : le geste retour annule).
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet, Button } from '../ds/index.js';

const Feedback = createContext({ toast: () => {}, confirm: async () => false });
export const useFeedback = () => useContext(Feedback);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const answer = useRef(false);

  const toast = useCallback((message, tone = 'ok') => {
    const id = Math.random();
    const life = tone === 'error' ? 6000 : 3200;
    setToasts((t) => [...t.filter((x) => x.message !== message).slice(-1), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), life - 400);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), life);
  }, []);

  /** confirm({ title, body, confirmLabel, cancelLabel, danger }) → Promise<boolean>. */
  const confirm = useCallback((opts) => new Promise((resolve) => { answer.current = false; setDialog({ ...opts, resolve }); }), []);

  const root = typeof document !== 'undefined' ? document.getElementById('root') : null;
  return (
    <Feedback.Provider value={{ toast, confirm }}>
      {children}
      {root && createPortal(
        <div className="toasts" aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={'toast ' + t.tone + (t.leaving ? ' leaving' : '')} role={t.tone === 'error' ? 'alert' : 'status'}>{t.message}</div>)}
        </div>, root)}
      {root && dialog && createPortal(
        <Sheet label={dialog.title} onClose={() => { dialog.resolve(answer.current); setDialog(null); }} maxHeight="70%">
          <ConfirmBody dialog={dialog} onAnswer={(v) => { answer.current = v; }} />
        </Sheet>, root)}
    </Feedback.Provider>
  );
}

// Les boutons referment le panneau par sa croix (même chemin que le geste retour : une seule entrée d'historique à retirer).
function ConfirmBody({ dialog, onAnswer }) {
  const ref = useRef(null);
  const close = (v) => {
    onAnswer(v);
    const x = ref.current?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]');
    x?.click();
  };
  return (
    <div ref={ref} style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 6 }}>
      <div style={{ font: '500 26px/1.15 var(--font-display)', textWrap: 'balance' }}>{dialog.title}</div>
      {dialog.body && <div className="muted">{dialog.body}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
        <Button block variant={dialog.danger ? 'live' : 'primary'} onClick={() => close(true)}>{dialog.confirmLabel || 'Confirmer'}</Button>
        <Button block variant="ghost" onClick={() => close(false)}>{dialog.cancelLabel || 'Annuler'}</Button>
      </div>
    </div>
  );
}
