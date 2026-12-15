import { FAKE_LOGIN } from './support/fake-api';
import { expect, test } from './support/test';

test.use({ signedIn: false });

test.describe('Connexion (cahier §9)', () => {
  test('identifiants puis code SMS, retour à la page demandée', async ({ page, api }) => {
    await page.goto('/clients');
    await expect(page).toHaveURL(/\/connexion\?redirect=%2Fclients/);

    await page.getByLabel('Numéro de téléphone ou e-mail').fill(FAKE_LOGIN.identifier);
    await page.getByLabel('Mot de passe', { exact: true }).fill(FAKE_LOGIN.password);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByText(/envoyé par SMS au/)).toBeVisible();
    await page.getByLabel('Code de vérification').fill(FAKE_LOGIN.otp);
    await page.getByRole('button', { name: 'Valider' }).click();

    await expect(page).toHaveURL(/\/clients$/);
    await expect(page.getByRole('heading', { name: 'Clients', level: 1 })).toBeVisible();
    expect(api.signedIn).toBe(true);
  });

  test('mot de passe incorrect : message de l’API, aucune session', async ({ page, api }) => {
    await page.goto('/connexion');
    await page.getByLabel('Numéro de téléphone ou e-mail').fill(FAKE_LOGIN.identifier);
    await page.getByLabel('Mot de passe', { exact: true }).fill('mauvais-mot-de-passe');
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByRole('alert')).toContainText('Identifiant ou mot de passe incorrect.');
    expect(api.signedIn).toBe(false);
  });

  test('code faux puis code juste', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Numéro de téléphone ou e-mail').fill(FAKE_LOGIN.identifier);
    await page.getByLabel('Mot de passe', { exact: true }).fill(FAKE_LOGIN.password);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await page.getByLabel('Code de vérification').fill('000000');
    await page.getByRole('button', { name: 'Valider' }).click();
    await expect(page.getByText('Code incorrect ou expiré.')).toBeVisible();

    await page.getByLabel('Code de vérification').fill(FAKE_LOGIN.otp);
    await page.getByRole('button', { name: 'Valider' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
