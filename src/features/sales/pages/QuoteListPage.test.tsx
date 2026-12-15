// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import QuoteListPage from './QuoteListPage';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const item = (overrides: object) => ({
  id: 'q1',
  number: 'D-0012',
  status: 'SENT',
  isExpired: false,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  salesRep: null,
  issueDate: '2026-10-19T00:00:00.000Z',
  validUntil: '2026-11-18T00:00:00.000Z',
  total: 80845,
  ...overrides,
});

/** Nombre de devis par état, selon les autres filtres (pastilles). */
const counts = {
  all: 9,
  DRAFT: 2,
  SENT: 1,
  ACCEPTED: 2,
  REFUSED: 1,
  EXPIRED: 1,
  CONVERTED: 1,
  CANCELLED: 1,
};

function setup(items: object[], url = '/ventes/devis', role: 'ADMIN' | 'SALES' = 'ADMIN') {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/quotes')
      return Promise.resolve(apiOk({ items, total: items.length, page: 1, pageSize: 20, counts }));
    if (path === '/api/v1/customers/sales-reps')
      return Promise.resolve(apiOk([{ id: 'u1', fullName: 'Toky Rabe' }]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<QuoteListPage />, { path: '/ventes/devis', url, role });
}

describe('QuoteListPage', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('liste les devis avec leur état (un devis expiré affiche « Expiré »)', async () => {
    setup([item({}), item({ id: 'q2', number: 'D-0011', isExpired: true })]);

    expect(await screen.findAllByText('D-0012')).not.toHaveLength(0);
    expect(screen.getAllByText('Expiré').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Devis D-0012, Épicerie Soa' })[0]).toHaveAttribute(
      'href',
      '/ventes/devis/q1',
    );
  });

  it('applique le filtre d’état depuis l’URL et le transmet à l’API', async () => {
    setup([item({})], '/ventes/devis?statut=envoye&du=2026-10-01');
    await screen.findAllByText('D-0012');

    expect(get).toHaveBeenCalledWith(
      '/api/v1/quotes',
      expect.objectContaining({
        params: { query: { page: 1, pageSize: 20, status: 'SENT', from: '2026-10-01' } },
      }) as object,
    );
    // Pastilles d'état avec le nombre de devis de chacune
    expect(screen.getByRole('button', { name: 'Envoyés (1)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Tous (9)' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('group', { name: 'État' })).toBeInTheDocument();
  });

  it('état vide : invitation à créer un devis', async () => {
    setup([]);

    expect(await screen.findByText('Aucun devis pour l’instant')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Créer un devis' })).toHaveAttribute(
      'href',
      '/ventes/devis/nouveau',
    );
  });

  it('le commercial ne voit pas le filtre par commercial', async () => {
    setup([item({})], '/ventes/devis', 'SALES');
    await screen.findAllByText('D-0012');

    expect(screen.queryByLabelText('Commercial')).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/api/v1/customers/sales-reps', expect.anything());
  });
});
