/**
 * Phases 4.3 à 4.9 : contrôles ciblés par module sur l'API réelle (administrateur sauf mention).
 * Écritures limitées aux données QA ; la TVA de l'entreprise est remise à son état d'origine en fin de test.
 */
import { writeFileSync } from 'node:fs';
import { request as pwRequest, type Page, type Response } from '@playwright/test';
import { API, evidence, expect, QA, settle, stateFile, test } from './support';

const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ');
const P02 = QA.productP02;

async function api() {
  return pwRequest.newContext({ storageState: stateFile('admin') });
}
async function stockOf(id: string) {
  const ctx = await api();
  const p = (await (await ctx.get(`${API}/products/${id}`)).json()) as { stockQuantity: number };
  await ctx.dispose();
  return p.stockQuantity;
}
const shot = (page: Page, name: string) =>
  page.screenshot({ path: evidence('phase4', 'modules', `${name}.png`), fullPage: true });

async function confirm(page: Page) {
  const dialog = page.getByRole('dialog').last();
  await dialog
    .getByRole('button')
    .filter({ hasNotText: /^(Annuler|Fermer|Retour)$/ })
    .last()
    .click();
  await settle(page);
}

test.use({ role: 'admin' });

test('stock : ajustement sans motif refusé, avec motif enregistré dans les mouvements', async ({ page }) => {
  await page.goto(`/stock/produits/${QA.productP05}`);
  await settle(page);
  await page.getByRole('button', { name: 'Ajuster le stock' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg
    .getByRole('button', { name: 'Retirer' })
    .click()
    .catch(() => undefined);
  await dlg
    .getByLabel(/Quantité/)
    .first()
    .fill('1');
  let posts = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/stock/adjustments')) posts++;
  });
  await dlg.getByRole('button', { name: 'Enregistrer l’ajustement' }).click();
  await page.waitForTimeout(800);
  await shot(page, 'stock-adjust-no-reason');
  expect(posts, 'POST envoyé sans motif').toBe(0);
  expect(norm(await dlg.innerText())).toMatch(/motif/i);
  await dlg.getByLabel('Motif', { exact: true }).fill('QA-casse constatée');
  const before = await stockOf(QA.productP05);
  await dlg.getByRole('button', { name: 'Enregistrer l’ajustement' }).click();
  await dlg.waitFor({ state: 'hidden' });
  await settle(page);
  expect(await stockOf(QA.productP05)).toBe(before - 1);
  await page.goto('/stock/mouvements');
  await settle(page);
  await expect(page.getByRole('cell', { name: 'QA-casse constatée' }).first()).toBeVisible();
  await shot(page, 'stock-movements-after-adjust');
});

test('photo produit : format et poids refusés avant l’envoi', async ({ page }, info) => {
  const gif = info.outputPath('photo.gif');
  const big = info.outputPath('photo-3mo.png');
  writeFileSync(gif, Buffer.from('R0lGODlhAQABAAAAACw=', 'base64'));
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(3 * 1024 * 1024, 1)]);
  writeFileSync(big, png);
  await page.goto(`/stock/produits/${QA.productP05}`);
  await settle(page);
  let uploads = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/photo')) uploads++;
  });
  const input = page.locator('input[type="file"]').first();
  const messages: string[] = [];
  for (const file of [gif, big]) {
    await input.setInputFiles(file);
    await page.waitForTimeout(800);
    messages.push(
      /[^.]*(PNG|JPEG|2 Mo|format|lourd|volumineu)[^.]*\./i.exec(
        norm(await page.locator('main').innerText()),
      )?.[0] ?? '',
    );
  }
  await shot(page, 'product-photo-refused');
  info.annotations.push({ type: 'messages', description: messages.join(' | ') });
  expect(uploads).toBe(0);
  expect(
    messages.every((m) => m.length > 0),
    messages.join(' | '),
  ).toBe(true);
});

