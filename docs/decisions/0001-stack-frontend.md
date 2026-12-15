# ADR 0001 — Stack frontend

- Statut : proposé (à valider avec l'Associé technique, cf. cahier §4 « prévenir avant de commencer »)
- Date : 2026-10-17

## Contexte
PWA mobile first pour PME malgaches, réseau 3G/4G, budget JS initial < 300 Ko gzip, API REST documentée en OpenAPI,
session en cookie httpOnly, 4 rôles, français seulement mais i18n obligatoire.

## Décision
| Besoin | Choix | Raison |
|---|---|---|
| Base | React 19 + Vite + TypeScript strict | Projet existant (Carais-UI), build rapide, typage |
| Styles | Tailwind CSS v4 avec tokens `@theme` | Tokens de la charte en un seul endroit, CSS minimal |
| Routage | React Router 7, routes `lazy` | Découpage par module pour tenir le budget |
| Données serveur | TanStack Query 5 | Cache, pagination, états chargement/erreur, invalidation |
| Client API | openapi-fetch + openapi-typescript | Types générés depuis la spec, client minuscule (~6 Ko) |
| Formulaires | React Hook Form + Zod | Performant, validation typée, mapping des 422 |
| i18n | i18next + react-i18next | Standard, ajout du malgache sans refonte |
| Primitives UI | Radix UI + composants maison | Accessibilité (clavier, focus, ARIA) sans imposer de style |
| Tableaux | TanStack Table (headless) | Tri, colonnes, pagination serveur |
| Icônes | lucide-react | Correspond aux maquettes, tree-shakable |
| Téléphones | libphonenumber-js (métadonnées min) | Format malgache fiable |
| PWA | vite-plugin-pwa (Workbox) | Manifeste + service worker coquille |
| Maquette | MSW 2 | Avancer sans API, mêmes appels réseau qu'en réel |
| Tests | Vitest + Testing Library ; Playwright | Unitaires + parcours critiques du §9 |

## Conséquences
- `schema.d.ts` doit être régénéré à chaque évolution de l'API (`npm run api:types`).
- Toute nouvelle dépendance doit être justifiée et vérifiée avec `npm run size`.
