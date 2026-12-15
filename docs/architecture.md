# Architecture frontend

## Arborescence

```
src/
├── app/                      # Assemblage, aucune logique métier
│   ├── main.tsx              # Point d'entrée
│   ├── providers.tsx         # QueryClient, i18n, Toaster, AuthProvider
│   ├── router.tsx            # createBrowserRouter, routes lazy, garde d'auth et de rôle
│   └── layouts/              # AppShell (Sidebar + Topbar | MobileHeader + BottomNav), AuthLayout
├── features/                 # Un dossier par module du cahier des charges
│   ├── auth/                 # connexion, OTP, mot de passe, invitation, profil
│   ├── settings/             # entreprise, documents, TVA, conditions, utilisateurs, catégories, unités
│   ├── customers/
│   ├── stock/                # produits, mouvements, ajustements, inventaires, alertes (une seule feature :
│   │                         #   la fiche produit affiche les mouvements, sans import entre features)
│   ├── sales/                # devis, commandes, BL, factures, paiements (sous-dossiers par document)
│   ├── purchases/
│   ├── collections/          # recouvrement (« À encaisser »)
│   ├── search/               # recherche globale (barre du haut)
│   ├── alerts/               # cloche des alertes
│   └── dashboard/
│       └── <feature>/
│           ├── api/          # keys.ts, queries.ts (useXxx), mutations.ts, types.ts (dérivés de schema.d.ts)
│           ├── components/   # composants propres à la feature
│           ├── hooks/
│           ├── pages/        # un fichier par route, export default (lazy)
│           ├── schemas/      # schémas Zod des formulaires
│           └── index.ts      # API publique de la feature (routes)
├── shared/
│   ├── api/                  # client.ts, errors.ts, schema.d.ts (GÉNÉRÉ), server-waking.ts, pagination.ts
│   ├── auth/                 # session (useMe), permissions.ts (can), RequireAuth, RequireRole, useIdleLogout
│   ├── config/env.ts         # lecture + validation Zod de import.meta.env
│   ├── i18n/                 # init i18next, locales/fr/{common,auth,customers,...}.json
│   ├── lib/                  # fonctions pures testées : format/{money,date,phone}.ts, calc/{line,totals}.ts
│   ├── hooks/                # useDebounce, useOnlineStatus, useUrlState, useMediaQuery
│   └── ui/                   # design system : Button, StatusBadge, MoneyInput, DataTable, Dialogs, états…
├── mocks/                    # MSW : browser.ts, handlers/<module>.ts, fixtures/
└── index.css                 # @theme (tokens) — voir docs/design-system.md
tests/e2e/                    # Playwright : parcours, rôles, audit axe ; support/fake-api.ts = API simulée typée
```

Règles de dépendance : `app → features → shared`. Une feature n'importe pas une autre feature ;
ce qui est partagé remonte dans `shared/`. Import absolu `@/` (alias vers `src/`).

## Client API (`src/shared/api/client.ts`)

```ts
import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';
import { env } from '@/shared/config/env';
import { serverWaking } from './server-waking';
import { onUnauthorized } from '@/shared/auth/session-events';

const middleware: Middleware = {
  onRequest({ request }) {
    serverWaking.track(request); // affiche « Le serveur démarre… » si > 5 s
  },
  onResponse({ request, response }) {
    serverWaking.untrack(request);
    const isAuthRoute = new URL(request.url).pathname.includes('/auth/');
    if (response.status === 401 && !isAuthRoute) onUnauthorized(); // → /connexion?redirect=…
    return response;
  },
};

export const api = createClient<paths>({ baseUrl: env.apiBaseUrl, credentials: 'include' });
api.use(middleware);
```

`src/shared/api/errors.ts` : une classe `ApiError` (status, message, `fieldErrors`, `duplicates`) construite par un
parseur **tolérant** du corps d'erreur, et `unwrap()` qui transforme `{ data, error, response }` en valeur ou en
`ApiError`. Les composants ne voient jamais un `Response` brut.

## Données serveur (TanStack Query)

```ts
// features/customers/api/keys.ts
export const customerKeys = {
  all: ['customers'] as const,
  list: (q: CustomerListQuery) => [...customerKeys.all, 'list', q] as const,
  detail: (id: string) => [...customerKeys.all, 'detail', id] as const,
};

// features/customers/api/types.ts
import type { paths } from '@/shared/api/schema';
export type CustomerListQuery = NonNullable<paths['/api/v1/customers']['get']['parameters']['query']>;

// features/customers/api/queries.ts
export function useCustomers(query: CustomerListQuery) {
  return useQuery({
    queryKey: customerKeys.list(query),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/customers', { params: { query }, signal })),
    placeholderData: keepPreviousData, // pas de flash pendant la pagination
  });
}
```
- Mutations : `useMutation` + `invalidateQueries` des clés concernées ; afficher la réponse de l'API (statut, totaux,
  encours), pas un calcul local. Racines des clés : `QUERY_ROOTS` (`shared/api/query-roots`), utilisées par les
  `keys.ts` et pour rafraîchir un autre module sans l'importer ; `invalidateSummaries` (accueil + cloche) après toute
  écriture métier.
