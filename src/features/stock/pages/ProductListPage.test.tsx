// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import ProductListPage from './ProductListPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

/** Produit tel que renvoyé par l'API pour un rôle donné (prix null si masqués). */
function product(role: Role, photoUrl: string | null = null) {
  return {
    id: 'p1',
    reference: 'CIM-50',
    barcode: null,
    name: 'Ciment 50 kg',
    description: null,
    category: { id: 'c1', name: 'Maçonnerie' },
    unit: { id: 'u1', name: 'Sac' },
    purchasePrice: role === 'SALES' ? null : 30000,
    salePrice: role === 'WAREHOUSE' ? null : 36000,
    vatRate: null,
    alertThreshold: 40,
    stockQuantity: 8,
    stockStatus: 'LOW',
    stockValue: role === 'SALES' ? null : 240000,
    photoUrl,
    isActive: true,
    createdAt: '2026-10-18T05:00:00Z',
    updatedAt: '2026-10-18T05:00:00Z',
  };
}

function mockApi(role: Role, photoUrl: string | null = null) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/products')
      return Promise.resolve(apiOk({ items: [product(role, photoUrl)], total: 1, page: 1, pageSize: 20 }));
    if (path === '/api/v1/products/summary')
      return Promise.resolve(
        apiOk({ productCount: 1, lowCount: 1, outCount: 0, stockValue: role === 'SALES' ? null : 240000 }),
      );
    if (path === '/api/v1/product-categories')
      return Promise.resolve(apiOk([{ id: 'c1', name: 'Maçonnerie', productCount: 1 }]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
}

async function renderFor(role: Role, photoUrl: string | null = null) {
  mockApi(role, photoUrl);
  const view = renderApp(<ProductListPage />, { path: '/stock', url: '/stock', role });
  const table = await screen.findByRole('table', { name: 'Liste des produits' });
  return { ...view, table };
}

describe('ProductListPage — colonnes selon le rôle (cahier §2.1)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('administrateur : prix de vente, prix d’achat, valeur du stock et « Ajuster »', async () => {
    const { table } = await renderFor('ADMIN');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(headers).toEqual([
      'Produit',
      'Référence',
      'En stock',
      'Prix de vente',
      'Prix d’achat',
      'État',
      'Action',
    ]);
    expect(screen.getByText('1 produit actif · valeur du stock 240 000 Ar')).toBeInTheDocument();
    expect(within(table).getByRole('button', { name: 'Ajuster le stock de Ciment 50 kg' })).toBeEnabled();
    expect(within(table).getByText('Stock bas')).toBeInTheDocument();
  });

  it('photo du produit en vignette (relative à l’API, chargée à l’approche de l’écran)', async () => {
    const { table } = await renderFor('ADMIN', '/api/v1/products/p1/photo?v=3');
    const [photo] = within(table).getAllByRole('presentation');
    expect(photo).toHaveAttribute('src', expect.stringMatching(/\/api\/v1\/products\/p1\/photo\?v=3$/) as string);
    expect(photo).toHaveAttribute('loading', 'lazy');
    // Le nom est écrit à côté : la vignette n'est pas annoncée une seconde fois
    expect(photo).toHaveAttribute('alt', '');
  });

  it('commercial : pas de prix d’achat, pas de valeur du stock, pas d’ajustement ni de création', async () => {
    const { table } = await renderFor('SALES');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(headers).toEqual(['Produit', 'Référence', 'En stock', 'Prix de vente', 'État']);
    expect(screen.getByText('1 produit actif')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ajuster/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nouveau produit' })).not.toBeInTheDocument();
  });

  it('magasinier : pas de prix de vente, mais ajustement et prix d’achat', async () => {
    const { table } = await renderFor('WAREHOUSE');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(headers).toEqual(['Produit', 'Référence', 'En stock', 'Prix d’achat', 'État', 'Action']);
    expect(within(table).queryByText('36 000 Ar')).not.toBeInTheDocument();
  });

  it('gestionnaire : lecture seule avec tous les prix', async () => {
    const { table } = await renderFor('MANAGER');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(headers).toEqual(['Produit', 'Référence', 'En stock', 'Prix de vente', 'Prix d’achat', 'État']);
  });
});

describe('ProductListPage — ajustement', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('envoie une quantité négative pour un retrait, avec le motif choisi', async () => {
    post.mockResolvedValueOnce(
      apiOk(
        {
          id: 'm1',
          createdAt: '2026-10-18T06:00:00Z',
          type: 'ADJUSTMENT',
          quantity: -2,
          balanceAfter: 6,
          reason: 'Casse',
          product: { id: 'p1', reference: 'CIM-50', name: 'Ciment 50 kg', unit: 'Sac' },
          document: null,
          createdBy: 'Admin Demo',
        },
        201,
      ),
    );
    const { table, user } = await renderFor('ADMIN');

    await user.click(within(table).getByRole('button', { name: 'Ajuster le stock de Ciment 50 kg' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ajuster le stock' });
    await user.type(within(dialog).getByLabelText('Quantité'), '2');
    expect(within(dialog).getByText('Stock après ajustement : 6 Sac')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Casse' }));
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer l’ajustement' }));

    expect(post).toHaveBeenCalledWith('/api/v1/stock/adjustments', {
      body: { productId: 'p1', quantity: -2, reason: 'Casse' },
    });
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