test('achats : comparatif « Meilleur prix » puis BC prérempli chez le fournisseur choisi, réception partielle → stock', async ({
  page,
}) => {
  test.setTimeout(10 * 60_000);
  await page.goto(`/achats/demandes-de-prix/${QA.priceRequest}/comparer`);
  await settle(page);
  await shot(page, 'purchase-comparison');
  const text = norm(await page.locator('main').innerText());
  expect(text).toContain('Meilleur prix');
  await page.getByRole('button', { name: 'Commander chez QA-Fournisseur Alpha' }).first().click();
  await confirm(page);
  // L'écran ouvre le BC brouillon créé ; il est relu dans l'API
  await page.waitForURL(/\/achats\/bons-de-commande\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  const ctx = await api();
  const po = (await (
    await ctx.get(`${API}/purchase-orders/${page.url().split('/').pop() ?? ''}`)
  ).json()) as {
    id: string;
    supplier?: { name: string };
    lines?: { unitPrice: number }[];
  };
  await ctx.dispose();
  expect(po.supplier?.name).toBe('QA-Fournisseur Alpha');
  expect(po.lines?.map((l) => l.unitPrice).sort()).toEqual([1800, 2900, 4000].sort());
  await page.goto(`/achats/bons-de-commande/${po.id}`);
  await settle(page);
  await shot(page, 'purchase-order-draft');
  await page
    .getByRole('button', { name: /Envoyer|Marquer comme envoyé/ })
    .first()
    .click();
  await confirm(page);
  const before = await stockOf(P02);
  await page
    .getByRole('link', { name: 'Réceptionner' })
    .or(page.getByRole('button', { name: 'Réceptionner' }))
    .first()
    .click();
  await settle(page);
  await shot(page, 'goods-receipt-form');
  const qty = page.getByRole('textbox', { name: 'Quantité reçue de QA-Produit 02' });
  await qty.fill('20');
  await page.getByRole('button', { name: 'Valider la réception' }).first().click();
  await confirm(page);
  await page.waitForTimeout(1500);
  await shot(page, 'goods-receipt-validated');
  expect(await stockOf(P02)).toBe(before + 20);
  await page.goto(`/achats/bons-de-commande/${po.id}`);
  await settle(page);
  expect(norm(await page.locator('main').innerText())).toMatch(/Partiellement reçu/);
});

test('recouvrement : relance « Copier » enregistrée dans l’historique du client', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/a-encaisser');
  await settle(page);
  await page
    .getByRole('button', { name: /Relancer la facture F-0023/ })
    .or(page.getByRole('link', { name: /Relancer la facture F-0023/ }))
    .first()
    .click();
  await settle(page);
  const panel = page
    .getByRole('dialog')
    .or(page.locator('aside, section').filter({ hasText: 'Relancer' }))
    .last();
  await shot(page, 'collection-reminder-panel');
  const message = page
    .getByRole('textbox')
    .filter({ hasText: /F-0023|QA-Client Retard/ })
    .first();
  const prefilled = (await message.inputValue().catch(() => '')) || norm(await panel.innerText());
  expect(prefilled).toMatch(/F-0023/);
  const saved = page.waitForResponse(
    (r: Response) => r.url().includes('/reminders') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Copier' }).first().click();
  expect((await saved).status()).toBe(201);
  await page.goto(`/clients/${QA.customerRetard}`);
  await settle(page);
  await page.getByRole('tab', { name: /Historique/ }).click();
  await settle(page);
  await shot(page, 'customer-timeline-reminder');
  expect(norm(await page.locator('main').innerText())).toMatch(/Relance/i);
});

test('accueil : période personnalisée incohérente (fin avant début)', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await page.getByRole('button', { name: 'Personnalisée' }).click();
  await page.getByLabel(/^Du/).fill('2026-10-20');
  await page.getByLabel(/^Au/).fill('2026-10-01');
  await page.getByLabel(/^Au/).blur();
  await page.waitForTimeout(2500);
  await shot(page, 'dashboard-invalid-period');
  const text = norm(await page.locator('main').innerText());
  info(page, text);
  // Écart QA-033 : la date de fin antérieure est refusée, avec un message générique
  expect(text).toMatch(/avant|après|invalide|incohérent|antérieure|postérieure|Choisissez les deux dates/i);
});

