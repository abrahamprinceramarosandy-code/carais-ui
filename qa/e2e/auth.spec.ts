/**
 * Phase 4.1 : authentification et compte, sur l'API réelle, avec les comptes QA.
 * Le compte QA-Verrou sert aux tests destructifs (déconnexion partout, inactivité, blocage après 5 échecs) ;
 * le blocage est joué en dernier (le compte reste bloqué 15 minutes).
 */
import { readFileSync } from 'node:fs';
import { request as pwRequest, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { API, evidence, expect, QA, settle, stateFile, test } from './support';

const PWD = process.env.QA_PWD ?? '';
test.skip(!PWD, 'QA_PWD absent (mot de passe des comptes QA)');

interface StorageState {
  cookies: { name: string; expires: number }[];
  origins: unknown[];
}

/** Contexte qui garde seulement le cookie d'appareil de confiance (pas de session). */
async function deviceOnlyContext(browser: Browser, role: 'sales-a' | 'lock') {
  const state = JSON.parse(readFileSync(stateFile(role), 'utf8')) as StorageState;
  state.cookies = state.cookies.filter((c) => c.name !== 'carais_sid');
  return browser.newContext({ storageState: state as never });
}

async function login(page: Page, identifier: string, remember = true) {
  await page.getByLabel('Numéro de téléphone ou e-mail').fill(identifier);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PWD);
  const box = page.getByLabel('Rester connecté sur cet appareil');
  if (remember) await box.check();
  else await box.uncheck();
  const res = page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.getByRole('button', { name: 'Se connecter' }).click();
  return (await res).json() as Promise<{ status: string; devCode?: string }>;
}

async function loginWithOtpIfNeeded(page: Page, identifier: string, remember = true) {
  const body = await login(page, identifier, remember);
  if (body.status === 'otp_required' && body.devCode) {
    await page.getByLabel('Code de vérification').fill(body.devCode);
    await page.getByRole('button', { name: 'Valider' }).click();
  }
  await page.waitForURL((u) => !u.pathname.startsWith('/connexion'));
}

async function mainText(page: Page) {
  return (await page.locator('main').innerText()).replace(/\s+/g, ' ');
}

test.describe.configure({ mode: 'default' });
test.use({ storageState: { cookies: [], origins: [] } });

test('mauvais mot de passe et compte inconnu : même message, sans fuite', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Numéro de téléphone ou e-mail').fill('qa-sales-a@example.com');
  await page.getByLabel('Mot de passe', { exact: true }).fill('MauvaisMotDePasse1!');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.waitForTimeout(800);
  const wrong = await mainText(page);
  await page.screenshot({ path: evidence('phase4', 'auth', 'wrong-password.png') });
  await page.getByLabel('Numéro de téléphone ou e-mail').fill('qa-inconnu-404@example.com');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.waitForTimeout(800);
  const unknown = await mainText(page);
  expect(unknown).toBe(wrong);
  expect(wrong).toMatch(/incorrect|invalide/i);
});

test('identifiant au mauvais format : message de validation', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Numéro de téléphone ou e-mail').fill('12');
  await page.getByLabel('Mot de passe', { exact: true }).fill('x');
  const res = page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.getByRole('button', { name: 'Se connecter' }).click();
  // Pas de contrôle de format côté écran : l'API répond et le message est générique
  await res;
  await page.waitForTimeout(600);
  await page.screenshot({ path: evidence('phase4', 'auth', 'invalid-identifier.png') });
  expect(await mainText(page)).toMatch(/invalide|Saisissez|obligatoire|incorrect/i);
});

test('accès direct sans session puis retour sur la page demandée', async ({ browser }) => {
  const ctx = await deviceOnlyContext(browser, 'sales-a');
  const page = await ctx.newPage();
  const target = `/ventes/factures/${QA.invoiceF0024}`;
  await page.goto(target);
  await page.waitForURL(/\/connexion/);
  expect(page.url()).toContain(`redirect=${encodeURIComponent(target)}`);
  await login(page, 'qa-sales-a@example.com');
  await page.waitForURL((u) => u.pathname === target);
  await settle(page);
  await expect(page.getByText('F-0024').first()).toBeVisible();
  await ctx.close();
});

test('redirection ouverte refusée (?redirect=//exemple.com)', async ({ browser }) => {
  const ctx = await deviceOnlyContext(browser, 'sales-a');
  const page = await ctx.newPage();
  for (const evil of ['//example.com', '/\\example.com', 'https://example.com', '/%09/example.com']) {
    await page.goto(`/connexion?redirect=${encodeURIComponent(evil)}`);
    await login(page, 'qa-sales-a@example.com');
    await page.waitForTimeout(2500);
    expect(new URL(page.url()).host, `redirect=${evil}`).toBe('localhost:5173');
    await page.context().clearCookies({ name: 'carais_sid' });
  }
  await ctx.close();
});

