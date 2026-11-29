// Partage natif (feuille de partage Android), sinon copie dans le presse-papiers.
export async function share({ title, text, url }) {
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return 'shared'; }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText([text, url].filter(Boolean).join('\n'));
    return 'copied';
  } catch {
    return 'failed';
  }
}

export const appUrl = () => (typeof location !== 'undefined' ? location.origin : 'https://miss-pronos.vercel.app');
