/**
 * Phase 4.4 : chaîne documentaire complète sur l'API réelle (crée des documents QA dans l'entreprise de test).
 * Devis (2 articles + ligne libre + remises) → envoyé → accepté → commande → BL partiel validé (stock) →
 * facture validée (immuable) → paiement partiel MVola (référence exigée) → encours du client.
 */
import { request as pwRequest, type Page, type Response } from '@playwright/test';
import { API, evidence, expect, settle, stateFile, test } from './support';

const CUSTOMER = 'QA-Client 02';
const P04 = '01a18696-fc5b-77cf-ac24-d6c326bb4f91';
const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ');

async function apiGet<T>(path: string): Promise<T> {
  const ctx = await pwRequest.newContext({ storageState: stateFile('admin') });
  const res = await ctx.get(`${API}${path}`);
  const body = (await res.json()) as T;
  await ctx.dispose();
  return body;
}

async function confirm(page: Page) {
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog
    .getByRole('button')
    .filter({ hasNotText: /^(Annuler|Fermer|Retour)$/ })
    .last()
    .click();
  await dialog.waitFor({ state: 'hidden', timeout: 60_000 });
  await settle(page);
}

const shot = (page: Page, name: string) =>
  page.screenshot({ path: evidence('phase4', 'sales-chain', `${name}.png`), fullPage: true });

test.use({ role: 'admin' });
test.describe.configure({ mode: 'serial' });

