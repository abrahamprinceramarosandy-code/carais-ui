// Prépare les sessions des comptes de recette dans qa/.auth/<rôle>.json (ignoré par git).
// Usage : QA_PWD=… node qa/e2e/setup-sessions.mjs            (comptes QA ; appareil déjà reconnu, sinon QA_OTP_<RÔLE>=…)
//         QA_ADMIN_ID=… QA_ADMIN_PWD=… QA_OTP_ADMIN=123456 node qa/e2e/setup-sessions.mjs admin
// Le code OTP de l'administrateur n'est jamais lu dans devCode : il est fourni par son titulaire (QA_OTP_ADMIN).
// Le front doit tourner sur http://localhost:5173.
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const BASE = process.env.QA_BASE_URL ?? 'http://localhost:5173';
const ACCOUNTS = {
  'sales-a': 'qa-sales-a@example.com',
  'sales-b': 'qa-sales-b@example.com',
  warehouse: 'qa-warehouse@example.com',
  manager: 'qa-manager@example.com',
  lock: 'qa-lock@example.com',
};
const only = process.argv.slice(2);
const dir = new URL('../.auth/', import.meta.url);
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch();
async function login(key, identifier, password, otp) {
  // L'appareil déjà reconnu (cookie carais_device) évite le code ; l'ancienne session est oubliée
  const previous = new URL(`${key}.json`, dir);
  const ctx = await browser.newContext(existsSync(previous) ? { storageState: fileURLToPath(previous) } : {});
  await ctx.clearCookies({ name: 'carais_sid' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/connexion`);
  await page.getByLabel('Numéro de téléphone ou e-mail').fill(identifier);
  await page.getByLabel('Mot de passe', { exact: true }).fill(password);
  await page.getByLabel('Rester connecté sur cet appareil').check();
  const res = page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const body = await (await res).json();
  if (body.status === 'otp_required') {
    const code = otp ?? body.devCode;
    if (!code) throw new Error(`${key} : code de vérification requis`);
    await page.getByLabel('Code de vérification').fill(code);
    await page.getByRole('button', { name: 'Valider' }).click();
  }
  await page.waitForURL((u) => !u.pathname.startsWith('/connexion'), { timeout: 90_000 });
  await ctx.storageState({ path: fileURLToPath(previous) });
  await ctx.close();
  console.log(`${key} : session enregistrée`);
}

try {
  if (only.includes('admin')) {
    await login('admin', process.env.QA_ADMIN_ID, process.env.QA_ADMIN_PWD, process.env.QA_OTP_ADMIN);
  }
  for (const [key, identifier] of Object.entries(ACCOUNTS)) {
    if (only.length && !only.includes(key)) continue;
    await login(
      key,
      identifier,
      process.env.QA_PWD,
      process.env[`QA_OTP_${key.toUpperCase().replace('-', '_')}`],
    );
  }
} finally {
  await browser.close();
}
