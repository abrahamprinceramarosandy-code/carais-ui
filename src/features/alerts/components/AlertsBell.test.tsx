// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import { AlertsBell } from './AlertsBell';

const { get } = vi.hoisted(() => ({ get: vi.fn<(path: string, options?: unknown) => Promise<unknown>>() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get } }));

const collectionSummary = {
  totalDue: 7250000,
  overdueAmount: 2900000,
  overdueInvoiceCount: 3,
  overdueCustomerCount: 2,
  aging: [],
  agendaCount: 0,
  pendingPromises: { count: 0, amount: 0 },
  promisesDueToday: { count: 0, amount: 0 },
  brokenPromises: { count: 1, amount: 500000 },
};
const productSummary = { productCount: 40, lowCount: 4, outCount: 2, dormantCount: 0, stockValue: null };

function setup(role: Role, { collectionFails = false } = {}) {
  get.mockImplementation((path: string) => {
    switch (path) {
      case '/api/v1/collection/summary':
        return Promise.resolve(
          collectionFails ? apiError(500, { message: 'Erreur' }) : apiOk(collectionSummary),
        );
      case '/api/v1/products/summary':
        return Promise.resolve(apiOk(productSummary));
      case '/api/v1/customers':
        return Promise.resolve(apiOk({ items: [], total: 0, page: 1, pageSize: 1 }));
      default:
        return Promise.reject(new Error(`GET inattendu : ${path}`));
    }
  });
  return renderApp(<AlertsBell />, { path: '/', url: '/', role });
}

describe('AlertsBell', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('administrateur : compteur, alertes non vides, liens vers les listes filtrées', async () => {
    const { user } = setup('ADMIN');

    const bell = await screen.findByRole('button', { name: /Alertes\s:\s3/ });
    await user.click(bell);

    expect(await screen.findByRole('menuitem', { name: '3 factures en retard' })).toHaveAttribute(
      'href',
      '/a-encaisser',
    );
    expect(
      screen.getByRole('menuitem', { name: '1 promesse non tenue ces 30 derniers jours' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '6 produits sous le seuil ou en rupture' })).toHaveAttribute(
      'href',
      '/stock?etat=a-commander',
    );
    expect(get).toHaveBeenCalledWith('/api/v1/customers', {
      params: { query: { creditStatus: 'OVER', isActive: true, page: 1, pageSize: 1 } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('magasinier : seulement le stock, sans recouvrement ni clients', async () => {
    const { user } = setup('WAREHOUSE');

    await user.click(await screen.findByRole('button', { name: /Alertes\s:\s1/ }));

    expect(
      await screen.findByRole('menuitem', { name: '6 produits sous le seuil ou en rupture' }),
    ).toBeInTheDocument();
    const paths = get.mock.calls.map(([path]) => path);
    expect(paths).toEqual(['/api/v1/products/summary']);
  });

  it('une source en erreur : les autres alertes restent, avec « Réessayer »', async () => {
    const { user } = setup('ADMIN', { collectionFails: true });

    await user.click(await screen.findByRole('button', { name: /Alertes\s:\s1/ }));

    expect(
      await screen.findByRole('menuitem', { name: /Impossible de charger les alertes\. Réessayer/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: '6 produits sous le seuil ou en rupture' }),
    ).toBeInTheDocument();
  });
});
