// Vue agrandie d'un duel : les deux photos en grand, à faire glisser, puis « Je choisis… ».
// Panneau du bas du design system : le geste retour le referme sans rien choisir.
import { useLayoutEffect, useRef, useState } from 'react';
import { Sheet, Button, missLabel } from '../ds/index.js';

export function DuelZoom({ left, right, side, onClose }) {
  const W = Math.min((typeof window !== 'undefined' ? window.innerWidth : 412) - 76, 420);
  const GAP = 12;
  const misses = [left, right];
  const [i, setI] = useState(side === 'right' ? 1 : 0);
  const strip = useRef(null), box = useRef(null), chosen = useRef(null);
  useLayoutEffect(() => { if (strip.current && side === 'right') strip.current.scrollLeft = W + GAP; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = (e) => setI(Math.min(1, Math.max(0, Math.round(e.currentTarget.scrollLeft / (W + GAP)))));
  // Choisir : on referme le panneau par sa croix (animation et historique propres), le choix part à la fermeture.
  const choose = () => {
    chosen.current = i === 0 ? 'left' : 'right';
    box.current?.closest('[role="dialog"]')?.querySelector('button[aria-label="Fermer"]')?.click();
  };
  const m = misses[i];
  return (
    <Sheet label="Bien voir avant de choisir" onClose={() => onClose(chosen.current)} maxHeight="94%">
      <div ref={box}>
        <div ref={strip} className="scroll" onScroll={onScroll} aria-label="Les deux Miss du duel"
          style={{ display: 'flex', gap: GAP, overflowX: 'auto', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', padding: '2px calc(50% - ' + W / 2 + 'px) 4px', margin: '0 calc(-1 * var(--gutter))' }}>
          {misses.map((x, k) => (
            <img key={x.id + k} src={x.photo} alt={missLabel(x)} decoding="async"
              style={{ flex: '0 0 ' + W + 'px', width: W, height: W * 1.5, objectFit: 'cover', objectPosition: '50% 18%', borderRadius: 'var(--r-lg)', scrollSnapAlign: 'center', background: 'var(--nuit-800)', boxShadow: k === i ? '0 0 0 2px var(--or-400)' : '0 0 0 1px var(--line-dark)' }} />
          ))}
        </div>
        <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {[0, 1].map((k) => <span key={k} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, background: k === i ? 'var(--or-400)' : 'rgba(247,241,230,.22)', transition: 'background-color var(--dur-base) ease' }} />)}
        </div>
        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <div style={{ font: '500 24px/1.15 var(--font-display)' }}>{missLabel(m)}</div>
          <div className="muted" style={{ marginTop: 4 }}>{m.name}{m.age ? ' · ' + m.age + ' ans' : ''}</div>
        </div>
        <div style={{ marginTop: 14 }}>
          <Button block icon="crown-simple" onClick={choose} style={{ height: 48 }}>Je choisis {missLabel(m)}</Button>
          <div className="faint center" style={{ marginTop: 8 }}>Fais glisser pour voir l’autre Miss.</div>
        </div>
      </div>
    </Sheet>
  );
}
