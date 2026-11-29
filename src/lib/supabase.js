import { createClient } from '@supabase/supabase-js';

// Projet Supabase « starac », partagé avec Le Grand Prono : mêmes comptes. Valeurs publiques par conception :
// la clé « publishable » identifie le projet et n'autorise rien à elle seule. La sécurité tient aux règles RLS
// de supabase/migrations (tables mf_ seulement).
const DEFAULT_URL = 'https://yfhpmsraxlrbxeuzlxen.supabase.co';
const DEFAULT_KEY = 'sb_publishable_LM--fnq0U0I5wsLHO-_QAg_kDjE7TG6';

/** Une barre oblique finale ou un chemin collé par erreur cassent les appels : on garde l'origine. */
function normalizeUrl(raw) {
  const value = raw?.trim();
  if (!value) return undefined;
  try { return new URL(value).origin; } catch { return undefined; }
}

const env = import.meta.env;
// VITE_LOCAL=1 : l'app tourne sans compte, avec un groupe de démonstration sur l'appareil (tests, démo).
export const isLocal = env.VITE_LOCAL === '1';
export const url = isLocal ? undefined : normalizeUrl(env.VITE_SUPABASE_URL || DEFAULT_URL);
const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || DEFAULT_KEY).trim();

export const supabase = !isLocal && url && key
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
