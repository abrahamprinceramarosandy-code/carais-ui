// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import { GlobalSearch } from './GlobalSearch';

const { get } = vi.hoisted(() => ({ get: vi.fn<(path: string, options?: unknown) => Promise<unknown>>() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get } }));

const page = (items: object[], total = items.length) => apiOk({ items, total, page: 1, pageSize: 5 });

function setup(role: Role = 'ADMIN') {
  get.mockImplementation((path: string) => {
    switch (path) {
      case '/api/v1/customers':
        return Promise.resolve(
          page([{ id: 'c1', name: 'Épicerie Soa', phone: '+261341234567', city: 'Antananarivo' }], 12),
        );
      case '/api/v1/invoices':
        return Promise.resolve(page([{ id: 'i1', number: null, customer: { name: 'Épicerie Soa' } }]));
      default:
        return Promise.resolve(page([]));
    }
  });
  return renderApp(<GlobalSearch variant="field" />, {
    path: '/',
    url: '/',
    role,
    extraRoutes: [
      { path: '/clients/:id', element: <p>Fiche client</p> },
      { path: '/clients', element: <p>Liste des clients</p> },
    ],
  });
}

describe('GlobalSearch', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('cherche dans chaque rubrique du rôle, groupe les résultats et ouvre le premier avec Entrée', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /Rechercher un client/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Rechercher' });
    const input = within(dialog).getByLabelText('Client, produit, fournisseur ou numéro de document');
    expect(input).toHaveFocus();
    await user.type(input, 'so');

    expect(await within(dialog).findByRole('link', { name: /^Épicerie Soa\s?\+261/ })).toHaveAttribute(
      'href',
      '/clients/c1',
    );
    expect(within(dialog).getByRole('heading', { name: 'Clients' })).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Voir les 12 résultats' })).toHaveAttribute(
      'href',
      '/clients?q=so',
    );
    expect(within(dialog).getByText('Brouillon')).toBeInTheDocument();
    // Rubriques sans résultat : masquées
    expect(within(dialog).queryByRole('heading', { name: 'Produits' })).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/purchase-orders', expect.anything());

    await user.keyboard('{Enter}');
    expect(await screen.findByText('Fiche client')).toBeInTheDocument();
  });

  it('magasinier : ni clients, ni factures, ni devis', async () => {
    const { user } = setup('WAREHOUSE');

    await user.click(screen.getByRole('button', { name: /Rechercher un client/ }));
    await user.type(await screen.findByLabelText('Client, produit, fournisseur ou numéro de document'), 'so');
    await screen.findByText('Aucun résultat pour « so ».', {
      normalizer: (text) => text.replace(/\s+/g, ' '),
    });

    const paths = get.mock.calls.map(([path]) => path);
    expect(paths).toEqual(
      expect.arrayContaining(['/api/v1/products', '/api/v1/sales-orders', '/api/v1/delivery-notes']),
    );
    expect(paths).not.toContain('/api/v1/customers');
    expect(paths).not.toContain('/api/v1/invoices');
    expect(paths).not.toContain('/api/v1/quotes');
  });

  it('moins de 2 caractères : aucune requête', async () => {
    const { user } = setup();

    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByLabelText('Client, produit, fournisseur ou numéro de document'), 's');

    expect(await screen.findByText(/Tapez au moins 2 caractères/)).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });
});
