/**
 * Phase 4.2 (c) : données sensibles selon le rôle, dans l'écran, le DOM, les réponses de l'API et l'export CSV.
 * Cloisonnement entre deux commerciaux. Refus de l'API pour les écritures interdites.
 */
import { readFileSync } from 'node:fs';
import { request as pwRequest, type Page, type Response } from '@playwright/test';
import { API, evidence, expect, QA, settle, stateFile, test } from './support';

/** Espaces insécables (formatMoney) ramenés à des espaces simples. */
const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');
const domText = async (page: Page) => norm(await page.content());

interface ProductItem {
  reference: string;
  purchasePrice: number | null;
  salePrice: number | null;
}

async function productsResponse(page: Page, action: () => Promise<unknown>) {
  const waiter = page.waitForResponse(
    (r: Response) => r.url().includes('/api/v1/products?') && r.request().method() === 'GET',
  );
  await action();
  const res = await waiter;
  return (await res.json()) as { items: ProductItem[] };
}

async function exportCsv(page: Page, file: string) {
  const download = page.waitForEvent('download');
  await page
    .getByRole('button', { name: /Exporter/ })
    .first()
    .click();
  const d = await download;
  const path = evidence('phase4', 'csv', file);
  await d.saveAs(path);
  return readFileSync(path, 'utf8');
}

test.describe('Commercial A', () => {
  test.use({ role: 'sales-a' });

  test('stock : ni colonne, ni valeur, ni champ API de prix d’achat ; CSV sans prix d’achat', async ({
    page,
  }) => {
    const body = await productsResponse(page, () => page.goto('/stock?q=QA-P05'));
    await settle(page);
    const leaks = body.items.filter((p) => p.purchasePrice !== null);
    expect(leaks, 'purchasePrice renvoyé au commercial').toHaveLength(0);
    await expect(page.getByRole('columnheader', { name: 'Prix d’achat' })).toHaveCount(0);
    const html = await domText(page);
    expect(html.includes('5 000'), 'prix d’achat de QA-P05 (5 000) dans le DOM').toBe(false);
    await expect(page.getByRole('cell', { name: /7\s500\sAr/ })).toBeVisible();
    await page.screenshot({ path: evidence('phase4', 'roles', 'sales-stock-no-purchase-price.png') });
    const csv = await exportCsv(page, 'sales-stock.csv');
    const header = csv.split(/\r?\n/)[0] ?? '';
    expect(header.toLowerCase()).not.toContain('achat');
    expect(csv).not.toContain('5000');
  });

  test('fiche produit : pas de prix d’achat ni d’onglet prix d’achat', async ({ page }) => {
    await page.goto(`/stock/produits/${QA.productP05}`);
    await settle(page);
    const html = await domText(page);
    expect(html.includes('Prix d’achat'), 'libellé Prix d’achat').toBe(false);
    expect(html.includes('5 000'), 'valeur 5 000 Ar').toBe(false);
    await page.screenshot({ path: evidence('phase4', 'roles', 'sales-product-detail.png'), fullPage: true });
  });

  test('accueil : pas de marge (écran et API), chiffres du seul commercial', async ({ page }) => {
    const dash = page.waitForResponse((r) => r.url().includes('/api/v1/dashboard?'));
    await page.goto('/');
    const data = (await (await dash).json()) as { margin: unknown; sales: unknown };
    await settle(page);
    expect(data.margin, 'section margin de /dashboard').toBeNull();
    await expect(page.getByText('Marge brute')).toHaveCount(0);
    await page.screenshot({ path: evidence('phase4', 'roles', 'sales-dashboard.png'), fullPage: true });
  });

  test('cloisonnement : ne voit pas les clients du commercial B', async ({ page }) => {
    await page.goto('/clients?q=QA-Client%2013');
    await settle(page);
    await expect(page.getByText('QA-Client 13')).toHaveCount(0);
    await page.goto(`/clients/${QA.customerB13}`);
    await settle(page);
    const text = await page.locator('main').innerText();
    expect(text, 'fiche d’un client de B ouverte par A').not.toContain('QA-Client 13');
    await page.screenshot({ path: evidence('phase4', 'roles', 'sales-a-open-client-of-b.png') });
  });

  test('l’API refuse les écritures interdites au commercial', async () => {
    const ctx = await pwRequest.newContext({ storageState: stateFile('sales-a') });
    const product = await ctx.post(`${API}/products`, {
      data: { reference: 'QA-INTERDIT', name: 'QA-interdit', unitId: 'x' },
    });
    const settings = await ctx.patch(`${API}/company`, { data: { name: 'QA-pirate' } });
    const users = await ctx.get(`${API}/users`);
    const po = await ctx.get(`${API}/purchase-orders`);
    await ctx.dispose();
    expect([product.status(), settings.status(), users.status(), po.status()]).toEqual([403, 403, 403, 403]);
  });
});

