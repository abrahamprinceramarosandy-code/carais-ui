# Carais — Frontend

Application web installable (PWA, mobile first) de gestion pour PME malgaches : clients, ventes, stock, achats,
recouvrement et tableau de bord. Ce dépôt contient uniquement le frontend ; il consomme l'API REST Carais
(documentation : https://carais-api.onrender.com/docs).

## Prérequis

- Node.js ≥ 22.13 et npm
- Ouvrir l'application sur **http://localhost:5173** (seule origine autorisée par le CORS de l'API ; `127.0.0.1` est refusé)

## Installation

```bash
npm install
cp .env.example .env   # puis compléter si besoin
```

## Variables d'environnement

| Variable                | Rôle                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `VITE_APP_NAME`         | Nom affiché (titre, textes). Obligatoire.                                                                           |
| `VITE_API_BASE_URL`     | Origine de l'API **sans** `/api/v1` (ex. `https://carais-api.onrender.com`). Vide = même origine (proxy).           |
| `VITE_API_PROXY_TARGET` | Active le proxy de dev `/api` vers cette cible (navigateurs qui bloquent le cookie tiers : Safari, Firefox strict). |
| `VITE_DEFAULT_COUNTRY`  | Pays des numéros saisis sans indicatif (`MG`).                                                                      |
| `VITE_SUPPORT_CONTACT`  | Contact affiché sous le formulaire de connexion (masqué si vide).                                                   |

Tout ce qui commence par `VITE_` est intégré au code envoyé au navigateur : **aucun secret** dans ces variables.

## Commandes

| Commande                          | Effet                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Serveur de développement sur http://localhost:5173 (port strict)                                                                                        |
| `npm run build`                   | Vérification des types puis build de production dans `dist/`                                                                                            |
| `npm run preview`                 | Sert le build sur http://localhost:4173                                                                                                                 |
| `npm run typecheck`               | Vérification TypeScript                                                                                                                                 |
| `npm run lint`                    | ESLint (règles strictes, accessibilité, React, TanStack Query)                                                                                          |
| `npm run format` / `format:check` | Prettier (avec tri des classes Tailwind)                                                                                                                |
| `npm run test` / `test:watch`     | Tests unitaires et de composants (Vitest)                                                                                                               |
| `npm run test:e2e`                | Parcours E2E et audit d'accessibilité (Playwright, build sur 4173)                                                                                      |
| `npm run api:types`               | Régénère `src/shared/api/schema.d.ts` depuis la spec OpenAPI de l'API (identifiants de la doc dans `.env.local` : `API_DOCS_USER`, `API_DOCS_PASSWORD`) |
| `npm run pwa:icons`               | Régénère les icônes PNG de la PWA (`public/`) depuis `src/assets/brand/carais-symbole.svg` (Chromium de Playwright)                                     |
| `npm run size`                    | Build puis contrôle du budget : JS chargé par `index.html` (écran de connexion) < 300 Ko gzip (`.size-limit.mjs`)                                       |

Avant chaque pull request : `npm run typecheck && npm run lint && npm run test` (et `npm run test:e2e` si un
parcours est touché).

## Tests E2E (Playwright)

- Premier lancement : `npx playwright install chromium`.
- `npm run test:e2e` construit l'application puis la sert sur http://localhost:4173 (`vite preview`) ; le serveur de
  dev sur 5173 n'est pas touché. Chaque test s'exécute sur ordinateur (1440 px) et sur mobile (Pixel 7).
- **L'API est simulée** dans le navigateur (`tests/e2e/support/fake-api.ts`, réponses typées par `schema.d.ts`) :
  la connexion réelle demande un code SMS à chaque nouveau navigateur, et les parcours créeraient des documents dans
  l'entreprise de test. Une route non simulée fait échouer le test (rien ne part vers l'API réelle).
- Parcours couverts : connexion avec code, client → devis → commande, inventaire, menus et prix selon les 4 rôles,
  audit axe (WCAG 2.1 AA) de chaque écran. Rapport HTML en CI : `playwright-report/`.
- Les identifiants fictifs de la fausse API sont dans le code de test ; aucun compte réel n'y figure.

## Structure

