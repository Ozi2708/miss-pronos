// Les fiches de Miss déjà ouvertes, gardées sur l'appareil : de quoi repérer celles qui restent à découvrir.
import { useEffect, useState } from 'react';

const KEY = 'mp-miss-vues';
const listeners = new Set();
let seen = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } })();

export function markSeen(id) {
  if (!id || seen.has(id)) return;
  seen = new Set(seen).add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch { /* rien : la session suffit */ }
  listeners.forEach((l) => l(seen));
}

export function useSeen() {
  const [s, setS] = useState(seen);
  useEffect(() => { listeners.add(setS); return () => listeners.delete(setS); }, []);
  return s;
}
