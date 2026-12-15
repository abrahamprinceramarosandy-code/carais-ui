import { expect, test } from './support/test';

test.describe('Relance d’une facture en retard (cahier §9)', () => {
  test('repère le client en retard, relance par WhatsApp, note la promesse de paiement', async ({
    page,
    context,
    api,
  }) => {
    const { invoice } = api.seedOverdue();
    // Le lien wa.me s'ouvre dans un nouvel onglet : on le capte sans quitter la fausse API
    await context.route(/^https:\/\/wa\.me\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>WhatsApp</title>' }),
    );

    // 1. Liste « À encaisser » : la facture en retard de 45 jours (cahier §6.7 : liste par facture)
    await page.goto('/a-encaisser');
    const invoices = page.getByRole('group', { name: 'Factures impayées' });
    await expect(invoices.getByRole('button', { name: 'En retard (1)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page
      .getByRole('link', { name: /F-0198/ })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/a-encaisser\?client=c-soa&facture=/);

    // 2. Panneau du client : facture échue, modèle proposé selon le retard (≥ 30 jours)
    await expect(
      page
        .getByText(/F-0198 · reste/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(page.getByLabel('Modèle de message')).toHaveValue('tpl-2');
    const message = page.getByLabel('Message (modifiable)');
    await expect(message).toHaveValue(/la facture F-0198 .* est toujours impayée/);
    await message.fill('Bonjour Épicerie Soa, la facture F-0198 reste à régler. Merci !');

    const popup = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Envoyer par WhatsApp' }).click();
    await expect.poll(async () => (await popup).url()).toMatch(/^https:\/\/wa\.me\/261341234567\?text=/);
    expect(api.collectionActions[0]).toMatchObject({
      type: 'REMINDER',
      channel: 'WHATSAPP',
      invoice: { number: 'F-0198' },
      template: { name: 'Deuxième rappel' },
      message: 'Bonjour Épicerie Soa, la facture F-0198 reste à régler. Merci !',
    });
    await expect(
      page
        .getByText(/Relance WhatsApp/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();

    // 3. Le client promet de payer une partie dans 3 jours
    const promised = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    await page.getByLabel('Date promise').fill(promised);
    await page.getByLabel('Montant promis').fill('100000');
    await page.getByRole('button', { name: 'Noter la promesse' }).click();
    await expect.poll(() => api.promises.length).toBe(1);
    expect(api.promises[0]).toMatchObject({ amount: 100000, status: 'PENDING' });
    expect(invoice.balanceDue).toBeGreaterThan(100000);
  });
});