function info(_page: Page, text: string) {
  test.info().annotations.push({ type: 'texte', description: text.slice(0, 400) });
}

test('accueil : les alertes mènent à la liste filtrée', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  const alerts = page
    .locator('main section, main div')
    .filter({ has: page.getByRole('heading', { name: 'Alertes' }) })
    .last();
  const targets: string[] = [];
  for (const label of [/factures en retard/, /sous le seuil/, /promesses non tenues/, /plafond/]) {
    await page.goto('/');
    await settle(page);
    const item = alerts
      .getByRole('link', { name: label })
      .or(alerts.getByRole('button', { name: label }))
      .first();
    await item.click();
    await settle(page);
    targets.push(`${label.source} → ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
  }
  test.info().annotations.push({ type: 'destinations', description: targets.join(' | ') });
  expect(targets.every((t) => !t.endsWith('→ /'))).toBe(true);
});

test('recherche globale : numéro de document, clavier', async ({ page }) => {
  await page.goto('/clients');
  await settle(page);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('F-0026');
  await page.waitForTimeout(3000);
  await shot(page, 'global-search-invoice-number');
  await page.keyboard.press('Enter');
  await settle(page);
  expect(page.url()).toMatch(/\/ventes\/factures\/[0-9a-f-]{36}$/);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('zzzz-introuvable-qa');
  await page.waitForTimeout(3000);
  expect(norm(await page.getByRole('dialog').innerText())).toMatch(/Aucun/i);
});

test.describe('fuseau du navigateur différent (America/Los_Angeles)', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });
  test('les dates affichées restent celles d’Antananarivo', async ({ page }) => {
    await page.goto('/ventes/factures?q=F-0016');
    await settle(page);
    const text = norm(await page.locator('main').innerText());
    await shot(page, 'timezone-los-angeles-invoices');
    // F-0016 : émise le 19/10/2026, échéance 03/11/2026 (heure d'Antananarivo)
    expect(text).toContain('03/11/2026');
    expect(text).not.toContain('02/11/2026');
  });
});

test('fiche client : Appeler (tel:) et WhatsApp (wa.me) bien formés, historique avec liens', async ({
  page,
}) => {
  await page.goto('/clients/01a18697-28b3-77db-9d72-0bf1643457a9');
  await settle(page);
  const tel = await page
    .getByRole('link', { name: /Appeler/ })
    .first()
    .getAttribute('href');
  const wa = await page
    .getByRole('link', { name: /WhatsApp/ })
    .first()
    .getAttribute('href');
  test.info().annotations.push({ type: 'liens', description: `${String(tel)} | ${String(wa)}` });
  expect(tel).toBe('tel:+261340010002');
  expect(wa).toMatch(/^https:\/\/wa\.me\/261340010002/);
  await page.getByRole('tab', { name: /Historique/ }).click();
  await settle(page);
  await expect(page.locator('main a[href^="/ventes/"]').nth(2)).toBeVisible({ timeout: 60_000 });
  await shot(page, 'customer-history');
  const links = await page.locator('main a[href^="/ventes/"]').count();
  expect(links).toBeGreaterThan(2);
});

test('formulaire client : obligatoires, téléphone et e-mail invalides, saisie tolérante, doublon confirmé', async ({
  page,
}) => {
  await page.goto('/clients/nouveau');
  await settle(page);
  await page
    .getByRole('button', { name: /Créer|Enregistrer/ })
    .last()
    .click();
  await page.waitForTimeout(600);
  const required = norm(await page.locator('main').innerText());
  await page.getByLabel(/^Nom/).first().fill('QA-Client formulaire');
  await page
    .getByLabel(/^Téléphone/)
    .first()
    .fill('12345');
  await page
    .getByLabel(/^E-mail/)
    .first()
    .fill('pas-un-email');
  await page
    .getByRole('button', { name: /Créer|Enregistrer/ })
    .last()
    .click();
  await page.waitForTimeout(600);
  await shot(page, 'customer-form-errors');
  const invalid = norm(await page.locator('main').innerText());
  test.info().annotations.push({
    type: 'messages',
    description: `${required.slice(0, 300)} || ${invalid.slice(0, 300)}`,
  });
  expect(invalid).toMatch(/Numéro de téléphone invalide/);
  expect(invalid).toMatch(/Adresse e-mail invalide/);
  await page
    .getByLabel(/^E-mail/)
    .first()
    .fill('');
  await page
    .getByLabel(/^Téléphone/)
    .first()
    .fill('+261 34 00 100 01');
  const res = page.waitForResponse(
    (r: Response) => r.url().endsWith('/api/v1/customers') && r.request().method() === 'POST',
  );
  await page
    .getByRole('button', { name: /Créer|Enregistrer/ })
    .last()
    .click();
  expect((await res).status()).toBe(409);
  await settle(page);
  await shot(page, 'customer-duplicate-warning');
  await expect(page.getByText(/QA-Client 01/).first()).toBeVisible();
  const res2 = page.waitForResponse(
    (r: Response) => r.url().endsWith('/api/v1/customers') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Créer quand même' }).click();
  expect((await res2).status()).toBe(201);
});

test('TVA : entreprise assujettie → TVA dans l’aperçu du devis ; remise à l’état d’origine', async ({
  page,
}) => {
  const ctx = await api();
  const before = (await (await ctx.get(`${API}/company`)).json()) as { vatSubject: boolean; vatRate: number };
  try {
    await page.goto('/parametres/factures');
    await settle(page);
    await page
      .getByText(/assujetti/i)
      .filter({ hasNot: page.getByText(/non/i) })
      .first()
      .click()
      .catch(() => undefined);
    await shot(page, 'settings-vat');
    const patched = await ctx.patch(`${API}/company`, { data: { vatSubject: true } });
    expect(patched.status()).toBe(200);
    await page.goto('/ventes/devis/nouveau');
    await settle(page);
    await page.getByRole('searchbox', { name: 'Rechercher un client' }).fill('QA-Client 03');
    await page.getByRole('button', { name: 'Choisir QA-Client 03' }).click();
    await page.getByRole('button', { name: 'Ajouter un article' }).last().click();
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('searchbox').fill('QA-P10');
    await dlg.getByRole('button', { name: /^Ajouter QA-Produit 10/ }).click();
    await page.waitForTimeout(800);
    const text = norm(await page.locator('main').innerText());
    await shot(page, 'quote-preview-with-vat');
    // 15 000 HT + TVA 20 % = 18 000 TTC
    expect(text).toContain('18 000 Ar');
  } finally {
    await ctx.patch(`${API}/company`, { data: { vatSubject: before.vatSubject } });
    await ctx.dispose();
  }
});

test('logo : format et poids refusés avant l’envoi (rien n’est modifié)', async ({ page }, info) => {
  const gif = info.outputPath('logo.gif');
  const big = info.outputPath('logo-3mo.jpg');
  writeFileSync(gif, Buffer.from('R0lGODlhAQABAAAAACw=', 'base64'));
  writeFileSync(big, Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(3 * 1024 * 1024, 7)]));
  await page.goto('/parametres/entreprise');
  await settle(page);
  let uploads = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/company/logo')) uploads++;
  });
  const input = page.locator('input[type="file"]').first();
  await input.setInputFiles(gif);
  await page.waitForTimeout(600);
  const m1 = norm(await page.locator('main').innerText());
  await input.setInputFiles(big);
  await page.waitForTimeout(600);
  const m2 = norm(await page.locator('main').innerText());
  await shot(page, 'company-logo-refused');
  expect(uploads).toBe(0);
  expect(m1).toMatch(/PNG|JPEG/);
  expect(m2).toMatch(/2 Mo/);
});
