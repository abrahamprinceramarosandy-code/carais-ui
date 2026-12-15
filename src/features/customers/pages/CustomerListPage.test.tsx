// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import CustomerListPage from './CustomerListPage';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

// Testing Library normalise les espaces insécables : on compare avec des espaces simples

const customer = {
  id: 'c1',
  type: 'COMPANY',
  name: 'Épicerie Soa',
  phone: '+261341234567',
  email: null,
  city: 'Antananarivo',
  salesRep: { id: 'u2', fullName: 'Toky' },
  isActive: true,
  balance: 2400000,
  overdueAmount: 1200000,
};

function mockApi(items: unknown[]) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/customers')
      return Promise.resolve(apiOk({ items, total: items.length, page: 1, pageSize: 20 }));
    if (path === '/api/v1/customers/sales-reps')
      return Promise.resolve(apiOk([{ id: 'u2', fullName: 'Toky' }]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
}

describe('CustomerListPage', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('affiche les clients avec encours, retard et téléphone formatés', async () => {
    mockApi([customer]);
    renderApp(<CustomerListPage />, { path: '/clients', url: '/clients' });

    const table = await screen.findByRole('table', { name: 'Liste des clients' });
    const row = within(table).getByRole('row', { name: /Épicerie Soa/ });
    expect(within(row).getByText('+261 34 12 345 67')).toBeInTheDocument();
    expect(within(row).getByText('2 400 000 Ar')).toBeInTheDocument();
    expect(within(row).getByText('1 200 000 Ar en retard')).toBeInTheDocument();
    expect(within(row).getByText('Toky')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/customers', {
      params: { query: { page: 1, pageSize: 20, sort: 'name', order: 'asc', isActive: true } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('propose de créer le premier client quand la liste est vide', async () => {
    mockApi([]);
    renderApp(<CustomerListPage />, { path: '/clients', url: '/clients' });

    expect(await screen.findByText('Aucun client')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Créer votre premier client' })).toHaveAttribute(
      'href',
      '/clients/nouveau',
    );
  });

  it('masque la création pour un rôle en lecture seule (gestionnaire)', async () => {
    mockApi([customer]);
    renderApp(<CustomerListPage />, { path: '/clients', url: '/clients', role: 'MANAGER' });

    await screen.findByRole('table');
    expect(screen.queryByRole('link', { name: 'Nouveau client' })).not.toBeInTheDocument();
  });

  it('reflète un filtre dans l’URL et dans la requête', async () => {
    mockApi([customer]);
    const { user, router } = renderApp(<CustomerListPage />, { path: '/clients', url: '/clients' });

    await user.click(await screen.findByRole('button', { name: 'En retard de paiement' }));

    expect(router.state.location.search).toBe('?retard=1');
    expect(get).toHaveBeenLastCalledWith('/api/v1/customers', {
      params: { query: expect.objectContaining({ overdue: true, page: 1 }) as object },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(screen.getByRole('button', { name: 'En retard de paiement' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
