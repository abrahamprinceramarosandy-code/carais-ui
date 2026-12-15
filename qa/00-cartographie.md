# Cartographie du frontend Carais V1 (recette du 29/10/2026)

Sources : `src/app/router.tsx`, `src/features/*/index.ts`, `src/shared/auth/permissions.ts`, cahier des charges
(`docs/specs/cahier-des-charges.md`, v1.0 du 01/01/2026, « MadaBusiness OS » = Carais), spec OpenAPI
(`src/shared/api/schema.d.ts`, 140 chemins / 184 opérations au 27/10). Vérification d'accès : `qa/evidence/phase4/crawl/`.

## Stack et structure

React 19.2 · Vite 8 · TypeScript 6 strict · Tailwind 4.3 · React Router 8 (routes `lazyPage`) · TanStack Query 5 ·
openapi-fetch (client unique `src/shared/api/client.ts`, `credentials: 'include'`) · React Hook Form + Zod 4 ·
i18next (9 espaces de noms) · Radix · vite-plugin-pwa 2 · Vitest (94 fichiers, 586 tests) · Playwright (10 fichiers
sur API simulée). Architecture par fonctionnalité : `src/features/{auth,settings,customers,stock,sales,purchases,
collections,dashboard,search,alerts}`, partagé dans `src/shared`, assemblage dans `src/app`.
Session : cookie httpOnly `carais_sid` (+ `carais_device` pour l'appareil de confiance), `GET /auth/me`.

## Écrans livrés (55 routes)

| Module (cahier)       | Routes                                                                                                                                                                                                                                                                                             | Rôles (front)                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Authentification §6.1 | `/connexion` (identifiants puis code OTP), `/mot-de-passe-oublie` (code + nouveau mot de passe), `/invitation?token=` et `/invitation/:token`, `/profil`                                                                                                                                           | public / tous                                                            |
| Paramètres §6.2       | `/parametres/entreprise`, `/factures` (documents, TVA, numérotation), `/equipe`, `/conditions-de-paiement`, `/categories-et-unites`, `/relances` (modèles)                                                                                                                                         | ADMIN                                                                    |
| Clients §6.3          | `/clients`, `/clients/nouveau`, `/clients/:id` (Informations, Contacts, Historique), `/clients/:id/modifier`                                                                                                                                                                                       | lecture ADMIN, SALES, MANAGER ; écriture ADMIN, SALES                    |
| Ventes §6.4           | `/ventes/devis` (+ `nouveau`, `:id`, `:id/modifier`), `/ventes/commandes` (+ `nouvelle`, `:id`, `:id/modifier`, `:id/livrer`), `/ventes/livraisons` (+ `:id`, `:id/modifier`), `/ventes/factures` (+ `nouvelle`, `:id`, `:id/modifier`, `:id/encaisser`), `/ventes/paiements`, `/ventes/encaisser` | ADMIN, SALES, MANAGER ; WAREHOUSE : commandes (lecture) et livraisons    |
| Stock §6.5            | `/stock` (produits), `/stock/produits/nouveau`, `/stock/produits/:id` (+ `modifier`), `/stock/mouvements`, `/stock/inventaires`, `/stock/inventaires/:id`                                                                                                                                          | lecture tous ; écriture ADMIN, WAREHOUSE ; validation d'inventaire ADMIN |
| Achats §6.6           | `/achats/fournisseurs` (+ `nouveau`, `:id`, `:id/modifier`), `/achats/demandes-de-prix` (+ `nouvelle`, `:id`, `:id/modifier`, `:id/comparer`), `/achats/bons-de-commande` (+ `nouveau`, `:id`, `:id/modifier`, `:id/recevoir`), `/achats/receptions` (+ `:id`, `:id/modifier`)                     | ADMIN, MANAGER ; WAREHOUSE lecture + réceptions ; SALES aucun            |
| Recouvrement §6.7     | `/a-encaisser` (synthèse, ancienneté, agenda, factures en retard, vues par client, panneau client `?client=`)                                                                                                                                                                                      | ADMIN, MANAGER ; SALES lecture                                           |
| Dashboard §6.8        | `/`                                                                                                                                                                                                                                                                                                | ADMIN, SALES, MANAGER (WAREHOUSE renvoyé vers `/stock`)                  |
| Transverses §7        | recherche globale (barre du haut, Ctrl K), cloche des alertes, export CSV (13 listes), bouton « + » mobile, page 404                                                                                                                                                                               | selon le rôle                                                            |

## Écarts de périmètre (cahier → livré)

| Exigence                                                                      | État                  | Commentaire                                                          |
| ----------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------- |
| §7 Tableau de données : **sélection de colonnes**                             | **NON LIVRÉ**         | aucune option dans `DataTable`                                       |
| §5.2 Environnement de maquette (MSW, `dev:mock`)                              | **NON LIVRÉ**         | MSW non installé                                                     |
| §4.1 / §10 Dépôt GitHub de la société, branches `main` / `develop`, PR relues | **NON LIVRÉ**         | dossier sans dépôt git (choix de Prince : il l'initialise lui-même)  |
| §10 Application déployée en recette et en production                          | **NON LIVRÉ**         | décision du 29/10 : hébergement après les tests terrain              |
| §6.5 Bouton « Préparez des promos pour cet article »                          | livré **désactivé**   | aucune action définie en V1 (décision du 21/10)                      |
| §6.7 Relance « par e-mail »                                                   | remplacé              | WhatsApp ou copie (décision du 19–20/10, pas d'envoi d'e-mail en V1) |
| §6.6 BC « mêmes principes d'édition que les ventes »                          | partiel               | pas de remise ni de ligne libre (limite de l'API)                    |
| §6.2 Numérotation `DEV-2026-0001`                                             | partiel               | préfixe + compteur, sans année automatique (limite de l'API)         |
| §6.7 Liste « impayées non échues » / pastille « À venir »                     | partiel               | absent de l'API (`overdue=false` ne filtre rien)                     |
| §7 Partage du PDF « par lien »                                                | partiel               | le PDF exige la session : partage du fichier seulement               |
| Formules ESSENTIAL / PRO / BUSINESS (API du 27/10)                            | hors cahier, non géré | menus non adaptés à la formule                                       |

## Rôles : écarts assumés entre le front et le cahier §2.1

- Magasinier : lit la liste et la fiche des **commandes** (pour préparer les livraisons), montants masqués par l'API ;
  le cahier ne cite que les BL.
- Le front applique le cahier là où l'API est plus permissive (relances du commercial, dashboard du magasinier,
  modèles de relance du gestionnaire) : voir `docs/api.md` § Droits.
