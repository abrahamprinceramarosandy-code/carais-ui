// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import InvoicingSettingsPage from './InvoicingSettingsPage';

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: patch, DELETE: vi.fn() } }));

const company = {
  id: 'c1',
  name: 'Entreprise Test',
  vatSubject: false,
  vatRate: 20,
  invoiceFooter: 'Merci de votre confiance',
  termsAndConditions: null,
  bankDetails: null,
  mobileMoneyDetails: 'MVola : 034 00 000 00',
  country: 'MG',
  currency: 'MGA',
  currencyDecimals: 0,
  timezone: 'Indian/Antananarivo',
  acceptedPaymentMethods: ['CASH', 'MVOLA'],
};
const sequences = [
  { type: 'INVOICE', prefix: 'F-', yearly: false, nextNumber: 232, padding: 4, preview: 'F-0232' },
  { type: 'QUOTE', prefix: 'D-', yearly: true, nextNumber: 1, padding: 4, preview: 'D-2026-0001' },
];

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/company') return Promise.resolve(apiOk(company));
    if (path === '/api/v1/company/document-sequences') return Promise.resolve(apiOk(sequences));
    if (path === '/api/v1/auth/me') return Promise.resolve(apiOk({}));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<InvoicingSettingsPage />, {
    path: '/parametres/factures',
    url: '/parametres/factures',
  });
  await screen.findByText('F-0232');
  return view;
}

describe('InvoicingSettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
  });

  it('demande le taux de TVA seulement pour une entreprise assujettie', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...company, vatSubject: true }));
    const { user } = await setup();

    expect(screen.queryByLabelText('Taux de TVA par défaut')).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Assujetti à la TVA/ }));
    const rate = screen.getByLabelText('Taux de TVA par défaut');
    await user.clear(rate);
    await user.type(rate, '20,555');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText(/avec 2 décimales au plus/)).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();

    // Taux décimal accepté
    await user.clear(rate);
    await user.type(rate, '20,5');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(patch).toHaveBeenCalledWith('/api/v1/company', {
      body: expect.objectContaining({ vatSubject: true, vatRate: 20.5, termsAndConditions: null }) as object,
    });
  });

  it('range la numérotation dans l’ordre de la chaîne de vente et refuse un préfixe vide', async () => {
    const { user } = await setup();

    const rows = within(screen.getByRole('list', { name: 'Numérotation des documents' })).getAllByRole(
      'listitem',
    );
    expect(rows[0]).toHaveTextContent('Devis');
    expect(rows[1]).toHaveTextContent('Facture');

    await user.click(screen.getByRole('button', { name: 'Modifier la numérotation : Facture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Numérotation : Facture' });
    const prefix = within(dialog).getByLabelText('Préfixe');
    await user.clear(prefix);
    await user.type(prefix, 'FAC-2026-');
    expect(within(dialog).getByText('FAC-2026-0232')).toBeInTheDocument();

    await user.clear(prefix);
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(
      await within(dialog).findByText('Saisissez un préfixe : il distingue les types de documents.'),
    ).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('fait avancer le prochain numéro (reprise d’une numérotation) mais refuse de revenir en arrière', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...sequences[0], nextNumber: 500, preview: 'F-0500' }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Modifier la numérotation : Facture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Numérotation : Facture' });
    const next = within(dialog).getByLabelText('Reprendre au numéro');

    await user.clear(next);
    await user.type(next, '100');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(await within(dialog).findByText(/ne peut pas revenir en arrière/)).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();

    await user.clear(next);
    await user.type(next, '500');
    expect(within(dialog).getByText('F-0500')).toBeInTheDocument();
    expect(within(dialog).getByText(/F-0232 à F-0499 ne seront jamais attribués/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/company/document-sequences/{type}', {
      params: { path: { type: 'INVOICE' } },
      body: { prefix: 'F-', padding: 4, yearly: false, nextNumber: 500 },
    });
  });

  it('n’envoie pas le prochain numéro s’il n’a pas changé', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...sequences[0], prefix: 'FA-', preview: 'FA-0232' }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Modifier la numérotation : Facture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Numérotation : Facture' });
    await user.clear(within(dialog).getByLabelText('Préfixe'));
    await user.type(within(dialog).getByLabelText('Préfixe'), 'FA-');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/company/document-sequences/{type}', {
      params: { path: { type: 'INVOICE' } },
      body: { prefix: 'FA-', padding: 4, yearly: false },
    });
  });

  it('numérotation annuelle : l’année suit le préfixe dans l’aperçu', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...sequences[0], yearly: true, preview: 'F-2026-0232' }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Modifier la numérotation : Facture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Numérotation : Facture' });
    const yearly = within(dialog).getByRole('switch', { name: 'Numérotation annuelle' });
    expect(yearly).not.toBeChecked();
    await user.click(yearly);
    const year = new Date().getFullYear();
    expect(within(dialog).getByText(`F-${String(year)}-0232`)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/company/document-sequences/{type}', {
      params: { path: { type: 'INVOICE' } },
      body: { prefix: 'F-', padding: 4, yearly: true },
    });
  });

  it('moyens de paiement acceptés : cases à cocher, au moins un', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...company, acceptedPaymentMethods: ['CASH', 'MVOLA', 'CHEQUE'] }));
    const { user } = await setup();

    const group = screen.getByRole('group', { name: 'Moyens de paiement acceptés' });
    expect(within(group).getByRole('checkbox', { name: 'Espèces' })).toBeChecked();
    expect(within(group).getByRole('checkbox', { name: 'Chèque' })).not.toBeChecked();

    await user.click(within(group).getByRole('checkbox', { name: 'Espèces' }));
    await user.click(within(group).getByRole('checkbox', { name: 'MVola' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Cochez au moins un moyen de paiement.')).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();

    await user.click(within(group).getByRole('checkbox', { name: 'Chèque' }));
    await user.click(within(group).getByRole('checkbox', { name: 'Espèces' }));
    await user.click(within(group).getByRole('checkbox', { name: 'MVola' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(patch).toHaveBeenCalledWith('/api/v1/company', {
      body: expect.objectContaining({ acceptedPaymentMethods: ['CASH', 'MVOLA', 'CHEQUE'] }) as object,
    });
  });
});