- Listes : `LIST_PAGE_SIZE`, `readPage`, `readIsoDate`, `fromUrl`, `SortOrder` (`shared/lib/url-list`). Chaque liste
  expose une fonction `fetchXxx(query)` partagée par son hook et par l'export CSV.
- QueryClient : `retry` 1 (0 pour 4xx), `staleTime` 30 s, `refetchOnWindowFocus` désactivé (réseau mobile).
- État d'URL : page, filtres, tri et recherche dans les search params (`useUrlState`) → liens partageables, retour arrière correct.

## Formulaires
React Hook Form + `zodResolver`. Sur `ApiError` 422 : `applyFieldErrors(error, setError, CHAMPS)` (`shared/api/form-errors`)
reporte les erreurs sur les champs ; le bandeau ne montre le `message` global que si **aucun** champ n'a reçu d'erreur
(sinon la même erreur s'affiche deux fois). Messages d'erreur Zod traduits via i18n.

**Pas de double soumission** : bouton `loading={isSubmitting}` avec `await mutation.mutateAsync(...)` dans
`handleSubmit` (le formulaire reste verrouillé de la validation à la réponse). TanStack Query ne rend `isPending` qu'au
tick suivant : hors React Hook Form (`ConfirmDialog`, boutons « Créer quand même »…), utiliser
`usePendingLock(mutation.isPending)` (`shared/hooks`), qui bloque dès le clic.

Hors connexion : toute action d'écriture est `disabled={!online}` (`useOnlineStatus`). La déconnexion utilise
`networkMode: 'always'` (sinon TanStack Query la met en pause et elle n'aboutit jamais).

## Session et rôles
- `useSession()` = `GET /auth/me` (query `['session']`, données `{ user } | { user: null, reason }`) ; `useCurrentUser()` sous
  `RequireAuth`. C'est la seule source pour le rôle, l'entreprise et `currencyDecimals` (voir ADR 0002).
- `RequireAuth` (redirige vers `/connexion?redirect=`) et `RequireRole` sur les routes ; `can(role, permission)` pour
  les boutons, colonnes et menus. Matrice dans `shared/auth/permissions.ts` (`as const satisfies Record<Permission, readonly Role[]>`).
- `useIdleLogout(IDLE_TIMEOUT_MINUTES)` : déconnexion après 30 minutes d’inactivité (cahier §5.2), quel que soit `sessionTimeoutMinutes`.
  L’inactivité est comptée sur **tous les onglets** (`shared/auth/idle-timer`, BroadcastChannel : horodatages seulement,
  rien en stockage) : un onglet oublié ne ferme pas la session d’un onglet où l’on travaille ; avant de se déconnecter,
  l’onglet demande aux autres leur dernière activité.
- Profil : bouton « Se déconnecter de tous les appareils » → `POST /auth/logout-all`.

## Montants et formats (`shared/lib/format`)
```ts
export function formatMoney(minor: number, decimals: number, suffix = 'Ar'): string {
  const value = minor / 10 ** decimals;
  const n = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    .format(value)
    .replace(/ /g, ' '); // espace insécable homogène
  return `${n} ${suffix}`;
}
```
- Calculs d'aperçu en **entiers** (`Math.round` à chaque étape, règle d'arrondi à confirmer avec le backend), testés.
- Dates : `Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo' })` → `jj/mm/aaaa`, `HH:mm`.
- Téléphone : `libphonenumber-js` (pays `MG`), saisie tolérante `034…`, affichage `+261 34 12 345 67`, lien `tel:` et `https://wa.me/261…`.

## Routes (URLs en français)
`/connexion` (identifiants puis code OTP) · `/mot-de-passe-oublie` (identifiant puis code + nouveau mot de passe) ·
`/invitation?token=` (lien de l’API, `/invitation/:token` accepté) · `/` (Accueil) ·
`/ventes` (→ `/ventes/devis`, magasinier → `/ventes/livraisons`) · `/ventes/devis` (`/nouveau?client=`, `/:id`, `/:id/modifier`) ·
`/ventes/commandes` (`/nouvelle?client=`, `/:id`, `/:id/modifier`, `/:id/livrer`) · `/ventes/livraisons` (`/:id`, `/:id/modifier`) ·
`/ventes/factures` (`/nouvelle?client=`, `/:id`, `/:id/modifier`, `/:id/encaisser`) · `/ventes/paiements` · `/ventes/encaisser` ·
`/a-encaisser` · `/clients` · `/clients/:id` ·
`/stock` · `/stock/produits/:id` · `/stock/inventaires/:id` · `/achats` … · `/parametres/{entreprise,factures,equipe,conditions-de-paiement,categories-et-unites}` · `/profil`.
Chaque page est chargée en `lazy` (budget 300 Ko), **toujours via `lazyPage(() => import(...))`**
(`shared/router/lazy-page`) : la forme objet `lazy: { Component }` de React Router 8.4 avale l'échec de chargement
(hors connexion, nouvelle version) et laisse une page blanche. Une erreur de page s'affiche dans la coquille
(`RouteErrorPage`, menus conservés), avec un message propre au hors connexion et un rechargement au retour du réseau. Les graphiques (dashboard, historique des prix) sont des SVG maison
ou une lib chargée en lazy.

## PWA
`vite-plugin-pwa` : manifeste (nom = `VITE_APP_NAME`, couleurs du logo (ADR 0002) : `theme_color` = `ink` `#0D2E43`,
`background_color` = `canvas` `#F4F6F8` ; les valeurs des maquettes « Aure » ne s'appliquent plus), icônes
192/512 + maskable), précache de la coquille uniquement, **aucun cache des appels `/api`**
(`navigateFallbackDenylist: [/^\/api\//]`), invite « Nouvelle version disponible » (`registerType: 'prompt'`).

En place depuis le 27/10 (`vite.config.ts`) : `injectRegister: false`, enregistrement par `useRegisterSW` dans
`app/layouts/UpdatePrompt` (bandeau au-dessus des autres, « Mettre à jour » / « Plus tard », vérification d'une
nouvelle version toutes les heures), aucun `runtimeCaching`, service worker désactivé en dev. Le précache contient
tous les écrans : un écran jamais ouvert s'affiche hors connexion (bandeau « Pas de connexion internet »).
Tests : `tests/e2e/pwa.spec.ts` (manifeste, cache sans `/api`, navigation hors connexion) ; ailleurs, Playwright bloque
le service worker (`serviceWorkers: 'block'`) pour ne pas gêner l'API simulée.

**Premier chargement** (cahier §3.2) : le JS initial ne contient que les textes `common` et `auth` ; ceux des modules
(`shared/i18n/app-locales.ts`) arrivent avec la coquille connectée (`appShell` dans `app/router.tsx`, en parallèle de
l'écran). Le plugin `preloadFirstScreen` (`vite.config.ts`) ajoute en `modulepreload` les fichiers de l'écran de
connexion, sinon découverts après l'exécution du JS principal. `main.tsx` demande `/auth/me` dès le démarrage, et
`index.html` ouvre la connexion à l'API (`preconnect`).

## Configuration de référence

`vite.config.ts` (Vite 8) : alias, serveur et proxy en place (ci-dessous) ; reste à ajouter `VitePWA(...)`.
```ts
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''); // nécessaire pour lire VITE_API_PROXY_TARGET ici
  return {
    plugins: [react(), tailwindcss() /*, VitePWA(...) */],
    server: { /* voir ci-dessous */ },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  };
});
```
```ts
server: {
  host: 'localhost',
  port: 5173,
  strictPort: true, // si 5173 est pris, Vite échoue au lieu de passer sur 5174 (refusé par le CORS)
  proxy: env.VITE_API_PROXY_TARGET
    ? { '/api': { target: env.VITE_API_PROXY_TARGET, changeOrigin: true, cookieDomainRewrite: 'localhost' } }
    : undefined,
},
resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
```

Alias dans `tsconfig.app.json` (TypeScript 6) : `"paths": { "@/*": ["./src/*"] }` **sans** `baseUrl`
(`baseUrl` est déprécié en TS 6 : erreur TS5101). Le tsconfig actuel a déjà `strict` (activé par défaut en TS 6),
`verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals/Parameters` et `allowImportingTsExtensions`.
Les tests Vitest et Playwright auront besoin de leur propre tsconfig, ou d'un `include` élargi (`tests/`).

Scripts `package.json` :
```json
{
  "dev": "vite",
  "dev:mock": "vite --mode mock",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "typecheck": "tsc -b",
  "lint": "eslint .",
  "format": "prettier --write .",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "api:types": "node scripts/api-types.mjs",
  "size": "vite build && size-limit"
}
```

Qualité : **migration depuis oxlint** (template Vite) : `npm uninstall oxlint`, supprimer `.oxlintrc.json`,
`"lint": "eslint ."`. Puis ESLint, dernière version stable (flat config `eslint.config.js`), avec `typescript-eslint` *strictTypeChecked*, `react-hooks`, `jsx-a11y`,
`@tanstack/eslint-plugin-query`, règle `no-restricted-syntax` contre `fetch(` hors `shared/api` ; Prettier +
`prettier-plugin-tailwindcss` ; `husky` + `lint-staged` en pre-commit ; `size-limit` (300 Ko gzip) ;
Lighthouse CI sur la recette.
