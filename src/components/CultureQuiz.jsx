// « Fais le test » : 10 questions tirées du vrai test de culture G des Miss (19 novembre 2026, Saint-Martin).
// Tu réponds dans ta tête, tu retournes la carte, tu dis si tu l'avais. À la fin, ta note sur 20 face à celles des Miss.
// Panneau du bas du design system : le geste retour le referme.
import { useState } from 'react';
import { Sheet, Button, Badge, ProgressBar, Icon } from '../ds/index.js';
import QUESTIONS from '../data/culture-g.json';

const N = 10;
const seen = new Set(); // questions déjà tirées pendant la séance : on évite de les reposer tout de suite

function draw() {
  let pool = QUESTIONS.filter((q) => !seen.has(q.id));
  if (pool.length < N) { seen.clear(); pool = QUESTIONS.slice(); }
  const deck = pool.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, N).map((x) => x[1]);
  deck.forEach((q) => seen.add(q.id));
  return deck;
}

const fr = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

export default function CultureQuiz({ onClose, top, label }) {
  const [deck, setDeck] = useState(draw);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const done = i >= deck.length;
  const q = deck[i];
  const answer = (got) => { setOk((n) => n + (got ? 1 : 0)); setShown(false); setI((k) => k + 1); };
  const again = () => { setDeck(draw()); setI(0); setOk(0); setShown(false); };

  const sur20 = (ok / N) * 20;
  const verdict = !top ? null
    : sur20 > top.note ? 'Tu fais mieux que la meilleure Miss.'
    : sur20 >= 15 ? 'Tu serais parmi les 7 meilleures Miss.'
    : 'Les 7 meilleures Miss ont eu entre 15 et ' + fr(top.note) + '/20.';

  return (
    <Sheet label="Test de culture G" onClose={onClose} maxHeight="92%">
      {!done ? <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 6 }}>
        <ProgressBar value={i} max={N} label="Le test des Miss" valueLabel={'Question ' + (i + 1) + ' sur ' + N} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Badge tone="neutral">{q.theme}</Badge>{q.bonus && <Badge tone="poudre">Bonus</Badge>}</div>
        <div key={q.id} className="mp-fade" style={{ font: '500 24px/1.2 var(--font-display)', textWrap: 'pretty', minHeight: 88 }}>{q.q}</div>
        {!shown
          ? <Button block icon="eye" onClick={() => setShown(true)} style={{ height: 48 }}>Voir la réponse</Button>
          : <>
              <div className="mp-rise" style={{ padding: 16, borderRadius: 'var(--r-md)', background: 'rgba(201,165,90,.12)', border: '1px solid rgba(201,165,90,.4)' }}>
                <div className="faint" style={{ font: 'var(--text-eyebrow)', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 6 }}>Réponse</div>
                <div style={{ font: '600 18px/1.35 var(--font-ui)', color: 'var(--or-300)', textWrap: 'pretty' }}>{q.a}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Button variant="secondary" icon="x" onClick={() => answer(false)} style={{ height: 48 }}>Raté</Button>
                <Button icon="check" onClick={() => answer(true)} style={{ height: 48 }}>Je l’avais</Button>
              </div>
            </>}
        <div className="faint center">Réponds dans ta tête, puis retourne la carte. Questions du vrai test, reformulées.</div>
      </div> : <div className="mp-rise" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10, paddingBottom: 6 }}>
        <Icon name="exam" size={30} color="var(--or-300)" />
        <div style={{ font: '500 52px/1 var(--font-display)', color: 'var(--or-300)', fontVariantNumeric: 'tabular-nums' }}>{ok}/{N}</div>
        <div style={{ font: '500 20px/1.25 var(--font-display)' }}>Soit {fr(sur20)}/20 au test des Miss</div>
        {top && <div className="muted" style={{ textWrap: 'pretty' }}>{label(top.id)} a eu la meilleure note : {fr(top.note)}/20. {verdict}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 10 }}>
          <Button block icon="arrows-clockwise" onClick={again} style={{ height: 48 }}>Rejouer avec 10 autres questions</Button>
        </div>
      </div>}
    </Sheet>
  );
}

