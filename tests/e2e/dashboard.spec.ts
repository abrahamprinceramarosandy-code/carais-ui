import { expect, test } from './support/test';

test.describe('Accueil (cahier §6.8)', () => {
  test('administrateur : indicateurs cliquables, à faire, alertes, promos sans action', async ({
    page,
    api,
  }) => {
    api.seedOverdue();
    const dormant = api.seedDormant();

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Bonjour Hanta' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ce mois' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: 'Marge brute' })).toBeVisible();

    // Alertes : facture en retard vers « À encaisser », produit dormant avec son bouton (désactivé en V1)
    await expect(page.getByRole('link', { name: '1 facture en retard' })).toBeVisible();
    await expect(page.getByRole('link', { name: '1 produit dormant' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: `Préparez des promos pour ${dormant.name}` }),
    ).toBeDisabled();

    // La période va dans l'URL ; chaque indicateur mène à sa liste
    await page.getByRole('button', { name: 'Cette année' }).click();
    await expect(page).toHaveURL(/\?periode=annee$/);
    await page.getByRole('link', { name: 'À encaisser', exact: true }).first().click();
    await expect(page).toHaveURL(/\/a-encaisser$/);
  });

  test.describe('gestionnaire', () => {
    test.use({ role: 'MANAGER' });

    test('pas de marge brute (cahier §2 : administrateur seulement)', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('link', { name: 'À réapprovisionner' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Marge brute' })).toHaveCount(0);
    });
  });

  test.describe('commercial', () => {
    test.use({ role: 'SALES' });

    test('ses ventes seulement : ni stock ni achats', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('link', { name: 'Ventes du mois' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'À réapprovisionner' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Achats de la période' })).toHaveCount(0);
    });
  });

  test.describe('magasinier', () => {
    test.use({ role: 'WAREHOUSE' });

    test('pas de dashboard : renvoyé vers le stock', async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL(/\/stock$/);
    });
  });
});
