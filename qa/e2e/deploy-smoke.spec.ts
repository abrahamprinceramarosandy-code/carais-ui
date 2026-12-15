/**
 * Test de fumée de la production (https://app.carais.org) : connexion, écrans, PDF, PWA, CSP, cookie de session.
 * Lancer : npx playwright test -c qa/e2e/playwright.config.ts deploy-smoke.spec.ts
 * QA_RESOLVE=13.215.239.219 force l'adresse de Netlify si le DNS du poste n'est pas encore à jour.
 */
import { readFileSync } from 'node:fs';
import { evidence, expect, settle, stateFile, test } from './support';

const PROD = process.env.QA_PROD_URL ?? 'https://app.carais.org';
const PWD = process.env.QA_PWD ?? '';
const RESOLVE = process.env.QA_RESOLVE;

interface StoredCookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'Strict' | 'Lax' | 'None';
}

test.skip(!PWD, 'QA_PWD absent');
test.use({
  storageState: { cookies: [], origins: [] },
  serviceWorkers: 'allow',
  ...(RESOLVE ? { launchOptions: { args: [`--host-resolver-rules=MAP app.carais.org ${RESOLVE}`] } } : {}),
});

test('production : connexion, écrans, PDF, PWA, sans violation de CSP', async ({ page, context }) => {
  test.setTimeout(10 * 60_000);
  // Appareil reconnu du gestionnaire QA (même serveur que l'adresse Render) : pas de code demandé
  const state = JSON.parse(readFileSync(stateFile('manager'), 'utf8')) as { cookies: StoredCookie[] };
  const device = state.cookies.find((c) => c.name === 'carais_device');
  if (device) await context.addCookies([{ ...device, domain: 'api.carais.org' }]);

  const csp: string[] = [];
  const hud: string[] = [];
  const errors: string[] = [];
  page.on('console', (m) => {
    const text = m.text();
    // Badge « Powered by Netlify » injecté par l'offre gratuite (/.netlify/scripts/hud) : ses scripts en ligne sont
    // bloqués par la CSP ; le build de l'application n'en contient aucun
    if (/Executing inline script/i.test(text)) hud.push(text.slice(0, 120));
    else if (/Content Security Policy|Refused to/i.test(text)) csp.push(text.slice(0, 200));
    else if (m.type() === 'error' && !text.includes('401')) errors.push(text.slice(0, 200));
  });

  await page.goto(`${PROD}/connexion`);
  await page.getByLabel('Numéro de téléphone ou e-mail').fill('qa-manager@example.com');
  await page.getByLabel('Mot de passe', { exact: true }).fill(PWD);
  const login = page.waitForResponse((r) => r.url().includes('/auth/login'), { timeout: 120_000 });
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const body = (await (await login).json()) as { status: string };
  expect(body.status, 'appareil non reconnu : un code serait envoyé').toBe('authenticated');
  await page.waitForURL((u) => !u.pathname.startsWith('/connexion'), { timeout: 60_000 });

  const sid = (await context.cookies('https://api.carais.org')).find((c) => c.name === 'carais_sid');
  expect(sid?.httpOnly).toBe(true);
  expect(sid?.secure).toBe(true);

  const titles: string[] = [];
  for (const path of [
    '/',
    '/clients',
    '/stock',
    '/ventes/factures',
    '/a-encaisser',
    '/achats/bons-de-commande',
  ]) {
    await page.goto(`${PROD}${path}`);
    await settle(page, 800);
    titles.push(`${path} → ${await page.locator('h1').first().innerText()}`);
    await expect(page.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
  }
  await page.screenshot({ path: evidence('deploy', 'prod-achats-1440.png') });

  // Facture F-0026 (données QA, voir qa/data-log.md). Le PDF peut être préchargé dès l'ouverture de la fiche ;
  // sans affichage, Chromium télécharge un PDF au lieu de l'afficher : on contrôle la réponse de l'API.
  const pdfResponse = page.waitForResponse((r) => /\/invoices\/[^/]+\/pdf/.test(r.url()), {
    timeout: 90_000,
  });
  await page.goto(`${PROD}/ventes/factures/01a186bb-c05e-777d-a75d-0d5e758fb105`);
  await settle(page);
  await page.getByRole('button', { name: 'Aperçu PDF' }).first().click();
  const pdf = await pdfResponse;
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  for (const extra of context.pages().slice(1)) await extra.close();

  const registered = await page.evaluate(async () =>
    Boolean(await navigator.serviceWorker.getRegistration()),
  );
  const cdp = await context.newCDPSession(page);
  const install = (await cdp.send('Page.getInstallabilityErrors')) as { installabilityErrors: unknown[] };

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${PROD}/`);
  await settle(page, 800);
  await page.screenshot({ path: evidence('deploy', 'prod-accueil-390.png') });

  test.info().annotations.push({ type: 'écrans', description: titles.join(' | ') });
  test.info().annotations.push({ type: 'badge Netlify bloqué', description: String(hud.length) });
  expect(registered, 'service worker').toBe(true);
  expect(install.installabilityErrors, 'installable').toEqual([]);
  expect(csp, 'violations de CSP').toEqual([]);
  expect(errors, 'erreurs console').toEqual([]);
});
