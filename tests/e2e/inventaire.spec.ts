import { expect, test } from './support/test';

test.describe('Inventaire (cahier §9)', () => {
  test('lance, compte, justifie l’écart, valide : le stock est corrigé', async ({ page, api }) => {
    await page.goto('/stock/inventaires');
    await page.getByRole('button', { name: 'Nouvel inventaire' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nouvel inventaire' });
    await dialog.getByRole('button', { name: 'Lancer l’inventaire' }).click();

    await expect(page.getByRole('heading', { name: /Inventaire INV-0001/, level: 1 })).toBeVisible();

    // Comptage au pouce : Entrée passe au produit suivant
    const cement = page.getByLabel('Quantité comptée pour Ciment 50 kg');
    await cement.fill('38');
    await cement.press('Enter');
    const water = page.getByLabel('Quantité comptée pour Eau minérale 1,5 L');
    await expect(water).toBeFocused();
    await water.fill('130');
    await water.press('Enter');

    // Écart sur le ciment (40 → 38) : comptage enregistré aussitôt, motif exigé avant la validation
    await expect.poll(() => api.inventories[0]?.lines[0]?.countedQuantity).toBe(38);
    await expect(page.getByText('Comptage enregistré. Motif à indiquer avant la validation.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Valider l’inventaire' })).toBeDisabled();
    await page.getByLabel('Motif').selectOption({ label: 'Produit abîmé ou cassé' });
    await expect.poll(() => api.inventories[0]?.lines[0]?.reason).toBe('Produit abîmé ou cassé');

    await page.getByRole('button', { name: 'Valider l’inventaire' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Valider et corriger le stock' }).click();

    await expect(page.getByText('Validé', { exact: true }).first()).toBeVisible();
    expect(api.products.find((product) => product.id === 'p-cim')?.stockQuantity).toBe(38);
    await expect(page.getByLabel('Quantité comptée pour Ciment 50 kg')).toHaveCount(0);
  });
});
