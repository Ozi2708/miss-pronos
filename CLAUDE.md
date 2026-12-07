# Miss Pronos — consignes pour Claude

Pronos et live de **Miss France 2027** (samedi 12 décembre 2026, 21h10, TF1, Arena Futuroscope) entre les joueurs du Grand Prono (Star Ac) de Val. Web app installable, pensée pour un **Google Pixel 11 Pro** (Chrome Android).

- En ligne : https://miss-pronos.vercel.app — Vercel (projet `miss-pronos`, compte Hobby de Val) republie à chaque push sur `main` ; chaque branche a son aperçu.
- Base : Supabase, projet **`starac`** (ref `yfhpmsraxlrbxeuzlxen`, eu-west-1), **partagé avec Le Grand Prono** (dépôt `Ozi2708/starac`).
- Ce dépôt est **public** : jamais de clé secrète, d'e-mail ni de donnée de joueur.

## Règles du projet partagé (demandées par Val)

1. **Ne modifier aucune table de la Star Ac** (`candidates`, `questions`, `user_predictions`, `notifications`, `leagues`, `profiles`…), ni ses fonctions ou politiques.
2. Tout ce qui est propre à Miss France est préfixé **`mf_`** (tables publiques) ou vit dans le schéma **`mf_private`** (fonctions internes). RLS sur chaque table, migrations versionnées dans `supabase/migrations/`.
3. Partagés, **en lecture seule** : les comptes (`auth.users`) et `profiles` (pseudo, avatar). Le statut admin est celui de la Star Ac : `public.is_admin()` (`profiles.role = 'admin'`).
4. Aucune clé secrète côté client : seulement la clé *publishable*, protégée par la RLS.
5. Les e-mails de connexion sont ceux du projet `starac` : ils ne doivent pas parler de la Star Ac.

## Standards de Val (à appliquer sans qu'il le redemande)

1. **V1 complète** : tout marche pour de vrai, aucun écran « bientôt disponible », aucune donnée factice dans l'app publiée (le groupe de démo n'existe qu'avec `VITE_LOCAL=1`).
2. **Pixel d'abord** : portrait, zones tactiles d'au moins 48 px, rien qui dépend du survol, marges `env(safe-area-inset-*)` avec planchers (`--safe-top`, `--safe-bottom` dans `src/app.css`).
3. **Retour Android** : le swipe depuis le bord et le bouton retour ramènent toujours à l'écran ou à l'état précédent, et ne ferment l'app que depuis l'accueil. Toute navigation passe par `src/lib/nav.js` (`navigate`, `back`, `reset`, `goTab`). Les panneaux du bas (`Sheet` du design system) et l'intro posent leur propre entrée d'historique ; `navigate` depuis un panneau ouvert le referme d'abord (le changement d'écran attend la fin du retour, pour qu'un panneau de l'écran quitté ne recule pas deux fois). Teste ce geste sur chaque écran touché.
4. **Textes en français**, tutoiement, phrases courtes, chiffres à la française. Erreurs : messages qui disent quoi faire, centralisés dans `src/lib/errors.js` (codes renvoyés par la base : `PRONOS_CLOSED`, `VOTE_CLOSED`…).
5. **Animations** : skills d'Emil Kowalski (`animate` pour construire, `review-animations` pour relire), `prefers-reduced-motion` respecté, 1 à 3 micro-interactions par écran.
6. **Avant de dire « c'est fini »** : `npm test` et `npm run build` passent, aucune erreur console, parcours principal testé en émulation mobile (mode démo), geste retour testé. **Mise en ligne : Val a donné son accord permanent** (« met en ligne, toujours ») : une fois ces vérifications passées, pousse sur `main` (Vercel republie), vérifie le déploiement et donne-lui le lien.

## Commandes

```powershell
npm install
npm run dev                           # http://localhost:5173 — ÉCRIT DANS LA VRAIE BASE
$env:VITE_LOCAL="1"; npm run dev      # mode démo : sans compte, groupe fictif et régie sur l'appareil
npm test                              # node --test : barème, classement, trophées, étapes
npm run build
```

Node.js 22.12 ou plus. Doc des librairies (React 18, Vite 8, vite-plugin-pwa 2, supabase-js 2) : utilise Context7.

## Architecture

