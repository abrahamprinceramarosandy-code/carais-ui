// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import QuoteEditPage from './QuoteEditPage';

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: patch, DELETE: vi.fn() } }));

const draft = {
  id: 'q1',
  number: 'D-0012',
  status: 'DRAFT',
  isExpired: false,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  salesRep: null,
  issueDate: '2026-10-19T00:00:00.000Z',
  validUntil: '2026-11-18T00:00:00.000Z',
  total: 9000,
  customerReference: null,
  discountType: null,
  discountValue: null,
  subtotal: 9000,
  discountAmount: 0,
  vatAmount: 0,
  notes: null,
  terms: null,
  cancelReason: null,
  salesOrder: null,
  lines: [
    {
      id: 'l1',
      position: 1,
      productId: 'p1',
      description: 'Eau minérale',
      quantity: 5,
      unitLabel: 'Pièce',
      unitPrice: 1800,
      discountType: null,
      discountValue: null,
      vatRate: 0,
      lineSubtotal: 9000,
      lineVat: 0,
      lineTotal: 9000,
    },
  ],
  activity: [],
  createdAt: '2026-10-19T06:00:00Z',
  updatedAt: '2026-10-19T06:00:00Z',
};

function setup(quote: object, allowDecimals = true) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/quotes/{id}') return Promise.resolve(apiOk(quote));
    if (path === '/api/v1/customers/{id}')
      return Promise.resolve(
        apiOk({
          id: 'c1',
          name: 'Épicerie Soa',
          phone: '+261341234567',
          city: null,
          balance: 0,
          salesRep: null,
        }),
      );
    if (path === '/api/v1/products/{id}')
      return Promise.resolve(
        apiOk({
          id: 'p1',
          reference: 'EAU15',
          name: 'Eau minérale',
          unit: { id: 'u', name: 'Pièce', allowDecimals },
          salePrice: 1800,
          vatRate: null,
          stockQuantity: 130,
        }),
      );
    if (path === '/api/v1/customers/sales-reps') return Promise.resolve(apiOk([]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<QuoteEditPage />, {
    path: '/ventes/devis/:id/modifier',
    url: '/ventes/devis/q1/modifier',
    extraRoutes: [{ path: '/ventes/devis/:id', element: <p>Fiche du devis</p> }],
  });
}

describe('QuoteEditPage', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
  });

  it('reprend les lignes du brouillon et enregistre les modifications', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...draft, number: 'D-0012' }));
    const { user } = setup(draft);

    const quantity = await screen.findByLabelText('Quantité');
    expect(quantity).toHaveValue('5');
    // Vide = aucun commercial en modification (salesRepId: null efface le commercial)
    expect(screen.getByRole('option', { name: 'Aucun commercial' })).toBeInTheDocument();
    expect(screen.getByText('En stock : 130 Pièce')).toBeInTheDocument();
    await user.clear(quantity);
    await user.type(quantity, '7,5');
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/quotes/{id}', {
      params: { path: { id: 'q1' } },
      body: expect.objectContaining({
        salesRepId: null,
        lines: [expect.objectContaining({ quantity: 7.5 }) as object],
      }) as object,
    });
    expect(await screen.findByText('Fiche du devis')).toBeInTheDocument();
  });

  it('unité entière : refuse 7,5 avant l’envoi, avec le message de l’API', async () => {
    const { user } = setup(draft, false);

    const quantity = await screen.findByLabelText('Quantité');
    expect(quantity).toHaveAttribute('inputmode', 'numeric');
    await user.clear(quantity);
    await user.type(quantity, '7,5');
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(
      await screen.findByText('Quantité entière attendue : l’unité « Pièce » ne se fractionne pas.'),
    ).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('un devis envoyé n’est plus modifiable', async () => {
    setup({ ...draft, status: 'SENT' });

    expect(await screen.findByText('Ce devis n’est plus modifiable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour au devis' })).toHaveAttribute('href', '/ventes/devis/q1');
  });
});
