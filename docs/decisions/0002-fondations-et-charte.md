# ADR 0002 — Fondations : charte issue du logo, outillage, parcours d'authentification

- Statut : appliqué (à relire par l'Associé technique)
- Date : 2026-10-17

## 1. Couleurs : celles du logo Carais

**Contexte.** Les maquettes (« Aure ») utilisent un bleu nuit `#1B2430` et un terracotta `#A4501E` ; le logo Carais
utilise `#0D2E43`, `#D55B3C` et `#F1A639`. Demande de Prince : utiliser le logo, avec un rendu corporate, sobre,
moderne et « pas trop IA ».

**Décision.** Tokens dérivés du logo (`src/index.css`, résumés dans `docs/design-system.md`). L'orange exact du logo
n'atteint que 3,9:1 avec du texte blanc (minimum 4,5:1) : le bouton principal utilise la même teinte assombrie
(`brand #B84A2E`, 5,2:1) ; `brand-logo #D55B3C` reste décoratif. Neutres légèrement bleutés, rayons réduits (8/12 px),
ombres quasi absentes, aucun dégradé. Les maquettes restent la référence de **structure**.

## 2. Outillage

| Choix                                                          | Raison                                                                                                                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ESLint **10** + `typescript-eslint` _strictTypeChecked_        | ESLint 9 est en fin de support.                                                                                       |
| `eslint-plugin-jsx-a11y-x` au lieu de `eslint-plugin-jsx-a11y` | L'original n'est plus maintenu (oct. 2024) et refuse ESLint 10 ; le fork maintenu a les mêmes règles.                 |
| `openapi-typescript` lancé par `npx` (avec TypeScript 5)       | Il exige TypeScript 5 alors que le projet est en TS 6 : pas de conflit de dépendances dans le projet.                 |
| `jsdom` 29                                                     | jsdom 30 exige Node ≥ 24.15 ; le poste a Node 24.10. `engines` : Node ≥ 22.13.                                        |
| `env.ts` sans Zod                                              | Zod (≈ 37 Ko gzip) n'est chargé qu'avec les formulaires ; JS initial mesuré : 137 Ko gzip (budget 300).               |
| Vitest : environnement `node` par défaut                       | Tests de composants marqués `// @vitest-environment jsdom` (suite 7× plus rapide).                                    |
| Radix Dialog + DropdownMenu                                    | Menu du compte et panneau « Plus » accessibles (focus, clavier, ARIA) ; chargés avec la coquille connectée seulement. |

## 3. Parcours d'authentification : étapes dans la page, pas de routes intermédiaires

- `/connexion` gère identifiants **puis** code OTP ; `/mot-de-passe-oublie` gère identifiant **puis** code + nouveau
  mot de passe (l'API fonctionne par code à 6 chiffres, pas par lien). Les routes `/connexion/code` et `/reinitialiser`
  prévues dans `architecture.md` ne sont donc pas créées.
- Raison : le `challengeId` reste en mémoire (jamais dans l'URL, l'historique ni le stockage), et un accès direct à
  une étape intermédiaire ne peut pas exister.
- Session = requête TanStack Query `['session']` (`GET /auth/me`) au format `{ user } | { user: null, reason }`. La
  raison de fin (`logout`, `idle`, `expired`) décide de la redirection : `/connexion` simple, ou avec `?redirect=` et
  `?motif=inactivite|expiree` pour revenir à la page demandée avec un message.
- Une 401 sur une route **métier** termine la session (« expirée ») ; sous `/auth/*`, une 401 est une réponse normale
  (mauvais mot de passe, code faux) et reste dans l'écran.