test('mot de passe oublié : réponse identique pour un compte existant ou inconnu', async ({ page }) => {
  const shots: string[] = [];
  for (const id of ['qa-sales-a@example.com', 'qa-inconnu-404@example.com']) {
    await page.goto('/mot-de-passe-oublie');
    await page.getByRole('textbox').first().fill(id);
    const res = page.waitForResponse((r) => r.url().includes('/auth/password/forgot'));
    await page.getByRole('button', { name: 'Recevoir un code' }).click();
    const r = await res;
    await page.waitForTimeout(1000);
    shots.push(`${String(r.status())} ${(await mainText(page)).replace(id, '<id>')}`);
    await page.screenshot({ path: evidence('phase4', 'auth', `forgot-${id.split('@')[0] ?? 'x'}.png`) });
  }
  expect(shots[1]).toBe(shots[0]);
});

test('« Rester connecté » décoché : cookie de session sans date d’expiration', async ({ browser }) => {
  const ctx = await deviceOnlyContext(browser, 'lock');
  const page = await ctx.newPage();
  await page.goto('/connexion');
  await loginWithOtpIfNeeded(page, 'qa-lock@example.com', false);
  const sid = (await ctx.cookies()).find((c) => c.name === 'carais_sid');
  test
    .info()
    .annotations.push({ type: 'cookie', description: JSON.stringify(sid && { ...sid, value: '•••' }) });
  expect(sid?.expires ?? 0, 'carais_sid doit être un cookie de session (-1)').toBeLessThan(0);
  await ctx.close();
});

test('déconnexion automatique après 30 minutes d’inactivité', async ({ browser }) => {
  const ctx = await deviceOnlyContext(browser, 'lock');
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto('/connexion');
  await loginWithOtpIfNeeded(page, 'qa-lock@example.com');
  await settle(page);
  await page.clock.fastForward('29:00');
  await page.waitForTimeout(1500);
  expect(new URL(page.url()).pathname, 'encore connecté à 29 min').not.toBe('/connexion');
  await page.clock.fastForward('02:00');
  await page.waitForURL(/\/connexion/, { timeout: 30_000 });
  await expect(page.getByText('Vous avez été déconnecté après une période d’inactivité.')).toBeVisible();
  await page.screenshot({ path: evidence('phase4', 'auth', 'idle-logout.png') });
  await ctx.close();
});

test('deux onglets : l’onglet oublié ne doit pas déconnecter l’onglet où l’on travaille', async ({
  browser,
}) => {
  const ctx = await deviceOnlyContext(browser, 'lock');
  // Horloge simulée commune aux deux onglets ; elle avance par pas, avec une pause réelle pour laisser passer les
  // messages entre onglets (BroadcastChannel)
  await ctx.clock.install();
  const forgotten = await ctx.newPage();
  await forgotten.goto('/connexion');
  await loginWithOtpIfNeeded(forgotten, 'qa-lock@example.com');
  await settle(forgotten);
  const active = await ctx.newPage();
  await active.goto('/clients');
  await settle(active);
  // 40 minutes sans toucher au premier onglet ; l'utilisateur travaille dans le second toutes les 10 minutes
  for (let step = 0; step < 4; step++) {
    await ctx.clock.fastForward('10:00');
    await active.mouse.click(5, 5);
    await active.waitForTimeout(1500);
  }
  const forgottenUrl = new URL(forgotten.url()).pathname;
  await active.goto('/clients');
  await active.waitForTimeout(4000);
  const activeUrl = new URL(active.url()).pathname;
  await active.screenshot({ path: evidence('phase7', 'idle-two-tabs-active-tab.png') });
  test
    .info()
    .annotations.push({
      type: 'après 40 min',
      description: `oublié : ${forgottenUrl} · actif : ${activeUrl}`,
    });
  expect(forgottenUrl, 'l’onglet oublié s’est déconnecté').not.toBe('/connexion');
  expect(activeUrl, 'l’onglet actif a été déconnecté par l’onglet inactif').not.toBe('/connexion');
  await ctx.close();
});

