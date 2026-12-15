// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import PriceRequestComparisonPage from './PriceRequestComparisonPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const product = { id: 'p1', reference: 'CIM50', name: 'Ciment 50 kg', unit: 'sac' };
const request = {
  id: 'pr1',
  number: 'DP-0031',
  status: 'SENT',
  answeredCount: 3,
  supplierCount: 3,
  lineCount: 1,
  createdAt: '2026-09-29T08:00:00.000Z',
  lines: [{ id: 'l1', product, quantity: 200 }],
  suppliers: [],
  purchaseOrders: [],
  activity: [],
  updatedAt: '2026-09-29T08:00:00.000Z',
};
const supplier = (supplierId: string, name: string, total: number, deliveryDays: number) => ({
  supplierId,
  name,
  status: 'ANSWERED',
  deliveryDays,
  conditions: null,
  quotedLines: 1,
  complete: true,
  total,
});
const comparison = {
  lines: [
    {
      lineId: 'l1',
      product,
      quantity: 200,
      offers: [
        { supplierId: 's1', unitPrice: 33800, lineTotal: 6760000, isBest: true },
        { supplierId: 's2', unitPrice: 34500, lineTotal: 6900000, isBest: false },
        { supplierId: 's3', unitPrice: 35200, lineTotal: 7040000, isBest: false },
      ],
      bestSupplierId: 's1',
    },
  ],
  suppliers: [
    supplier('s2', 'Matériaux Tana Sud', 6900000, 3),
    supplier('s1', 'Ets Rabe Distribution', 6760000, 7),
    supplier('s3', 'Dépôt Ankorondrano', 7040000, 2),
  ],
  cheapest: { supplierId: 's1', name: 'Ets Rabe Distribution', total: 6760000, deliveryDays: 7 },
  fastest: { supplierId: 's3', name: 'Dépôt Ankorondrano', total: 7040000, deliveryDays: 2 },
  bestPerLine: {
    total: 6760000,
    missingLineIds: [],
    allocations: [{ supplierId: 's1', name: 'Ets Rabe Distribution', lineIds: ['l1'], total: 6760000 }],
  },
};
const history = {
  items: [
    {
      id: 'h2',
      product,
      supplier: { id: 's2', name: 'Matériaux Tana Sud' },
      unitPrice: 34900,
      priceDate: '2026-08-20T00:00:00Z',
    },
    {
      id: 'h1',
      product,
      supplier: { id: 's1', name: 'Ets Rabe Distribution' },
      unitPrice: 34200,
      priceDate: '2026-04-02T00:00:00Z',
    },
  ],
  total: 2,
  page: 1,
  pageSize: 50,
};

function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/price-requests/{id}') return Promise.resolve(apiOk(request));
    if (path === '/api/v1/price-requests/{id}/comparison') return Promise.resolve(apiOk(comparison));
    if (path === '/api/v1/purchase-prices') return Promise.resolve(apiOk(history));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<PriceRequestComparisonPage />, {
    path: '/achats/demandes-de-prix/:id/comparer',
    url: '/achats/demandes-de-prix/pr1/comparer',
  });
}

describe('PriceRequestComparisonPage (maquette 07)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('offres de la moins chère à la plus chère, meilleur prix et plus rapide selon l’API, dernier prix payé', async () => {
    setup();
    expect(await screen.findByRole('heading', { level: 1, name: /Ciment 50 kg · 200/ })).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: /^Commander chez/ });
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Commander chez Ets Rabe Distribution',
      'Commander chez Matériaux Tana Sud',
      'Commander chez Dépôt Ankorondrano',
    ]);
    expect(screen.getByText('Meilleur prix')).toBeInTheDocument();
    expect(screen.getByText('Le plus rapide')).toBeInTheDocument();
    expect(await screen.findByText(/Dernier prix payé\s:\s34\s900\sAr/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Derniers prix d’achat de Ciment 50 kg' })).toBeInTheDocument();
  });

  it('« Commander ici » : bon de commande chez ce fournisseur après confirmation', async () => {
    post.mockResolvedValueOnce(
      apiOk({ purchaseOrders: [{ id: 'po9', number: 'BC-0009' }], skippedLineIds: [] }, 201),
    );
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Commander chez Matériaux Tana Sud' }));
    const dialog = await screen.findByRole('dialog');
    expect(post).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Créer le bon de commande' }));
    expect(post).toHaveBeenCalledWith('/api/v1/price-requests/{id}/purchase-orders', {
      params: { path: { id: 'pr1' } },
      body: { mode: 'supplier', supplierId: 's2' },
    });
  });
});
