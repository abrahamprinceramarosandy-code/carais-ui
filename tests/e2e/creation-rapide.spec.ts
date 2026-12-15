import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

/** Audit axe (WCAG 2.1 A et AA) de la fenêtre ouverte, erreurs de saisie affichées comprises. */
async function expectAccessibleDialog(page: Page) {
  const results = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
}

// Cahier §7 : client, produit, fournisseur créés sans quitter le formulaire du document
test.describe('Création rapide d’un produit et d’un fournisseur (cahier §7)', () => {
  test('devis : un produit absent du catalogue se crée et s’ajoute à la ligne', async ({ page, api }) => {
    await page.goto('/ventes/devis/nouveau');
    await page.getByRole('button', { name: 'Ajouter un article' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Créer un produit' }).click();
    await expect(dialog.getByRole('heading', { name: 'Nouveau produit' })).toBeVisible();

    // Champs obligatoires vérifiés avant l'envoi
    await dialog.getByRole('button', { name: 'Créer et ajouter' }).click();
    await expect(dialog.getByText('Saisissez le nom du produit.')).toBeVisible();
    await expectAccessibleDialog(page);

    await dialog.getByLabel('Nom du produit').fill('Pelle ronde');
    await dialog.getByLabel('Référence').fill('PEL-01');
    await dialog.getByLabel('Unité').selectOption({ label: 'Pièce' });
    await dialog.getByLabel('Prix de vente').fill('25000');
    await dialog.getByRole('button', { name: 'Créer et ajouter' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Produit « Pelle ronde » créé et ajouté.')).toBeVisible();
    await expect(page.getByLabel('Quantité')).toBeVisible();
    // Prix vide = 0, jamais null
    expect(api.products.find((item) => item.reference === 'PEL-01')).toMatchObject({
      name: 'Pelle ronde',
      salePrice: 25000,
      purchasePrice: 0,
    });
  });

  test('référence déjà utilisée : erreur de l’API sur le champ', async ({ page }) => {
    await page.goto('/ventes/devis/nouveau');
    await page.getByRole('button', { name: 'Ajouter un article' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Créer un produit' }).click();
    await dialog.getByLabel('Nom du produit').fill('Ciment bis');
    await dialog.getByLabel('Référence').fill('CIM50');
    await dialog.getByLabel('Unité').selectOption({ label: 'Sac' });
    await dialog.getByRole('button', { name: 'Créer et ajouter' }).click();
    await expect(dialog.getByText('Cette référence est déjà utilisée.')).toBeVisible();
  });

  test('bon de commande : fournisseur puis produit créés sur place', async ({ page, api }) => {
    await page.goto('/achats/bons-de-commande/nouveau');
    await page.getByRole('button', { name: 'Créer un fournisseur' }).click();
    const supplierDialog = page.getByRole('dialog');
    await supplierDialog.getByLabel('Raison sociale').fill('Ets Andry Matériaux');
    await supplierDialog.getByLabel('Ville (facultatif)').fill('Antsirabe');
    await supplierDialog.getByRole('button', { name: 'Créer et choisir' }).click();
    await expect(supplierDialog).toHaveCount(0);
    await expect(page.getByLabel('Fournisseur').locator('option:checked')).toHaveText('Ets Andry Matériaux');

    await page.getByRole('button', { name: 'Ajouter un produit' }).click();
    const productDialog = page.getByRole('dialog');
    await productDialog.getByRole('button', { name: 'Créer un produit' }).click();
    await productDialog.getByLabel('Nom du produit').fill('Clou 8 cm');
    await productDialog.getByLabel('Référence').fill('CLO-08');
    await productDialog.getByLabel('Unité').selectOption({ label: 'Pièce' });
    await productDialog.getByLabel('Prix d’achat').fill('150');
    await productDialog.getByRole('button', { name: 'Créer et ajouter' }).click();
    await expect(page.getByLabel('Quantité de Clou 8 cm')).toBeVisible();

    expect(api.purchases.suppliers.some((item) => item.name === 'Ets Andry Matériaux')).toBe(true);
    expect(api.products.find((item) => item.reference === 'CLO-08')?.purchasePrice).toBe(150);
  });

  test('demande de prix : un fournisseur semblable se choisit au lieu d’être recréé', async ({
    page,
    api,
  }) => {
    api.purchases.addSupplier({ name: 'Ets Rabe Distribution', phone: '+261341111111' });
    await page.goto('/achats/demandes-de-prix/nouvelle');
    await page.getByRole('button', { name: 'Ajouter un fournisseur' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Créer un fournisseur' }).click();
    await dialog.getByLabel('Raison sociale').fill('ets rabe distribution');
    await dialog.getByRole('button', { name: 'Créer et choisir' }).click();
    await expect(dialog.getByText('Un fournisseur semblable existe déjà', { exact: true })).toBeVisible();
    await expectAccessibleDialog(page);
    await dialog.getByRole('button', { name: 'Choisir « Ets Rabe Distribution »' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Retirer Ets Rabe Distribution' })).toBeVisible();
    expect(api.purchases.suppliers).toHaveLength(1);
  });

  test.describe('commercial', () => {
    test.use({ role: 'SALES' });

    test('ne crée pas de produit (cahier §2.1 : stock en lecture)', async ({ page }) => {
      await page.goto('/ventes/devis/nouveau');
      await page.getByRole('button', { name: 'Ajouter un article' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('button', { name: /Ajouter Ciment 50 kg/ })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Créer un produit' })).toHaveCount(0);
    });
  });
});