test('profil : mot de passe actuel faux refusé sur le champ ; nom modifié', async ({ browser }) => {
  const ctx = await deviceOnlyContext(browser, 'lock');
  const page = await ctx.newPage();
  await page.goto('/connexion?redirect=%2Fprofil');
  await loginWithOtpIfNeeded(page, 'qa-lock@example.com');
  await settle(page);
  await page.getByLabel('Mot de passe actuel').fill('Faux-mot-de-passe-1');
  await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('Qa-Nouveau-2026!');
  await page.getByLabel('Confirmer le nouveau mot de passe').fill('Qa-Nouveau-2026!');
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click();
  await page.waitForResponse((r) => r.url().includes('/auth/me/password'));
  await page.waitForTimeout(800);
  await page.screenshot({
    path: evidence('phase4', 'auth', 'profile-wrong-current-password.png'),
    fullPage: true,
  });
  await expect(page.getByLabel('Mot de passe actuel')).toHaveAttribute('aria-invalid', 'true');
  const name = page.getByLabel('Nom complet');
  await name.fill('QA-Verrou modifié');
  await page.getByRole('button', { name: 'Enregistrer' }).first().click();
  await expect(page.getByText('Profil enregistré.')).toBeVisible();
  await name.fill('QA-Verrou');
  await page.getByRole('button', { name: 'Enregistrer' }).first().click();
  await ctx.close();
});

test('« Se déconnecter de tous les appareils » ferme la session d’un second navigateur', async ({
  browser,
}) => {
  const c1 = await deviceOnlyContext(browser, 'lock');
  const c2 = await deviceOnlyContext(browser, 'lock');
  const p1 = await c1.newPage();
  const p2 = await c2.newPage();
  for (const p of [p1, p2]) {
    await p.goto('/connexion?redirect=%2Fprofil');
    await loginWithOtpIfNeeded(p, 'qa-lock@example.com');
  }
  await settle(p1);
  await p1.getByRole('button', { name: 'Se déconnecter de tous les appareils' }).click();
  await p1.getByRole('dialog').getByRole('button', { name: 'Tout déconnecter' }).click();
  await p1.waitForURL(/\/connexion/);
  await p1.screenshot({ path: evidence('phase4', 'auth', 'logout-all-device1.png') });
  await p2.goto('/clients');
  await p2.waitForURL(/\/connexion/, { timeout: 30_000 });
  await p2.screenshot({ path: evidence('phase4', 'auth', 'logout-all-device2.png') });
  // L'appareil n'est plus de confiance : un code est redemandé
  const body = await login(p2, 'qa-lock@example.com');
  expect(body.status).toBe('otp_required');
  await saveLockState(c2, p2, body.devCode);
  await c1.close();
});

async function saveLockState(ctx: BrowserContext, page: Page, code: string | undefined) {
  if (!code) return;
  await page.getByLabel('Code de vérification').fill(code);
  await page.getByRole('button', { name: 'Valider' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/connexion'));
  await ctx.storageState({ path: stateFile('lock') });
  await ctx.close();
}

test('compte désactivé : connexion refusée proprement', async ({ page }) => {
  const admin = await pwRequest.newContext({ storageState: stateFile('admin') });
  const users = (await (await admin.get(`${API}/users`)).json()) as { id: string; fullName: string }[];
  const disabled = users.find((u) => u.fullName === 'QA-Desactive');
  expect(disabled).toBeDefined();
  const patch = await admin.patch(`${API}/users/${disabled?.id ?? ''}`, { data: { isActive: false } });
  expect(patch.status()).toBe(200);
  await admin.dispose();
  await page.goto('/connexion');
  const res = page.waitForResponse((r) => r.url().includes('/auth/login'));
  await page.getByLabel('Numéro de téléphone ou e-mail').fill('qa-disabled@example.com');
  await page.getByLabel('Mot de passe', { exact: true }).fill(PWD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const r = await res;
  await page.waitForTimeout(800);
  test.info().annotations.push({ type: 'http', description: String(r.status()) });
  await page.screenshot({ path: evidence('phase4', 'auth', 'disabled-account.png') });
  expect(r.status()).toBeGreaterThanOrEqual(400);
  expect(new URL(page.url()).pathname).toBe('/connexion');
});

test('5 échecs : message de blocage de l’API affiché tel quel (dernier test : bloque QA-Verrou 15 min)', async ({
  page,
}) => {
  await page.goto('/connexion');
  let last = { status: 0, message: '' };
  for (let i = 1; i <= 6; i++) {
    await page.getByLabel('Numéro de téléphone ou e-mail').fill('qa-lock@example.com');
    await page.getByLabel('Mot de passe', { exact: true }).fill(`Mauvais-${String(i)}!`);
    const res = page.waitForResponse((r) => r.url().includes('/auth/login'));
    await page.getByRole('button', { name: 'Se connecter' }).click();
    const r = await res;
    last = { status: r.status(), message: ((await r.json()) as { message: string }).message };
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: evidence('phase4', 'auth', 'lockout.png') });
  test.info().annotations.push({ type: 'lockout', description: JSON.stringify(last) });
  expect(last.status).toBe(429);
  await expect(page.getByText(last.message)).toBeVisible();
});
