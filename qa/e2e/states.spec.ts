/**
 * Phase 5 : les 4 états de chaque écran (chargement, vide, erreur, hors connexion) et le traitement des erreurs
 * de l'API (401, 403, 404, 422, 500, serveur qui démarre). Les réponses sont modifiées dans le navigateur
 * (page.route) à partir des vraies réponses de l'API ; rien n'est écrit côté serveur.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import type { Page, Route } from '@playwright/test';
import { evidence, expect, QA, settle, test } from './support';

interface Screen {
  path: string;
  api: RegExp;
}

const LISTS: Screen[] = [
  { path: '/clients', api: /\/api\/v1\/customers\?/ },
  { path: '/stock', api: /\/api\/v1\/products\?/ },
  { path: '/stock/mouvements', api: /\/api\/v1\/stock\/movements\?/ },
  { path: '/stock/inventaires', api: /\/api\/v1\/inventories(\?|$)/ },
  { path: '/ventes/devis', api: /\/api\/v1\/quotes\?/ },
  { path: '/ventes/commandes', api: /\/api\/v1\/sales-orders\?/ },
  { path: '/ventes/livraisons', api: /\/api\/v1\/delivery-notes\?/ },
  { path: '/ventes/factures', api: /\/api\/v1\/invoices\?/ },
  { path: '/ventes/paiements', api: /\/api\/v1\/payments\?/ },
  { path: '/a-encaisser', api: /\/api\/v1\/invoices\?/ },
  { path: '/achats/fournisseurs', api: /\/api\/v1\/suppliers\?/ },
  { path: '/achats/demandes-de-prix', api: /\/api\/v1\/price-requests\?/ },
  { path: '/achats/bons-de-commande', api: /\/api\/v1\/purchase-orders\?/ },
  { path: '/achats/receptions', api: /\/api\/v1\/goods-receipts\?/ },
];

const DETAILS: Screen[] = [
  { path: `/clients/${QA.customerA01}`, api: new RegExp(`/api/v1/customers/${QA.customerA01}$`) },
  { path: `/stock/produits/${QA.productP05}`, api: new RegExp(`/api/v1/products/${QA.productP05}$`) },
  { path: `/ventes/factures/${QA.invoiceF0024}`, api: new RegExp(`/api/v1/invoices/${QA.invoiceF0024}$`) },
  {
    path: `/achats/fournisseurs/${QA.supplierAlpha}`,
    api: new RegExp(`/api/v1/suppliers/${QA.supplierAlpha}$`),
  },
];

const slug = (p: string) => p.replace(/[^a-z0-9]+/gi, '_').slice(0, 50);
const results: Record<string, unknown>[] = [];

async function emptyList(route: Route) {
  const res = await route.fetch();
  const body = (await res.json()) as Record<string, unknown>;
  await route.fulfill({ response: res, json: { ...body, items: [], total: 0 } });
}

async function serverError(route: Route) {
  await route.fulfill({ status: 500, json: { statusCode: 500, message: 'Erreur interne du serveur (QA).' } });
}

async function hasSkeleton(page: Page) {
  return page.evaluate(() => document.querySelectorAll('[aria-busy="true"], .animate-pulse').length > 0);
}

test.describe.configure({ mode: 'default' });
test.use({ role: 'admin' });

for (const width of [1440, 390]) {
  test(`listes : chargement, vide, erreur + Réessayer, hors connexion @${String(width)}`, async ({
    page,
    context,
  }) => {
    test.setTimeout(30 * 60_000);
    await page.setViewportSize({ width, height: width > 800 ? 900 : 844 });
    const dir = evidence('phase5', 'states', String(width));
    mkdirSync(dir, { recursive: true });
    for (const s of [...LISTS, ...DETAILS]) {
      const row: Record<string, unknown> = { path: s.path, width };
      const isList = LISTS.includes(s);
      // 1. Chargement : réponse retardée de 4 s
      await page.route(s.api, async (route) => {
        await new Promise((r) => setTimeout(r, 4000));
        await route.continue();
      });
      await page.goto(s.path);
      await page.waitForTimeout(1500);
      row.loadingSkeleton = await hasSkeleton(page);
      row.loadingBlank = (await page.locator('body').innerText()).trim().length < 20;
      await page.screenshot({ path: `${dir}/${slug(s.path)}-1-loading.jpg`, type: 'jpeg', quality: 50 });
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      // 2. Vide (listes)
      if (isList) {
        await page.route(s.api, emptyList);
        await page.goto(s.path);
        await settle(page);
        const main = await page.locator('main').innerText();
        row.emptyText = main.replace(/\s+/g, ' ').slice(0, 220);
        row.emptyHasAction =
          (await page
            .locator('main')
            .getByRole('link')
            .filter({ hasText: /Nouveau|Nouvelle|Créer|Ajouter|Effacer|Voir/ })
            .count()) +
            (await page
              .locator('main')
              .getByRole('button')
              .filter({ hasText: /Nouveau|Nouvelle|Créer|Ajouter|Effacer|Lancer/ })
              .count()) >
          0;
        await page.screenshot({ path: `${dir}/${slug(s.path)}-2-empty.jpg`, type: 'jpeg', quality: 50 });
        await page.unrouteAll({ behavior: 'ignoreErrors' });
      }
      // 3. Erreur 500 puis « Réessayer »
      await page.route(s.api, serverError);
      await page.goto(s.path);
      await settle(page);
      const retry = page.getByRole('button', { name: 'Réessayer' });
      row.errorRetryVisible = await retry.first().isVisible();
      row.errorText = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200);
      row.errorShowsRawJson = /statusCode|\{"/.test(String(row.errorText));
      await page.screenshot({ path: `${dir}/${slug(s.path)}-3-error.jpg`, type: 'jpeg', quality: 50 });
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      if (row.errorRetryVisible) {
        const refetch = page
          .waitForResponse((r) => s.api.test(r.url()), { timeout: 30_000 })
          .catch(() => null);
        await retry.first().click();
        row.retryRefetched = (await refetch)?.status() === 200;
        await settle(page);
        row.retryRecovered = !(await retry.first().isVisible());
      }
      // 4. Hors connexion : bandeau + écritures désactivées
      await page.goto(s.path);
      await settle(page);
      await context.setOffline(true);
      await page.waitForTimeout(800);
      row.offlineBanner = await page.getByText('Pas de connexion internet').first().isVisible();
      const writes = page.locator('main').getByRole('button', {
        name: /^(Nouveau|Nouvelle|Créer|Enregistrer|Ajouter|Modifier|Valider|Encaisser|Relancer|Désactiver|Lancer)/,
      });
      const n = await writes.count();
      let enabled = 0;
      for (let i = 0; i < n; i++) if (await writes.nth(i).isEnabled()) enabled++;
      const writeLinks = await page
        .locator('main a')
        .filter({ hasText: /^(Nouveau|Nouvelle|Créer|Modifier|Encaisser)/ })
        .evaluateAll((els) =>
          els.filter((e) => e.getAttribute('aria-disabled') !== 'true').map((e) => e.textContent),
        );
      row.offlineWriteButtons = n;
      row.offlineWriteButtonsEnabled = enabled;
      row.offlineWriteLinksActive = writeLinks;
      await page.screenshot({ path: `${dir}/${slug(s.path)}-4-offline.jpg`, type: 'jpeg', quality: 50 });
      await context.setOffline(false);
      results.push(row);
      expect.soft(row.loadingBlank, `${s.path} écran blanc au chargement`).toBe(false);
      expect.soft(row.errorRetryVisible, `${s.path} bouton Réessayer`).toBe(true);
      expect.soft(row.offlineBanner, `${s.path} bandeau hors connexion`).toBe(true);
      expect.soft(enabled, `${s.path} écritures actives hors connexion`).toBe(0);
    }
    writeFileSync(
      `${dir}.json`,
      JSON.stringify(
        results.filter((r) => r.width === width),
        null,
        1,
      ),
    );
  });
}

test('404 : fiche introuvable avec lien de retour à la liste', async ({ page }) => {
  for (const path of [
    '/clients/01a00000-0000-7000-8000-000000000000',
    '/ventes/factures/01a00000-0000-7000-8000-000000000000',
    '/stock/produits/01a00000-0000-7000-8000-000000000000',
    '/achats/fournisseurs/01a00000-0000-7000-8000-000000000000',
    '/clients/pas-un-uuid',
  ]) {
    await page.goto(path);
    await settle(page);
    const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    await page.screenshot({ path: evidence('phase5', 'errors', `404-${slug(path)}.png`) });
    expect.soft(text, path).toMatch(/introuvable/i);
    expect.soft(await page.locator('main a').count(), `${path} lien de retour`).toBeGreaterThan(0);
  }
});

test('403 sur une fiche : message clair, sans écran cassé', async ({ page }) => {
  await page.route(new RegExp(`/api/v1/customers/${QA.customerA01}$`), (route) =>
    route.fulfill({ status: 403, json: { statusCode: 403, message: 'Accès refusé (QA).' } }),
  );
  await page.goto(`/clients/${QA.customerA01}`);
  await settle(page);
  const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  await page.screenshot({ path: evidence('phase5', 'errors', '403-customer.png') });
  expect(text).toMatch(/droit|accès|réservé|refusé/i);
});

test('500 sur une écriture : message, formulaire conservé', async ({ page }) => {
  await page.goto(`/clients/${QA.customerA01}/modifier`);
  await settle(page);
  await page.route(/\/api\/v1\/customers\/[^/?]+$/, (route) =>
    route.request().method() === 'PATCH' ? serverError(route) : route.continue(),
  );
  const notes = page.getByLabel(/Notes/i).first();
  await notes.fill('QA-note qui ne doit pas être perdue');
  await page.getByRole('button', { name: /Enregistrer/ }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: evidence('phase5', 'errors', '500-on-save.png'), fullPage: true });
  await expect(notes).toHaveValue('QA-note qui ne doit pas être perdue');
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/statusCode/);
});

test('422 réel : référence produit en double signalée sur le champ', async ({ page }) => {
  await page.goto('/stock/produits/nouveau');
  await settle(page);
  await page.getByLabel(/^Référence/).fill('QA-P01');
  await page.getByLabel(/^Nom/).first().fill('QA-Doublon de référence');
  await page.getByLabel(/^Unité/).first().selectOption({ index: 1 });
  await page
    .getByRole('button', { name: /Créer|Enregistrer/ })
    .last()
    .click();
  await page.waitForResponse((r) => r.url().endsWith('/api/v1/products') && r.request().method() === 'POST');
  await page.waitForTimeout(800);
  await page.screenshot({
    path: evidence('phase5', 'errors', '422-duplicate-reference.png'),
    fullPage: true,
  });
  await expect(page.getByLabel(/^Référence/)).toHaveAttribute('aria-invalid', 'true');
});

test('serveur lent (> 5 s) : bandeau « Le serveur démarre… »', async ({ page }) => {
  await page.route(/\/api\/v1\/customers\?/, async (route) => {
    await new Promise((r) => setTimeout(r, 8000));
    await route.continue();
  });
  await page.goto('/clients');
  await page.waitForTimeout(6500);
  await page.screenshot({ path: evidence('phase5', 'errors', 'server-waking.png') });
  await expect(page.getByText('Le serveur démarre').first()).toBeVisible();
});

test('401 sur une route protégée : retour à la connexion avec la page demandée', async ({ browser }) => {
  // Contexte jetable : la 401 est simulée, la vraie session n'est pas touchée
  const ctx = await browser.newContext({ storageState: evidence('..', '.auth', 'sales-b.json') });
  const page = await ctx.newPage();
  await page.goto('/clients');
  await settle(page);
  await page.route(/\/api\/v1\/customers\?/, (route) =>
    route.fulfill({ status: 401, json: { statusCode: 401, message: 'Session expirée.' } }),
  );
  await page.getByRole('searchbox').first().fill('QA');
  await page.waitForURL(/\/connexion/, { timeout: 30_000 });
  await page.screenshot({ path: evidence('phase5', 'errors', '401-redirect.png') });
  expect(page.url()).toContain('redirect=');
  await ctx.close();
});