- `src/App.jsx` — coquille : session, six onglets (vrais chemins `/`, `/miss`, `/pronos`, `/live`, `/live/top12`, `/live/top5`, `/duel`, `/classement`, plus `/regie`, `/ligues`, `/ligues/:id`), intro (première arrivée), profil, invitation dans une ligue.
- Ligues (`src/screens/Ligues.jsx`) : n'importe quel joueur crée une ligue, invite par lien `/rejoindre/CODE` (lu au démarrage par `src/lib/invite.js`, gardé sur l'appareil jusqu'à ce que le joueur soit prêt, puis `InviteSheet`) ou par code à 6 caractères. Chacun garde ses pronos : une ligue ne change que le classement. Le classement affiché (tout le groupe ou une ligue, pastilles en haut du Classement, gardé sur l'appareil) filtre `players` dans le store (`scopePlayers` dans `game.js`) : Accueil, Classement, Live et fiches suivent. Rôles : Proprio (owner), Modo (admin), membre ; le proprio qui part passe la main au premier modo, sinon au plus ancien. Les notes du jury restent communes à tout le groupe.
- `src/game.js` — le jeu, pur et testé : étapes, barème (390 pts), score, points encore possibles, départage, manches, favorites, trophées, duel Elo, étape effective.
- `src/game-duel.js` — classement des duels (Elo, 1 500 au départ, 32 au plus par duel), bilan victoires / défaites, la ligne qui explique chaque rang, et la tenue des duels (`makeDuel` : habillées contre habillées ou maillot contre maillot, même classement ; choix « Les deux / Habillées / En maillot » gardé sur l'appareil). Écran Duel : photos sur toute la largeur (format 5:8, noms dessous) et loupe sur chaque photo qui ouvre `src/components/DuelZoom.jsx` (les deux photos en grand à faire glisser, « Je choisis… »).
- `src/components/MissSheet.jsx` — fiche d'une Miss en panneau du bas (`useMissSheet()(id)`) : photos à faire glisser (portrait officiel + maillot), infos, « Pour toi », « Qui est-elle ? » (activité, parcours, cause, élection régionale, culture G, Instagram), portrait chinois ou entretien, « Le groupe », ajout au Top 12 (barre collée en bas) tant que les pronos sont ouverts. S'ouvre depuis l'onglet Les Miss, le bandeau de l'accueil (« Tout voir » mène à l'onglet), Classement → Miss et le classement des Duels.
- `src/data/fiches.json` (chargé à la demande par `src/lib/fiches.js`) — fiches des 31 candidates et notes publiées du test de culture G, d'après le dossier de Val du 29 novembre 2026 (sources TF1 Pro, TF1 Info, presse régionale). `src/data/culture-g.json` — 71 questions du vrai test, reformulées, pour « Faire le test » (`src/components/CultureQuiz.jsx`, Classement → Miss → Culture G).
- `src/store/game-store.jsx` — l'état : session, joueur, candidates, soirée (`mf_show`, en direct par Realtime), tableau du groupe (`mf_board()`, rafraîchi toutes les 20 s), mes choix. Chaque choix s'affiche tout de suite et s'enregistre en arrière-plan (le dernier gagne, nouvel essai au retour du réseau).
- `src/store/backend.js` — accès Supabase ; `src/store/local.js` — même interface en mode démo (chargé seulement si `VITE_LOCAL=1`).
- `src/screens/` — un fichier par écran : `Auth`, `Join`, `Home`, `LesMiss` (onglet « Les Miss » : grille des 31 en portrait ou en maillot, filtres Toutes / Mon Top 12 / À découvrir / Top 12 officiel, « En bref » : doyenne, benjamine, plus grandes, culture G ; les fiches déjà ouvertes sont gardées sur l'appareil par `src/lib/seen.js`), `Pronos`, `Live` (notes, revotes, fiche de notation), `Duel`, `Classement` (Joueurs, Soirée, Miss, Trophées), `Profile`, `Regie` (admins : lancer le show, « Fermer les votes » au début de chaque annonce, publier les annonces, corriger, Miss sur scène, nom du groupe, heure de fermeture). Accès admin direct : bouton Régie sur l'accueil et dans le Live, crayon « Renommer le groupe » dans le Classement. Un seul groupe pour tous les joueurs (choix de Val).
- `src/ds/` — copie du **Miss Pronos Design System** (composants en JSX, tokens). Les changements de design passent par le design system dans Claude, puis on recopie. Seule différence : `tokens/fonts.css` n'importe pas les icônes depuis un CDN (Phosphor est livré par npm).
- `public/photos/<id>.jpg` — portraits officiels des 31 candidates (pré-cachés) ; `public/photos/maillot/<id>-<n>.jpg` — photos en maillot de Saint-Martin (Laurent Vu / SIPA / TF1, crédit affiché), 2 par Miss sauf Tahiti (1), réduites à 640 px, mises en cache à la première vue ; `public/intro.mp4` — l'intro « Comment ça marche ? » (61,5 s, 1080×1920, version du 30 novembre 2026 : découvrir les Miss, duels, Top 12 et Top 3, notes et revotes en direct, classement et trophées ; musique originale synthétisée), avec `public/intro-poster.jpg`.

## Base de données (préfixe mf_)

- `mf_candidates` (31 Miss, `id` = région sans accents), `mf_show` (une ligne : `stage` -1…3, `locks_at`, résultats `top12`/`top5`/`podium`, `on_stage` = Miss que la régie met « sur scène » pendant le live, vidé à chaque annonce, `votes_closed` = la régie a fermé les votes au début de l'annonce, remis à faux par la base à chaque changement d'étape, `group_name`), `mf_players` (qui joue ; `pseudo` seulement sans profil Star Ac), `mf_pronos` (`top12`, `top3`), `mf_live` (`top12` null = reprend le prono, `top5`, `podium`), `mf_notes` (couronnes 1–5 par critère), `mf_duels` (Elo : `ratings`, `counts`, et `wins` = victoires / défaites par Miss, comptées depuis le 29 novembre 2026). Âges, noms et communes alignés sur la liste officielle TF1 Pro le 30 novembre 2026 (migration `mf_candidates_liste_officielle`).
- `mf_leagues` (`name`, `code` unique de 6 caractères sans 0/O/1/I) et `mf_league_members` (`role` owner / admin / member) : lecture réservée aux membres, écritures seulement par les fonctions `mf_create_league`, `mf_join_league`, `mf_league_preview`, `mf_my_leagues`, `mf_leave_league`, `mf_rename_league`, `mf_new_league_code`, `mf_set_league_role`, `mf_remove_league_member`, `mf_delete_league` (codes d'erreur `NOT_PLAYER`, `LEAGUE_NAME`, `LEAGUE_LIMIT` (10 ligues créées), `LEAGUES_MAX` (30 ligues), `LEAGUE_FULL` (100 membres), `INVALID_CODE`, `FORBIDDEN`, `NOT_MEMBER`). Quitter Miss Pronos fait sortir de ses ligues (cascade, succession par déclencheur).
- Étapes : -1 avant le show, 0 défilés (pronos fermés), 1 Top 12 annoncé, 2 Top 5 annoncé, 3 couronnement. Les pronos ferment aussi seuls à `locks_at`. Pendant le live, `votes_closed` verrouille le revote en cours (les notes restent ouvertes) : `votesClosed()` dans `game.js`, bandeau « Votes fermés · annonce en cours » dans le Live.
- Les triggers de `mf_private` refusent tout choix hors délai ou incohérent. `mf_board()` (security definer) renvoie le groupe en masquant ce qui pourrait servir à copier : pronos avant leur fermeture, chaque revote avant l'annonce qui le clôt, notes des autres (seulement des moyennes).
- Les points ne sont pas stockés : `game.js` les calcule pour tout le monde à partir de `mf_board()` et des résultats de la régie.
- Auth (réglages du projet `starac`, partagés) : Site URL = Le Grand Prono, à ne pas changer ; URL de redirection ajoutées pour Miss Pronos : `https://miss-pronos.vercel.app/**` et `https://miss-pronos-*-demoulinvalentin27-9017s-projects.vercel.app/**` (aperçus). E-mails : modèles par défaut de Supabase (aucune mention de la Star Ac ; les personnaliser demande un SMTP et toucherait aussi la Star Ac). « Confirm email » est désactivé depuis le 7 décembre 2026 (choix de Val) : le service d'e-mails gratuit de Supabase n'envoyait que 2 e-mails par heure pour toute la base et bloquait les connexions ; sans confirmation, la création de compte avec mot de passe est immédiate et la limite horaire saute. Pour remettre la confirmation, il faut d'abord brancher un SMTP (Brevo, Gmail dédié…).
- Les migrations `mf_` s'appliquent par le MCP Supabase (comme la Star Ac). Ne lance jamais de requête qui modifie les données des joueurs sans l'accord de Val.
