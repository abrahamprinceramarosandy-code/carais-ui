// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import MovementListPage from './MovementListPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const movement = {
  id: 'm1',
  createdAt: '2026-10-18T05:20:00Z',
  type: 'ADJUSTMENT',
  quantity: -2,
  balanceAfter: 6,
  reason: 'Casse',
  product: { id: 'p1', reference: 'CIM-50', name: 'Ciment 50 kg', unit: 'Sac' },
  document: null,
  createdBy: 'Admin Demo',
};

const product = {
  id: 'p2',
  reference: 'EAU-15',
  name: 'Eau minérale 1,5 L',
  unit: { id: 'u2', name: 'Pièce' },
  stockQuantity: 120,
  stockStatus: 'IN_STOCK',
  alertThreshold: 24,
  isActive: true,
};

describe('MovementListPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockImplementation((path: string) => {
      if (path === '/api/v1/stock/movements')
        return Promise.resolve(apiOk({ items: [movement], total: 1, page: 1, pageSize: 20 }));
      if (path === '/api/v1/products')
        return Promise.resolve(apiOk({ items: [product], total: 1, page: 1, pageSize: 8 }));
      if (path === '/api/v1/products/{id}') return Promise.resolve(apiOk(product));
      return Promise.reject(new Error(`GET inattendu : ${path}`));
    });
  });

  it('affiche le mouvement : quantité signée, stock après, type et motif', async () => {
    renderApp(<MovementListPage />, { path: '/stock/mouvements', url: '/stock/mouvements' });
    const table = await screen.findByRole('table', { name: 'Mouvements de stock' });
    const row = within(table).getByRole('row', { name: /Ciment 50 kg/ });
    expect(within(row).getByText('−2 Sac')).toBeInTheDocument();
    expect(within(row).getByText('6 Sac')).toBeInTheDocument();
    expect(within(row).getByText('Ajustement')).toBeInTheDocument();
    expect(within(row).getByText('Casse')).toBeInTheDocument();
  });

  it('filtre par type : le paramètre passe dans l’URL et dans la requête', async () => {
    const { user, router } = renderApp(<MovementListPage />, {
      path: '/stock/mouvements',
      url: '/stock/mouvements',
    });
    await screen.findByRole('table');
    await user.selectOptions(screen.getByLabelText('Type'), 'Entrée');
    expect(router.state.location.search).toBe('?type=entree');
    expect(get).toHaveBeenLastCalledWith('/api/v1/stock/movements', {
      params: { query: { page: 1, pageSize: 20, type: 'IN' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('filtre par produit : recherche (actifs et désactivés), URL, requête, puis retrait du filtre', async () => {
    const { user, router } = renderApp(<MovementListPage />, {
      path: '/stock/mouvements',
      url: '/stock/mouvements',
    });
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Produit Tous les produits' }));
    const dialog = await screen.findByRole('dialog', { name: 'Filtrer par produit' });
    await user.click(await within(dialog).findByRole('button', { name: /Eau minérale 1,5 L/ }));

    expect(router.state.location.search).toBe('?produit=p2');
    expect(get).toHaveBeenCalledWith('/api/v1/products', {
      params: { query: { page: 1, pageSize: 8, sort: 'name', order: 'asc' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(get).toHaveBeenLastCalledWith('/api/v1/stock/movements', {
      params: { query: { page: 1, pageSize: 20, productId: 'p2' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(screen.getByRole('button', { name: 'Produit Eau minérale 1,5 L' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retirer le filtre produit' }));
    expect(router.state.location.search).toBe('');
  });

  it('lien partagé avec un produit : le nom vient de la fiche produit', async () => {
    renderApp(<MovementListPage />, { path: '/stock/mouvements', url: '/stock/mouvements?produit=p2' });
    expect(await screen.findByRole('button', { name: 'Produit Eau minérale 1,5 L' })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/stock/movements', {
      params: { query: { page: 1, pageSize: 20, productId: 'p2' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('saisie manuelle : choix du produit puis ajustement (ajout)', async () => {
    post.mockResolvedValueOnce(apiOk({ ...movement, quantity: 12, balanceAfter: 132 }, 201));
    const { user } = renderApp(<MovementListPage />, { path: '/stock/mouvements', url: '/stock/mouvements' });

    await user.click(await screen.findByRole('button', { name: 'Nouvel ajustement' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ajuster le stock' });
    await user.click(await within(dialog).findByRole('button', { name: /Eau minérale 1,5 L/ }));
    await user.click(within(dialog).getByText('Ajouter'));
    await user.type(within(dialog).getByLabelText('Quantité'), '12');
    await user.type(within(dialog).getByLabelText('Motif'), 'Retour client');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer l’ajustement' }));

    expect(post).toHaveBeenCalledWith('/api/v1/stock/adjustments', {
      body: { productId: 'p2', quantity: 12, reason: 'Retour client' },
    });
  });

  it('masque la saisie manuelle pour un rôle sans écriture (commercial)', async () => {
    renderApp(<MovementListPage />, { path: '/stock/mouvements', url: '/stock/mouvements', role: 'SALES' });
    await screen.findByRole('table');
    expect(screen.queryByRole('button', { name: 'Nouvel ajustement' })).not.toBeInTheDocument();
  });
});
