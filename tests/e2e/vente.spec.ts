import { expect, test } from './support/test';

test.describe('Client → devis → commande → BL → facture → paiement (cahier §9)', () => {
  test('crée le client, établit le devis, le transforme, livre, facture et encaisse', async ({
    page,
    api,
  }) => {
    // 1. Nouveau client
    await page.goto('/clients/nouveau');
    await page.getByLabel('Nom ou raison sociale').fill('Quincaillerie Rabe');
    await page.getByLabel('Téléphone').fill('033 12 345 67');
    await page.getByLabel('Ville').fill('Toamasina');
    await page.getByRole('button', { name: 'Créer le client' }).click();
    await expect(page.getByRole('heading', { name: 'Quincaillerie Rabe', level: 1 })).toBeVisible();

    // 2. Devis depuis la fiche : client prérempli
    await page.getByRole('link', { name: 'Nouveau devis' }).first().click();
    await expect(page).toHaveURL(/\/ventes\/devis\/nouveau\?client=/);
    await expect(page.getByText('Quincaillerie Rabe')).toBeVisible();

    await page.getByRole('button', { name: 'Ajouter un article' }).click();
    const picker = page.getByRole('dialog', { name: 'Ajouter un article' });
    await picker.getByRole('button', { name: /^Ajouter Ciment 50 kg/ }).click();
    await page.getByLabel('Quantité').fill('10');
    await page.getByRole('button', { name: 'Enregistrer le devis' }).click();

    // 3. Fiche du devis : envoyé, accepté, transformé
    await expect(page.getByRole('heading', { name: /Devis D-0001/, level: 1 })).toBeVisible();
    expect(api.quotes[0]?.lines[0]).toMatchObject({ productId: 'p-cim', quantity: 10, lineTotal: 360000 });

    await page.getByRole('button', { name: 'Marquer comme envoyé' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Marquer comme envoyé' }).click();
    await expect(page.getByText('Envoyé', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Le client accepte' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Le client accepte' }).click();
    await expect(page.getByText('Accepté', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Transformer en commande' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Créer la commande' }).click();

    // 4. Commande créée depuis le devis
    await expect(page.getByRole('heading', { name: /Commande C-0001/, level: 1 })).toBeVisible();
    await expect(page.getByText('Ciment 50 kg').filter({ visible: true }).first()).toBeVisible();
    expect(api.orders[0]).toMatchObject({ status: 'CONFIRMED', total: 360000, quote: { number: 'D-0001' } });

    // 5. Livraison partielle : 6 sacs sur 10
    await page.getByRole('link', { name: 'Préparer la livraison' }).click();
    const quantity = page.getByLabel('Quantité livrée pour Ciment 50 kg');
    await expect(quantity).toHaveValue('10');
    await quantity.fill('6');
    await page.getByRole('button', { name: 'Préparer le bon de livraison' }).click();
    await expect(page.getByRole('heading', { name: 'Bon de livraison BL-0001', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Valider la livraison' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Valider la livraison' }).click();
    await expect(page.getByText('Livré', { exact: true }).first()).toBeVisible();
    expect(api.products.find((item) => item.id === 'p-cim')?.stockQuantity).toBe(34);

    // 6. Retour à la commande (partiellement livrée), facturation
    await page.getByRole('link', { name: 'Commande C-0001' }).first().click();
    await expect(page.getByText('Partiellement livrée').first()).toBeVisible();
    await page.getByRole('button', { name: 'Autres actions' }).click();
    await page.getByRole('menuitem', { name: 'Facturer' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Créer la facture' }).click();
    await expect(page.getByRole('heading', { name: 'Facture en brouillon', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Valider la facture' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Valider la facture' }).click();
    await expect(page.getByRole('heading', { name: 'Facture F-0001', level: 1 })).toBeVisible();

    // 7. Encaissement en MVola, total
    // exact : la barre latérale a aussi « À encaisser »
    await page.getByRole('link', { name: 'Encaisser', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Encaisser un paiement' })).toBeVisible();
    await page.getByText('MVola', { exact: true }).click();
    await page.getByLabel('Référence de la transaction MVola').fill('MV-2026-0001');
    await page.getByRole('button', { name: 'Valider l’encaissement' }).click();
    await expect(page.getByRole('heading', { name: 'Facture F-0001', level: 1 })).toBeVisible();
    await expect(page.getByText('Payée', { exact: true }).first()).toBeVisible();
    expect(api.invoices[0]).toMatchObject({ status: 'PAID', amountPaid: 360000, balanceDue: 0 });
    expect(api.invoices[0]?.payments[0]).toMatchObject({ method: 'MVOLA', reference: 'MV-2026-0001' });
  });
});