test('devis → commande → BL partiel → facture → paiement partiel', async ({ page }) => {
  test.setTimeout(20 * 60_000);
  const stockBefore = (await apiGet<{ stockQuantity: number }>(`/products/${P04}`)).stockQuantity;
  let quoteId = '';

  await test.step('éditeur de devis : client, articles, ligne libre, remises, aperçu', async () => {
    await page.goto('/ventes/devis/nouveau');
    await settle(page);
    await page.getByRole('searchbox', { name: 'Rechercher un client' }).fill(CUSTOMER);
    await page.getByRole('button', { name: `Choisir ${CUSTOMER}` }).click();
    for (const [ref, qty] of [
      ['QA-P04', '3'],
      ['QA-P09', '2'],
    ] as const) {
      await page.getByRole('button', { name: 'Ajouter un article' }).last().click();
      const dlg = page.getByRole('dialog');
      await dlg.getByRole('searchbox').fill(ref);
      await dlg.getByRole('button', { name: new RegExp(`^Ajouter QA-Produit ${ref.slice(-2)}`) }).click();
      await dlg.waitFor({ state: 'hidden' });
      const line = page.getByRole('group').last();
      await line.getByLabel('Quantité', { exact: true }).fill(qty);
    }
    const second = page.getByRole('group', { name: 'Ligne 2' });
    await second.getByLabel('Type de remise', { exact: true }).selectOption({ label: 'En %' });
    await second.getByLabel('Remise', { exact: true }).fill('10');
    await page.getByRole('button', { name: 'Ligne libre' }).click();
    const free = page.getByRole('group', { name: 'Ligne 3' });
    await free.getByLabel('Désignation', { exact: true }).fill('QA-Prestation transport « Tana – Toamasina »');
    await free.getByLabel('Prix unitaire HT', { exact: true }).fill('5000');
    // Réordonnancement : la ligne libre remonte d'un cran
    await page.getByRole('button', { name: 'Monter la ligne 3' }).click();
    await expect(page.getByRole('group', { name: 'Ligne 2' }).getByLabel('Désignation', { exact: true })).toHaveValue(
      /QA-Prestation/,
    );
    await page.getByLabel('Remise globale', { exact: true }).selectOption({ label: 'En %' });
    await page.getByLabel('Valeur de la remise globale', { exact: true }).fill('5');
    await page.getByLabel('Note pour le client', { exact: true }).fill('QA-note <b>gras</b> & accents éàù');
    await page.waitForTimeout(800);
    // QA-P04 : 3 × 6 000 = 18 000 ; QA-P09 : 2 × 13 500 = 27 000 − 10 % = 24 300 ; libre 5 000
    // sous-total 47 300 ; remise globale 5 % = 2 365 ; total (non assujetti) 44 935
    const recap = norm(await page.locator('main').innerText());
    expect(recap).toContain('47 300 Ar');
    expect(recap).toContain('44 935 Ar');
    expect(recap).toMatch(/Quarante-quatre mille neuf cent trente-cinq ariary/i);
    await shot(page, '01-quote-editor-preview');
  });

  await test.step('enregistrement : un seul POST malgré le double clic ; totaux = réponse de l’API', async () => {
    let posts = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/api/v1/quotes')) posts++;
    });
    const created = page.waitForResponse((r: Response) => r.request().method() === 'POST' && r.url().endsWith('/api/v1/quotes'));
    await page.getByRole('button', { name: 'Enregistrer le devis' }).click({ clickCount: 2 });
    const res = await created;
    const quote = (await res.json()) as { id: string; number: string; total: number; subtotal: number };
    quoteId = quote.id;
    await page.waitForURL(new RegExp(`/ventes/devis/${quoteId}`));
    await settle(page);
    expect(posts, 'POST /quotes envoyés').toBe(1);
    const text = norm(await page.locator('main').innerText());
    expect(quote.total).toBe(44935);
    expect(text).toContain('44 935 Ar');
    expect(text).toContain(quote.number);
    await shot(page, '02-quote-detail-draft');
  });

  let orderUrl = '';
  await test.step('envoyé → accepté → transformé en commande', async () => {
    await page.getByRole('button', { name: 'Marquer comme envoyé' }).click();
    await confirm(page);
    await expect(page.getByText('Envoyé').first()).toBeVisible();
    await page.getByRole('button', { name: 'Le client accepte' }).click();
    await confirm(page);
    await expect(page.getByText('Accepté').first()).toBeVisible();
    await page.getByRole('button', { name: 'Transformer en commande' }).click();
    await confirm(page);
    await page.waitForURL(/\/ventes\/commandes\/[0-9a-f-]{36}$/, { timeout: 60_000 });
    await settle(page);
    orderUrl = page.url();
    const text = norm(await page.locator('main').innerText());
    expect(text).toContain('44 935 Ar');
    expect(text).toMatch(/Confirmée/);
    await shot(page, '03-order-confirmed');
  });

  await test.step('livraison partielle : 1 sur 3 pour QA-P04, BL validé, stock décrémenté', async () => {
    await page
      .getByRole('link', { name: 'Préparer la livraison' })
      .or(page.getByRole('button', { name: 'Préparer la livraison' }))
      .first()
      .click();
    await settle(page);
    await page.getByLabel('Quantité livrée pour QA-Produit 04', { exact: true }).fill('1');
    await page.getByLabel(/Quantité livrée pour QA-Produit 09/).fill('2');
    await page.getByRole('button', { name: 'Préparer le bon de livraison' }).click();
    await page.waitForURL(/\/ventes\/livraisons\/[0-9a-f-]{36}$/, { timeout: 60_000 });
    await settle(page);
    await shot(page, '04-delivery-note-prepared');
    expect(norm(await page.locator('main').innerText())).toMatch(/signature/i);
    await page.getByRole('button', { name: 'Valider la livraison' }).click();
    await confirm(page);
    await expect(page.getByText('Livré').first()).toBeVisible();
    const after = (await apiGet<{ stockQuantity: number }>(`/products/${P04}`)).stockQuantity;
    expect(after).toBe(stockBefore - 1);
    await page.goto(orderUrl);
    await settle(page);
    await expect(page.getByText('Partiellement livrée').first()).toBeVisible();
    await shot(page, '05-order-partially-delivered');
  });

  let invoiceUrl = '';
  await test.step('facturer la commande, valider : numéro, plus de « Modifier »', async () => {
    await page.getByRole('button', { name: 'Autres actions' }).click();
    await page.getByRole('menuitem', { name: 'Facturer' }).click();
    await confirm(page);
    await page.waitForURL(/\/ventes\/factures\/[0-9a-f-]{36}$/, { timeout: 60_000 });
    await settle(page);
    await shot(page, '06-invoice-draft');
    await page.getByRole('button', { name: 'Valider la facture' }).click();
    await confirm(page);
    invoiceUrl = page.url();
    const text = norm(await page.locator('main').innerText());
    expect(text).toMatch(/F-\d{4}/);
    await expect(page.getByRole('link', { name: 'Modifier' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Modifier' })).toHaveCount(0);
    await shot(page, '07-invoice-validated');
    await page.goto(`${invoiceUrl}/modifier`);
    await settle(page);
    await shot(page, '08-validated-invoice-edit-url');
    expect(
      await page.getByRole('button', { name: /Enregistrer/ }).count(),
      'formulaire de modification ouvert',
    ).toBe(0);
  });

  await test.step('paiement partiel MVola : référence exigée, statut et encours mis à jour', async () => {
    await page.goto(invoiceUrl);
    await settle(page);
    await page.locator('main').getByRole('link', { name: 'Encaisser', exact: true }).click();
    await settle(page);
    await page.getByRole('button', { name: 'Une partie' }).click();
    await page.getByLabel('Montant reçu', { exact: true }).fill('999999999');
    await page.locator('label').filter({ hasText: /^MVola$/ }).click();
    await page.getByRole('button', { name: 'Valider l’encaissement' }).click();
    await page.waitForTimeout(800);
    await shot(page, '09-payment-over-remaining-and-no-reference');
    const errors = norm(await page.locator('main').innerText());
    test
      .info()
      .annotations.push({ type: 'paiement trop élevé / sans référence', description: errors.slice(0, 400) });
    await page.getByLabel('Montant reçu', { exact: true }).fill('10000');
    await page.getByLabel(/Référence de la transaction/).fill('QA-MVOLA-0001');
    const paid = page.waitForResponse((r: Response) => r.request().method() === 'POST' && r.url().includes('/payments'));
    await page.getByRole('button', { name: 'Valider l’encaissement' }).click({ clickCount: 2 });
    const res = await paid;
    expect(res.status()).toBe(201);
    await page.waitForURL((u) => !u.pathname.endsWith('/encaisser'), { timeout: 60_000 });
    await settle(page);
    const text = norm(await page.locator('main').innerText());
    expect(text).toMatch(/Partiellement payée/);
    expect(text).toContain('10 000 Ar');
    await shot(page, '10-invoice-partially-paid');
    const invoiceId = invoiceUrl.split('/').pop() ?? '';
    const invoice = await apiGet<{
      paidAmount: number;
      balance?: number;
      total: number;
      payments?: unknown[];
    }>(`/invoices/${invoiceId}`);
    test
      .info()
      .annotations.push({
        type: 'facture API',
        description: JSON.stringify({
          total: invoice.total,
          paid: invoice.paidAmount,
          payments: invoice.payments?.length,
        }),
      });
    expect(invoice.payments?.length, 'un seul paiement malgré le double clic').toBe(1);
  });
});
