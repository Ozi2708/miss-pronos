// Des erreurs qui disent quoi faire, en français.
const CODES = {
  AUTH_REQUIRED: 'Ta session a expiré. Reconnecte-toi.',
  PRONOS_CLOSED: 'Les pronos sont fermés : la cérémonie a commencé. Rendez-vous dans le Live pour les revotes.',
  VOTE_CLOSED: 'Ce vote est fermé : l’annonce a commencé. Ton dernier choix enregistré compte.',
  TOP3_NOT_IN_TOP12: 'Ton Top 3 se choisit parmi ton Top 12.',
  TOP5_NOT_IN_TOP12: 'Le Top 5 doit venir du Top 12 publié.',
  PODIUM_NOT_TOP5: 'Le podium reprend les 5 finalistes, dans l’ordre.',
  RESULT_MISSING: 'Il manque des Miss pour publier cette étape.',
  INVALID_PICK: 'Ce choix n’est pas valable. Recharge l’app et recommence.',
  NOT_PLAYER: 'Rejoins d’abord Miss Pronos, puis réessaie.',
  LEAGUE_NAME: 'Le nom de la ligue fait entre 2 et 40 caractères.',
  LEAGUE_LIMIT: 'Tu as déjà créé 10 ligues : supprimes-en une pour en créer une autre.',
  LEAGUES_MAX: 'Tu es déjà dans 30 ligues : quittes-en une pour en rejoindre une autre.',
  LEAGUE_FULL: 'Cette ligue est complète : 100 joueurs au plus.',
  INVALID_CODE: 'Ce code ne mène à aucune ligue. Redemande-le : il a peut-être changé.',
  FORBIDDEN: 'Tu n’as pas les droits pour ça dans cette ligue.',
  NOT_MEMBER: 'La ligue a changé entre-temps : la liste est à jour, réessaie.',
};

export function explain(error) {
  const raw = (error && (error.message || error.error_description || error.error || error.code)) || String(error || '');
  const code = Object.keys(CODES).find((c) => raw.includes(c));
  if (code) return CODES[code];
  if (/invalid login credentials/i.test(raw)) return 'E-mail ou mot de passe incorrect. Tu peux aussi recevoir un lien de connexion.';
  if (/email not confirmed/i.test(raw)) return 'Ton adresse n’est pas encore confirmée : ouvre le lien reçu par e-mail (regarde dans les indésirables).';
  if (/already registered|already been registered/i.test(raw)) return 'Ce compte existe déjà : connecte-toi.';
  if (/password should be|weak password|at least 6/i.test(raw)) return 'Choisis un mot de passe d’au moins 8 caractères.';
  if (/same_password|different from the old password|should be different/i.test(raw) || error?.code === 'same_password') return 'C’est déjà ton mot de passe : il est bon tel quel.';
  if (/reauthentication/i.test(raw) || error?.code === 'reauthentication_needed') return 'Pour changer ton mot de passe, reconnecte-toi d’abord avec un lien par e-mail, puis recommence.';
  // Limite d'e-mails de connexion pour toute l'appli (par heure, pas par personne) : inutile de réessayer tout de suite.
  if (/email rate limit|over_email_send_rate_limit/i.test(raw) || error?.code === 'over_email_send_rate_limit') {
    return 'Trop d’e-mails de connexion envoyés cette heure-ci, pour tout le monde. Inutile de réessayer tout de suite : si tu as un mot de passe, utilise l’onglet « Mot de passe », sinon réessaie dans une heure.';
  }
  // Même adresse redemandée trop vite : Supabase dit combien de secondes attendre.
  const wait = raw.match(/security purposes.*?(\d+)\s*seconds?/i);
  if (wait) return 'Un lien vient de partir vers cette adresse : attends ' + wait[1] + ' secondes avant d’en redemander un (et regarde dans les indésirables).';
  if (/rate limit|too many|security purposes/i.test(raw)) return 'Trop de demandes d’un coup. Réessaie dans une minute.';
  if (/invalid email|unable to validate email/i.test(raw)) return 'Cette adresse e-mail est invalide.';
  if (/jwt|invalid api key|refresh token/i.test(raw)) return 'Ta session a expiré. Reconnecte-toi.';
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return navigator.onLine === false ? 'Pas de réseau : rien n’a été enregistré. Ça repart dès que tu retrouves du réseau.' : 'Le serveur ne répond pas : rien n’a été enregistré. Réessaie dans un instant.';
  }
  if (/row-level security|permission denied/i.test(raw)) return 'Action refusée : reconnecte-toi.';
  return 'Ça n’a pas marché. Réessaie dans un instant.';
}
