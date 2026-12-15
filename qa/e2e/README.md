# Recette QA sur l'API réelle (`qa/e2e`)

Base de non-régression de la recette du 29/10/2026. Contrairement à `tests/e2e` (API simulée), ces tests
parlent à la **vraie API** et créent des données préfixées `QA-` dans l'entreprise de test.

## Prérequis

1. Le front tourne sur `http://localhost:5173` (`npm run dev`) : seule origine acceptée par le CORS de l'API.
2. Les comptes QA existent (voir `qa/data-log.md`) et leur mot de passe est dans la variable `QA_PWD`.
3. Sessions préparées (une fois par poste, appareil de confiance valable 30 jours) :

   ```sh
   QA_PWD=… node qa/e2e/setup-sessions.mjs                     # comptes QA (code lu dans devCode du serveur de test)
   QA_ADMIN_ID=… QA_ADMIN_PWD=… QA_OTP_ADMIN=123456 node qa/e2e/setup-sessions.mjs admin
   ```

   Le script repart du cookie d'appareil reconnu de `qa/.auth/<rôle>.json` : pas de code tant que l'appareil est
   reconnu (30 jours). Sinon, fournir le code reçu : `QA_OTP_SALES_A=…`, `QA_OTP_ADMIN=…` (`devCode` n'est plus renvoyé
   par l'API depuis le 30/10).

4. Pour `pwa-a11y.spec.ts` (partie PWA) : build de production servi avec un proxy de l'API :

   ```sh
   VITE_API_BASE_URL= VITE_API_PROXY_TARGET=https://carais-api.onrender.com npx vite build --outDir qa/.build --emptyOutDir
   VITE_API_BASE_URL= VITE_API_PROXY_TARGET=https://carais-api.onrender.com npx vite preview --outDir qa/.build --port 4180 --strictPort
   ```

## Lancer

```sh
npx playwright test -c qa/e2e/playwright.config.ts                    # tout (≈ 45 min, l'API gratuite est lente)
npx playwright test -c qa/e2e/playwright.config.ts crawl.spec.ts --workers=4 --fully-parallel
npx playwright test -c qa/e2e/playwright.config.ts roles-data.spec.ts nav.spec.ts --workers=3 --fully-parallel
```

Donner un `--output` différent à deux exécutions simultanées (sinon la seconde efface les traces de la première).

| Fichier               | Contenu                                                                                                                                                            | Écrit dans l'API ?                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `crawl.spec.ts`       | 48 écrans × rôles × largeurs : accès (cahier §2.1), débordement, console, axe, captures                                                                            | non                                              |
| `nav.spec.ts`         | menus par rôle, barre basse, bouton « + »                                                                                                                          | non                                              |
| `roles-data.spec.ts`  | prix d'achat / de vente / marge selon le rôle (écran, DOM, API, CSV), cloisonnement entre commerciaux, 403                                                         | non                                              |
| `states.spec.ts`      | chargement, vide, erreur + Réessayer, hors connexion, 401/403/404/422/500, serveur lent                                                                            | non (422 refusé)                                 |
| `auth.spec.ts`        | connexion, mot de passe oublié, redirections, « Rester connecté », inactivité, deux onglets, profil, déconnexion partout, compte désactivé, blocage après 5 échecs | oui (QA-Verrou, QA-Desactive)                    |
| `sales-chain.spec.ts` | devis → commande → BL partiel → facture → paiement partiel                                                                                                         | oui (nouvelle chaîne à chaque passage)           |
| `modules.spec.ts`     | stock, photo, comparatif et réception, relance, accueil, recherche, fuseau, fiche et formulaire client, TVA, logo                                                  | oui (données QA ; TVA remise à l'état d'origine) |
| `deploy-smoke.spec.ts` | production `https://app.carais.org` : connexion, 6 écrans, PDF, PWA, CSP (`QA_RESOLVE=<IP>` si le DNS du poste n'est pas à jour) | non |
| `pwa-a11y.spec.ts`    | PWA installable, cache sans `/api`, clavier, focus des fenêtres, cibles tactiles                                                                                   | non                                              |

`auth.spec.ts` bloque QA-Verrou 15 minutes (dernier test) et désactive QA-Desactive.
Résultats : `qa/evidence/` (JSON par écran, captures) ; traces des échecs : `qa/test-results/`.

## Échecs attendus (anomalies encore ouvertes au 30/10/2026)

Ces tests échouent tant que l'anomalie n'est pas corrigée ; ils servent de test de non-régression du correctif.

| Test | Anomalie |
|---|---|
| `states.spec.ts` « 404 » (`/clients/pas-un-uuid`) | QA-019 |
| `pwa-a11y.spec.ts` « fenêtre modale » (focus non rendu) et « cibles tactiles » | QA-031, QA-032 |

Les tests ont été corrigés après la recette pour trois sélecteurs (carte mobile masquée, menu « … », bouton « Une
partie ») ; les étapes concernées ont été vérifiées à la main le 29/10 (preuves dans `qa/evidence/phase4/`).

`npm run format:check` lit aussi `qa/` : ajouter `qa/evidence` et `qa/test-results` au `.prettierignore` du projet si
ces dossiers sont versionnés.
