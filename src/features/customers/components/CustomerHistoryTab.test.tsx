// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import { CustomerHistoryTab } from './CustomerHistoryTab';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get } }));

const items = [
  {
    id: 'pay1',
    type: 'PAYMENT',
    date: '2026-10-21T00:00:00.000Z',
    title: 'Paiement MVola',
    status: 'RECEIVED',
    amount: 20000,
    document: { type: 'INVOICE', id: 'f1', number: 'F-0012' },
    message: null,
    user: 'Admin Demo',
    createdAt: '2026-10-21T08:00:00.000Z',
  },
  {
    id: 'call1',
    type: 'CALL',
    date: '2026-10-20T00:00:00.000Z',
    title: 'Appel',
    status: null,
    amount: null,
    document: null,
    message: 'Paiera vendredi',
    user: 'Commercial test',
    createdAt: '2026-10-20T08:00:00.000Z',
  },
];

function setup(url = '/clients/c1?onglet=historique', response = { items, total: 2, page: 1, pageSize: 20 }) {
  get.mockResolvedValue(apiOk(response));
  return renderApp(<CustomerHistoryTab customerId="c1" canViewSales canCreateQuote />, {
    path: '/clients/:id',
    url,
  });
}

describe('CustomerHistoryTab', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('affiche les événements, avec lien vers la facture du paiement', async () => {
    setup();

    const payment = await screen.findByRole('link', { name: /Paiement MVola/ });
    expect(payment).toHaveAttribute('href', '/ventes/factures/f1');
    expect(screen.getByText('20 000 Ar')).toBeInTheDocument();
    expect(screen.getByText('Encaissé')).toBeInTheDocument();
    // Un appel n'ouvre aucun document
    expect(screen.getByText('Paiera vendredi')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Appel/ })).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/customers/{id}/timeline', {
      params: { path: { id: 'c1' }, query: { page: 1, pageSize: 20 } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('filtre par famille (filtre et page dans l’URL)', async () => {
    const { user, router } = setup();
    await screen.findByText('Paiement MVola');

    await user.click(screen.getByRole('button', { name: 'Relances et promesses' }));

    expect(router.state.location.search).toContain('evenements=collection');
    expect(get).toHaveBeenLastCalledWith('/api/v1/customers/{id}/timeline', {
      params: { path: { id: 'c1' }, query: { page: 1, pageSize: 20, types: 'REMINDER,CALL,NOTE,PROMISE' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('client sans historique : message et création d’un devis', async () => {
    setup(undefined, { items: [], total: 0, page: 1, pageSize: 20 });

    expect(await screen.findByText('Aucun historique pour ce client.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Créer un devis' })).toHaveAttribute(
      'href',
      '/ventes/devis/nouveau?client=c1',
    );
  });
});
