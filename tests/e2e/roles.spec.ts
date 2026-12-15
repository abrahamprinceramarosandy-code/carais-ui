import type { Page } from '@playwright/test';
import { FAKE_LOGIN } from './support/fake-api';
import { expect, test } from './support/test';

// Menus de la barre latérale : vérifiés sur ordinateur (la barre basse mobile a ses propres tests)
test.skip(({ isMobile }) => isMobile, 'menus vérifiés sur ordinateur');

const MENU = ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock', 'Achats', 'Paramètres'] as const;

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Numéro de téléphone ou e-mail').fill(FAKE_LOGIN.identifier);
  await page.getByLabel('Mot de passe', { exact: true }).fill(FAKE_LOGIN.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByLabel('Code de vérification').fill(FAKE_LOGIN.otp);
  await page.getByRole('button', { name: 'Valider' }).click();
}

async function expectMenu(page: Page, visible: readonly (typeof MENU)[number][]) {
  const sidebar = page.locator('aside');
  for (const entry of MENU) {
    const link = sidebar.getByRole('link', { name: entry, exact: true });
    if (visible.includes(entry)) await expect(link, entry).toBeVisible();
    else await expect(link, entry).toHaveCount(0);
  }
}

test.describe('Commercial (SALES)', () => {
  test.use({ role: 'SALES', signedIn: false });

  test('arrive sur les ventes, voit ses menus, pas les prix d’achat', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/\/ventes\/devis$/);
    await expectMenu(page, ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock']);

    await page.goto('/stock');
    await expect(page.getByRole('columnheader', { name: 'Prix de vente' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Prix d’achat' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Nouveau produit' })).toHaveCount(0);

    await page.goto('/clients');
    await expect(page.getByRole('link', { name: 'Nouveau client' }).first()).toBeVisible();
  });
});

test.describe('Magasinier (WAREHOUSE)', () => {
  test.use({ role: 'WAREHOUSE', signedIn: false });

  test('arrive sur le stock, sans prix de vente ni clients ; compte sans valider', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/\/stock$/);
    await expectMenu(page, ['Ventes', 'Stock', 'Achats']);

    await expect(page.getByRole('columnheader', { name: 'Prix d’achat' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Prix de vente' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Nouveau produit' }).first()).toBeVisible();

    await page.goto('/clients');
    await expect(page.getByRole('heading', { name: 'Accès réservé' })).toBeVisible();

    // Ventes : seulement les commandes à livrer et les bons de livraison
    await page.goto('/ventes');
    await expect(page).toHaveURL(/\/ventes\/livraisons$/);
    await expect(page.getByRole('link', { name: 'Devis', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Commandes', exact: true })).toBeVisible();
    await page.goto('/ventes/factures');
    await expect(page.getByRole('heading', { name: 'Accès réservé' })).toBeVisible();

    await page.goto('/stock/inventaires');
    await page.getByRole('button', { name: 'Nouvel inventaire' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Lancer l’inventaire' }).click();
    await expect(page.getByLabel('Quantité comptée pour Ciment 50 kg')).toBeEditable();
    await expect(
      page.getByText('La validation est faite par l’administrateur.', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Valider l’inventaire' })).toHaveCount(0);
  });

  test('achats : réceptionne les bons de commande, consulte les demandes de prix, sans création', async ({
    page,
    api,
  }) => {
    const supplier = api.purchases.addSupplier({ name: 'Ets Rabe Distribution' });
    const order = api.purchases.seedSentOrder(supplier, [
      { productId: 'p-cim', quantity: 20, unitPrice: 30000 },
    ]);
    api.purchases.seedDemo();
    await login(page);

    await page.goto('/achats');
    await expect(page).toHaveURL(/\/achats\/bons-de-commande$/);
    await expect(page.getByRole('link', { name: 'Nouveau bon de commande' })).toHaveCount(0);

    // Demandes de prix : lecture seule (cahier §2.1, autorisé par l'API depuis le 21/10)
    await page.getByRole('link', { name: 'Demandes de prix', exact: true }).click();
    await expect(page).toHaveURL(/\/achats\/demandes-de-prix$/);
    await expect(page.getByRole('link', { name: 'Nouvelle demande de prix' })).toHaveCount(0);
    await page.getByRole('link', { name: /DP-/ }).first().click();
    await expect(page.getByRole('button', { name: 'Saisir la réponse' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Autres actions' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Comparer les offres' }).click();
    await expect(page.getByRole('button', { name: /^Commander/ })).toHaveCount(0);
    await page.goto('/achats/demandes-de-prix/nouvelle');
    await expect(page.getByRole('heading', { name: 'Accès réservé' })).toBeVisible();

    await page.goto(`/achats/bons-de-commande/${order.id}`);
    await expect(page.getByRole('button', { name: 'Marquer comme envoyé' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Réceptionner' }).click();
    await page.getByRole('button', { name: 'Valider la réception' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Valider la réception' }).click();
    await expect(page.getByText('Reçu', { exact: true }).first()).toBeVisible();
    expect(api.products.find((item) => item.id === 'p-cim')?.stockQuantity).toBe(60);
  });
});

test.describe('Gestionnaire (MANAGER)', () => {
  test.use({ role: 'MANAGER', signedIn: false });

  test('arrive sur l’accueil, tout voir sauf les paramètres, ne crée pas de client', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/\/$/);
    await expectMenu(page, ['Accueil', 'Ventes', 'À encaisser', 'Clients', 'Stock', 'Achats']);

    await page.goto('/clients');
    await expect(page.getByRole('heading', { name: 'Clients', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Nouveau client' })).toHaveCount(0);

    await page.goto('/parametres/entreprise');
    await expect(page.getByRole('heading', { name: 'Accès réservé' })).toBeVisible();
  });
});

test.describe('Administrateur (ADMIN)', () => {
  test.use({ role: 'ADMIN', signedIn: false });

  test('arrive sur l’accueil et voit tous les menus', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/\/$/);
    await expectMenu(page, MENU);
  });
});
