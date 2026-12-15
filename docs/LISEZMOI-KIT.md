# Kit Claude Code — Frontend CARAIS V1

## Installation — faite le 17/10/2026
Kit vérifié contre Carais-UI (React 19.2, Vite 8, TypeScript 6.0, Tailwind 4.3, npm, Node 22) puis copié à la racine
sans écraser aucun fichier existant. Déjà fait :
- fichiers du kit copiés (`CLAUDE.md`, `docs/`, `.claude/`, `.mcp.json`, `.env.example`) ; ce fichier rangé dans `docs/` ;
- lignes de `.gitignore.ajout` ajoutées à la fin du `.gitignore` ;
- `.env` créé à partir de `.env.example` ;
- script `"typecheck": "tsc -b"` ajouté à `package.json` ;
- logos copiés dans `docs/design/brand/`.

Reste à faire de ton côté :
1. `claude update` (les hooks utilisent la forme `command` + `args`, qui exige une version récente).
2. `.mcp.json` est réglé pour Windows (`cmd /c npx`). Sur macOS/Linux : `"command": "npx", "args": ["@playwright/mcp@latest"]`.
3. Lancer `claude` à la racine de Carais-UI, accepter les serveurs MCP du projet, vérifier avec `/mcp` et `/memory`.

Écarts entre le kit et le projet (documentés dans CLAUDE.md, docs/architecture.md et docs/progress.md) :
- linter : oxlint aujourd'hui, ESLint visé → migration pendant les fondations. Le hook d'édition utilise ESLint s'il
  est installé, sinon oxlint ;
- TS 6 : `baseUrl` déprécié (alias `@/` via `paths` seul), `erasableSyntaxOnly` (pas d'`enum`) ;
- Tailwind : `--color-white` ajouté aux tokens ; couleurs du logo ≠ tokens des maquettes (décision à prendre) ;
- pas encore de dépôt git (le hook de fin lance alors `typecheck` à chaque fin de tour, ce qui reste rapide).

## Contenu
| Fichier | Rôle |
|---|---|
| `CLAUDE.md` | Mémoire du projet, chargée à chaque session (règles, commandes, interdits) |
| `docs/specs/` | Cahier des charges (Markdown + PDF original) |
| `docs/api.md` | Contrat d'API résumé, parcours OTP, pièges |
| `docs/design-system.md` | Tokens Tailwind, typo, composants, index des maquettes |
| `docs/design/screens/` | Les 14 maquettes en PNG (Claude peut les regarder) |
| `docs/design/html/` | HTML statique de chaque maquette (valeurs exactes) |
| `docs/architecture.md` | Structure des dossiers et patterns de code |
| `docs/progress.md` | Avancement à tenir à jour |
| `docs/decisions/` | Décisions techniques (ADR) |
| `.claude/settings.json` | Permissions + hooks (Prettier/ESLint après chaque édition, typecheck avant de rendre la main) |
| `.claude/skills/` | `/nouvel-ecran`, `/sync-api` |
| `.claude/agents/` | `code-reviewer`, `design-checker` |
| `.mcp.json` | Playwright (Claude voit l'app dans un navigateur), Context7 (docs à jour des librairies) |

## Premier prompt à donner à Claude Code (mode plan : Maj+Tab)
```
Lis CLAUDE.md, docs/architecture.md, docs/design-system.md et docs/api.md, puis regarde package.json,
vite.config.ts, tsconfig*.json et src/. Propose un plan pour poser les fondations (section « Fondations »
de docs/progress.md) : git init, nettoyage du template, migration oxlint → ESLint, dépendances à installer,
configuration (Vite port strict 5173, alias @ sans baseUrl, Tailwind @theme avec les tokens, ESLint/Prettier,
Vitest, Playwright, MSW, PWA), génération des types API, client API, i18n, router + layouts, session.
Ne code rien avant que j'aie validé le plan.
```
Ensuite, un écran à la fois : `/nouvel-ecran auth connexion`, puis `/nouvel-ecran clients liste`, etc.
Avant chaque PR : « utilise l'agent code-reviewer sur cette branche ».