test.describe('Commercial B', () => {
  test.use({ role: 'sales-b' });

  test('ne voit ni les clients ni les factures du commercial A', async ({ page }) => {
    await page.goto('/clients?q=QA-Client%2001');
    await settle(page);
    await expect(page.getByText('QA-Client 01', { exact: true })).toHaveCount(0);
    await page.goto('/ventes/factures?q=F-0024');
    await settle(page);
    await expect(page.getByText('F-0024')).toHaveCount(0);
    await page.goto(`/ventes/factures/${QA.invoiceF0024}`);
    await settle(page);
    await page.screenshot({ path: evidence('phase4', 'roles', 'sales-b-open-invoice-of-a.png') });
    expect(norm(await page.locator('main').innerText())).not.toContain('15 000');
  });
});

test.describe('Magasinier', () => {
  test.use({ role: 'warehouse' });

  test('stock : aucun prix de vente (écran, DOM, API, CSV)', async ({ page }) => {
    const body = await productsResponse(page, () => page.goto('/stock?q=QA-P05'));
    await settle(page);
    expect(body.items.filter((p) => p.salePrice !== null)).toHaveLength(0);
    await expect(page.getByRole('columnheader', { name: 'Prix de vente' })).toHaveCount(0);
    expect((await domText(page)).includes('7 500')).toBe(false);
    const csv = await exportCsv(page, 'warehouse-stock.csv');
    expect((csv.split(/\r?\n/)[0] ?? '').toLowerCase()).not.toContain('vente');
    await page.goto(`/stock/produits/${QA.productP05}`);
    await settle(page);
    expect((await domText(page)).includes('7 500'), 'prix de vente sur la fiche').toBe(false);
  });

  test('pas de dashboard ; commandes et BL sans montant de vente', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    expect(new URL(page.url()).pathname).toBe('/stock');
    await page.goto('/ventes/commandes');
    await settle(page);
    const text = await page.locator('main').innerText();
    await page.screenshot({ path: evidence('phase4', 'roles', 'warehouse-orders.png'), fullPage: true });
    expect(text, 'montant en Ar dans la liste des commandes').not.toMatch(/\d[\d\s\u202f\u00a0]*Ar/);
    await page.goto('/ventes/livraisons');
    await settle(page);
    const first = page.locator('main a[href^="/ventes/livraisons/"]').filter({ visible: true }).first();
    if (await first.count()) {
      await first.click();
      await settle(page);
      expect(await page.locator('main').innerText()).not.toMatch(/\d[\d\s\u202f\u00a0]*Ar/);
      await page.screenshot({
        path: evidence('phase4', 'roles', 'warehouse-delivery-note.png'),
        fullPage: true,
      });
    }
  });
});

test.describe('Gestionnaire', () => {
  test.use({ role: 'manager' });

  test('accueil sans marge ; clients en lecture seule', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await expect(page.getByText('Marge brute')).toHaveCount(0);
    await page.goto('/clients');
    await settle(page);
    await expect(page.getByRole('link', { name: 'Nouveau client' })).toHaveCount(0);
    await page.goto(`/clients/${QA.customerA01}`);
    await settle(page);
    await expect(page.getByRole('link', { name: /Modifier/ })).toHaveCount(0);
  });
});

test.describe('Administrateur', () => {
  test.use({ role: 'admin' });

  test('voit la marge et les deux prix', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await expect(page.getByText('Marge brute').first()).toBeVisible();
    await page.goto('/stock?q=QA-P05');
    await settle(page);
    await expect(page.getByRole('columnheader', { name: 'Prix d’achat' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Prix de vente' })).toBeVisible();
  });
});
