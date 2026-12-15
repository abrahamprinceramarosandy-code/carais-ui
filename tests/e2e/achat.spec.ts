import { expect, test } from './support/test';

test.describe('Réception d’achat → entrée en stock (cahier §9)', () => {
  test('demande de prix à deux fournisseurs, comparatif, commande au meilleur prix, réception partielle', async ({
    page,
    api,
  }) => {
    const rabe = api.purchases.addSupplier({ name: 'Ets Rabe Distribution', phone: '+261341111111' });
    api.purchases.addSupplier({ name: 'Matériaux Tana Sud', phone: '+261342222222' });
    api.purchases.addPrice('p-cim', rabe, 34900, '2026-08-20');

    // 1. Demande de prix : 200 sacs de ciment, deux fournisseurs
    await page.goto('/achats');
    await expect(page).toHaveURL(/\/achats\/demandes-de-prix$/);
    await page.getByRole('link', { name: 'Nouvelle demande de prix' }).first().click();
    await page.getByRole('button', { name: 'Ajouter un produit' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^Ajouter Ciment 50 kg/ })
      .click();
    await page.getByLabel('Quantité de Ciment 50 kg').fill('200');
    for (const name of ['Ets Rabe Distribution', 'Matériaux Tana Sud']) {
      await page.getByRole('button', { name: 'Ajouter un fournisseur' }).click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: `Ajouter ${name}` })
        .click();
    }
    await page.getByRole('button', { name: 'Enregistrer la demande' }).click();
    await expect(page.getByRole('heading', { name: 'Demande de prix DP-0001', level: 1 })).toBeVisible();
    expect(api.purchases.priceRequests[0]).toMatchObject({
      status: 'DRAFT',
      lines: [{ quantity: 200 }],
      supplierCount: 2,
    });

    // 2. Envoyée, puis réponses des deux fournisseurs
    await page.getByRole('button', { name: 'Marquer comme envoyée' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Marquer comme envoyée' }).click();
    await expect(page.getByText('Envoyée', { exact: true }).first()).toBeVisible();

    for (const [name, price, days] of [
      ['Ets Rabe Distribution', '33800', '7'],
      ['Matériaux Tana Sud', '34500', '3'],
    ] as const) {
      await page
        .getByRole('listitem')
        .filter({ hasText: name })
        .getByRole('button', { name: 'Saisir la réponse' })
        .click();
      const dialog = page.getByRole('dialog', { name: `Réponse de ${name}` });
      await dialog.getByLabel('Prix unitaire de Ciment 50 kg').fill(price);
      await dialog.getByLabel('Délai de livraison (jours)').fill(days);
      await dialog.getByRole('button', { name: 'Enregistrer la réponse' }).click();
      await expect(dialog).toBeHidden();
    }
    expect(api.purchases.priceRequests[0]?.answeredCount).toBe(2);

    // 3. Comparatif (maquette 07) : meilleur prix chez Ets Rabe, plus rapide chez Tana Sud
    await page.getByRole('link', { name: 'Comparer les offres' }).click();
    await expect(page.getByRole('heading', { name: /Ciment 50 kg · 200/, level: 1 })).toBeVisible();
    await expect(page.getByText('Meilleur prix').first()).toBeVisible();
    await expect(page.getByText('Le plus rapide')).toBeVisible();
    await page.getByRole('button', { name: 'Commander chez Ets Rabe Distribution' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Créer le bon de commande' }).click();

    // 4. Bon de commande en brouillon aux prix de l'offre, envoyé
    await expect(page.getByRole('heading', { name: 'Bon de commande BC-0001', level: 1 })).toBeVisible();
    expect(api.purchases.orders[0]).toMatchObject({
      status: 'DRAFT',
      supplier: { name: 'Ets Rabe Distribution' },
      lines: [{ quantity: 200, unitPrice: 33800 }],
      priceRequest: { number: 'DP-0001' },
    });
    await page.getByRole('button', { name: 'Marquer comme envoyé' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Marquer comme envoyé' }).click();

    // 5. Réception (maquette 11) : 150 sacs sur 200, l'écart est signalé
    await page.getByRole('link', { name: 'Réceptionner' }).click();
    await expect(page.getByRole('heading', { name: 'Réception de marchandise', level: 1 })).toBeVisible();
    const quantity = page.getByLabel('Quantité reçue de Ciment 50 kg');
    await expect(quantity).toHaveValue('200');
    await expect(page.getByText('Complet')).toBeVisible();
    await quantity.fill('150');
    await expect(page.getByText(/Manque\s*50/)).toBeVisible();
    await page.getByRole('button', { name: 'Valider la réception' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Valider la réception' }).click();

    // 6. Entrée en stock, prix d'achat mis à jour, commande partiellement reçue
    await expect(page.getByRole('heading', { name: 'Bon de commande BC-0001', level: 1 })).toBeVisible();
    await expect(page.getByText('Partiellement reçu', { exact: true }).first()).toBeVisible();
    expect(api.products.find((item) => item.id === 'p-cim')).toMatchObject({
      stockQuantity: 190,
      purchasePrice: 33800,
    });
    expect(api.purchases.receipts[0]).toMatchObject({
      status: 'VALIDATED',
      lines: [{ quantityReceived: 150 }],
    });
  });
});
