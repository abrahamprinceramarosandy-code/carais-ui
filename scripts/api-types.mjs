// Régénère src/shared/api/schema.d.ts depuis la spec OpenAPI de Carais API.
// La documentation est protégée (HTTP Basic) : identifiants dans .env.local (ignoré par git), sans préfixe VITE_
// pour qu'ils n'arrivent jamais dans le navigateur :
//   API_DOCS_USER=…
//   API_DOCS_PASSWORD=…
// API_DOCS_URL est facultatif (défaut : serveur Render).
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const url = process.env.API_DOCS_URL ?? 'https://carais-api.onrender.com/docs-json';
const user = process.env.API_DOCS_USER;
const password = process.env.API_DOCS_PASSWORD;
if (!user || !password) {
  console.error('API_DOCS_USER et API_DOCS_PASSWORD manquent (à mettre dans .env.local).');
  process.exit(1);
}

// Pas de délai court : le serveur gratuit met jusqu'à une minute à se réveiller
const response = await fetch(url, {
  headers: { authorization: `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}` },
});
if (!response.ok) {
  console.error(`Spec inaccessible : ${response.status} ${await response.text()}`);
  process.exit(1);
}

const specPath = join(tmpdir(), 'carais-openapi.json');
writeFileSync(specPath, await response.text());

// openapi-typescript 7 refuse TypeScript 6 : on le lance avec TypeScript 5
const result = spawnSync(
  'npx',
  ['--yes', '-p', 'openapi-typescript@7.13.0', '-p', 'typescript@5', 'openapi-typescript', specPath, '-o', 'src/shared/api/schema.d.ts'],
  { stdio: 'inherit', shell: process.platform === 'win32' },
);
process.exit(result.status ?? 1);
