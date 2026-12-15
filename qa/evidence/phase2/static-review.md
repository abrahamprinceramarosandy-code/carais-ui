# Phase 2 — Revue statique du code (lecture seule, 29/10/2026)

Revue faite par un agent de relecture (536 fichiers de `src/`), puis constats principaux revérifiés à la main
(marqués « revérifié »). Lint, typecheck, tests et build : voir les journaux du même dossier.

| Contrôle | Résultat | Chiffres / preuves |
|---|---|---|
| 1. Client API unique | CONFORME (réserve) | 0 `fetch`/axios/XHR hors `shared/api` ; 0 URL d'API en dur ; base = `VITE_API_BASE_URL` (`src/shared/config/env.ts:30`). Réserve : variable facultative, repli silencieux sur `window.location.origin` (`env.ts:12-14`, `client.ts:27`) |
| 2. Échappement | CONFORME | 0 `dangerouslySetInnerHTML`/`innerHTML`/`eval` ; liens `tel:`/`wa.me` validés ; `window.open` sans `opener` |
| 3. Stockage navigateur | CONFORME | 0 `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie` dans `src/` |
| 4. i18n | CONFORME (mineur) | 0 texte en dur dans le JSX, 0 reste anglais ; 23 chaînes hors i18n (14 noms de CSV, 6 noms de PDF, 3 « : » avec espace simple, `InventoryCountRow.tsx:41,118`) |
| 5. Marque | CONFORME | 0 « MadaBusiness » / « Aure » dans `src/`, `public/`, `index.html`, manifeste, README |
| 6. Badges centralisés | CONFORME | `src/shared/ui/status/status-map.ts` + `sales-status.ts`, `purchase-status.ts`, `collection-status.ts` |
| 7. Composants §7 | PARTIEL | DataTable dans 13 listes, **sans sélection de colonnes** (`src/shared/ui/DataTable.tsx:20-35`) ; fournisseur du BC = liste fixe des 100 premiers, sans recherche (`PurchaseOrderForm.tsx:114-120`) ; remises en montant sans MoneyInput (`DocumentLineFields.tsx:147-163`) |
| 8. Montants | PARTIEL | 0 `toFixed` ; aperçus en BigInt. **`formatAmount` lève une RangeError au-delà d'un entier sûr** (`src/shared/lib/format/money.ts:26`) et la quantité n'a pas de maximum (`quantity-input.ts:21`) → page d'erreur, saisie perdue |
| 9. Dates / fuseau | CONFORME | formatage via `shared/lib/format/date.ts` (Indian/Antananarivo), `todayIsoDate()` dans ce fuseau |
| 10. TypeScript | CONFORME | hors tests : 0 `any`, 0 `as`, 0 `!`, 0 `eslint-disable`, 0 `console`, 0 import entre features |
| 11. Confirmations | CONFORME | ConfirmDialog avant chaque suppression / annulation (motif obligatoire) / validation définitive ; sans confirmation : désactivation d'une condition de paiement ou d'un modèle de relance (réversible) |
| 12. Double soumission | CONFORME | 58 `mutateAsync` dans `handleSubmit`, 39 `mutate` verrouillés (`usePendingLock`) ; suppression de ligne de BC active pendant l'envoi |
| 13. Hors connexion | PARTIEL | 38 composants d'écriture vérifiés ; oubli : « Créer quand même » (`src/shared/ui/DuplicateWarning.tsx:80-88`) |
| 14. Données sensibles | CONFORME | colonnes ajoutées selon `can()` (`ProductTable.tsx:112-133`), CSV (`useStockCsv.ts:32-47`), marge (`DashboardKpis.tsx:84`) ; aucune donnée masquée seulement en CSS. Magasinier : colonne Total vide (« — ») dans la liste et le CSV des commandes |
| 15. Tests | PARTIEL | toutes les fonctions de `shared/lib` testées ; sans test : `useIdleLogout.ts`, `server-waking.ts`, `form-errors.ts`, `usePendingLock.ts`. E2E : 25 tests × 2 largeurs couvrant les 5 parcours §9, **tous sur API simulée** |
| 16. README | PARTIEL | liste des parcours E2E périmée (`README.md:58-59`), pas de configuration d'hébergement, ni CSP, ni CI, ni dépannage ; pas de `dev:mock` (MSW absent, §5.2) |
| 17. Sécurité | PARTIEL | `safeRedirect('/.//evil.com')` renvoie `//evil.com` (neutralisé aujourd'hui par React Router) ; CSV : formules neutralisées (`=`, `+`, `-`, `@`, tab, CR) ; pas de source map ; **pas de CSP** ; **mot de passe réel du compte admin de test en clair** dans `src/features/auth/pages/ProfilePage.test.tsx:129` (revérifié) |
| 18. Inactivité 30 min | PARTIEL | veille du téléphone gérée (horodatage + `visibilitychange`) ; **aucune synchronisation entre onglets** (`src/shared/auth/useIdleLogout.ts:12-51`, revérifié) : un onglet oublié appelle `POST /auth/logout` et ferme la session de l'onglet actif |
| 19. Dette | mineur | 8 fichiers > 300 lignes (`document-schema.ts` 460) ; `QuoteCreatePage`/`QuoteEditPage` doublent les pages génériques ; 59 boutons `size="sm"`/`iconSm` de 38 px (`button-styles.ts:18,21`) |

## MoneyInput (cahier §7), lecture du code `src/shared/lib/money-input.ts`, `src/shared/ui/MoneyInput.tsx`

« -500 » refusé (le « - » est ignoré) · « 1 250 000 » collé → 1250000 · « 1 250 000 Ar », « 1.250.000 »,
« 1 250 000,00 » collés → **refusés sans message** · « 12,5 » → 12 · « abc » refusé sans message · au-delà de
`Number.MAX_SAFE_INTEGER` refusé.

## Anomalies relevées par la revue statique

Reprises (avec gravité revue) dans `qa/anomalies.csv` : identifiants QA-STAT-01 à QA-STAT-25.