```
src/
├── app/        # assemblage : point d'entrée, providers, routeur, layouts (coquille, écrans d'authentification)
├── features/   # un dossier par module (auth, customers, sales…) : api, components, hooks, pages, schemas
├── shared/     # partagé : client API, session et droits, i18n, formats, composants du design system
├── assets/     # logos Carais (SVG)
└── index.css   # tokens de la charte (Tailwind v4, @theme)
```

Documentation détaillée : `docs/architecture.md` (architecture), `docs/api.md` (contrat d'API),
`docs/design-system.md` (charte et composants), `docs/progress.md` (avancement), `docs/decisions/` (choix techniques).

## Déploiement

`npm run build` produit des fichiers statiques (`dist/`) à servir derrière un hébergement qui renvoie `index.html`
pour toutes les routes (application monopage).

- **Domaine** : front sur `https://app.carais.org`, API sur `https://api.carais.org` (même site : le cookie de session
  n'est pas « tiers » ; origine autorisée par le CORS de l'API). Variables de build : `VITE_APP_NAME=Carais`,
  `VITE_API_BASE_URL=https://api.carais.org`.
- **PWA** : le build contient `sw.js`, `workbox-*.js` et `manifest.webmanifest`. Servir `sw.js` et `index.html` avec
  `Cache-Control: no-cache` (sinon les nouvelles versions tardent à être proposées) ; les fichiers de `assets/`
  (noms versionnés) peuvent être mis en cache un an (`immutable`). HTTPS obligatoire (sauf `localhost`).
- **Mise à jour** : une nouvelle version n'est pas imposée ; un bandeau « Une nouvelle version est disponible »
  propose de recharger (rien n'est perdu sans l'accord de l'utilisateur).

### Netlify (en place depuis le 30/10/2026)

- Site **carais-app** (équipe de Prince), domaine **`app.carais.org`** : enregistrement `CNAME app →
carais-app.netlify.app` dans la zone DNS de `carais.org` chez Gandi ; certificat HTTPS Let's Encrypt géré par Netlify.
- `netlify.toml` porte tout : commande de build, variables de build (`VITE_APP_NAME`, `VITE_API_BASE_URL`,
  `VITE_DEFAULT_COUNTRY`), renvoi de toutes les adresses vers `index.html`, cache d'un an sur `assets/`, en-têtes de
  sécurité (CSP, HSTS, `X-Frame-Options`…). Si l'adresse de l'API change, mettre à jour la CSP (`connect-src`, `img-src`).
- **Publier depuis le poste** (sans dépôt git) : `npx netlify-cli login` une fois, puis
  `npx netlify-cli deploy --prod` (la CLI lit `netlify.toml` et refait le build). Si `npx` échoue sur « Lock compromised » (npm 11.6 sous
  Windows, installation trop longue), installer la CLI à part : `npm install --prefix <dossier> netlify-cli`, puis
  `node <dossier>/node_modules/netlify-cli/bin/run.js deploy --prod` depuis Carais-UI. `--no-build --dir dist` publie un
  `dist/` déjà construit. Sans `--prod` : version de test, accessible seulement aux membres de l'équipe Netlify.
- **Accès** : la protection « Netlify login » ne couvre que les versions de test (`sso_login_context = non_production`) ;
  la production est publique.
- Une fois le dépôt GitHub créé : le relier au site (Netlify › Site configuration › Build & deploy) pour publier à
  chaque fusion sur `main`.
- `https://carais-app.netlify.app` redirige (301) vers `https://app.carais.org` : l'API refuse toute autre origine.
- **Badge « Powered by Netlify »** : l'offre gratuite injecte `/.netlify/scripts/hud` dans chaque page ; la CSP bloque
  ses scripts en ligne (le badge ne s'affiche pas, la console signale le blocage). Pour un badge visible : ajouter le
  hash indiqué dans la console à `script-src` ; pour ne plus avoir de badge : offre payante ou autre hébergeur.
- **Contrôle après publication** : `QA_PWD=… npx playwright test -c qa/e2e/playwright.config.ts deploy-smoke.spec.ts`.
- Variable non définie par `netlify.toml` : `VITE_SUPPORT_CONTACT` (numéro sous la connexion), à ajouter dans
  Netlify › Environment variables si on veut l'afficher.
