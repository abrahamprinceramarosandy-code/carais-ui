// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import QuoteDetailPage from './QuoteDetailPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const quote = {
  id: 'q1',
  number: 'D-0012',
  status: 'SENT',
  isExpired: false,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  salesRep: { id: 'u1', fullName: 'Toky Rabe' },
  issueDate: '2026-10-19T00:00:00.000Z',
  validUntil: '2026-11-18T00:00:00.000Z',
  total: 80845,
  customerReference: 'REF-42',
  discountType: 'PERCENT',
  discountValue: 5,
  subtotal: 85100,
  discountAmount: 4255,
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
      description: 'Eau minérale 1,5 L',
      quantity: 5,
      unitLabel: 'Pièce',
      unitPrice: 1800,
      discountType: 'PERCENT',
      discountValue: 10,
      vatRate: 0,
      lineSubtotal: 8100,
      lineVat: 0,
      lineTotal: 8100,
    },
  ],
  activity: [
    {
      id: 'a1',
      action: 'created',
      details: { total: 80845 },
      user: 'Admin Demo',
      createdAt: '2026-10-19T06:00:00Z',
    },
    {
      id: 'a2',
      action: 'status_changed',
      details: { from: 'DRAFT', to: 'SENT' },
      user: 'Admin Demo',
      createdAt: '2026-10-19T07:00:00Z',
    },
  ],
  createdAt: '2026-10-19T06:00:00Z',
  updatedAt: '2026-10-19T07:00:00Z',
};

function setup(data: object = quote, role: 'ADMIN' | 'WAREHOUSE' | 'MANAGER' = 'ADMIN') {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/quotes/{id}') return Promise.resolve(apiOk(data));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<QuoteDetailPage />, {
    path: '/ventes/devis/:id',
    url: '/ventes/devis/q1',
    role,
    extraRoutes: [{ path: '/ventes/commandes/:id', element: <p>Fiche commande</p> }],
  });
}

describe('QuoteDetailPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('affiche le devis, ses montants de l’API, le montant en lettres et le journal', async () => {
    setup();

    expect(await screen.findByRole('heading', { name: 'Devis D-0012' })).toBeInTheDocument();
    expect(screen.getAllByText('Envoyé').length).toBeGreaterThan(0);
    expect(screen.getByText('80 845 Ar')).toBeInTheDocument();
    expect(screen.getByText(/Quatre-vingt mille huit cent quarante-cinq ariary/)).toBeInTheDocument();
    expect(screen.getByText('Passé à « Envoyé »')).toBeInTheDocument();
    // Envoyé : l'étape suivante est l'acceptation
    expect(screen.getByRole('button', { name: 'Le client accepte' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Modifier' })).not.toBeInTheDocument();
  });

  it('signale un devis envoyé dont la validité est passée', async () => {
    setup({ ...quote, isExpired: true });

    expect(await screen.findByText(/La date de validité est passée/)).toBeInTheDocument();
    expect(screen.getAllByText('Expiré').length).toBeGreaterThan(0);
  });

  it('exige un motif pour annuler', async () => {
    post.mockResolvedValueOnce(apiOk({ ...quote, status: 'CANCELLED', cancelReason: 'Client parti' }));
    const { user } = setup();
    await screen.findByRole('heading', { name: 'Devis D-0012' });

    await user.click(screen.getByRole('button', { name: 'Autres actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Annuler le devis' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Annuler le devis' }));
    expect(await within(dialog).findByText('Indiquez le motif.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText('Motif'), 'Client parti');
    await user.click(within(dialog).getByRole('button', { name: 'Annuler le devis' }));
    expect(post).toHaveBeenCalledWith('/api/v1/quotes/{id}/cancel', {
      params: { path: { id: 'q1' } },
      body: { reason: 'Client parti' },
    });
  });

  it('transforme un devis accepté en commande et ouvre la commande', async () => {
    post.mockResolvedValueOnce(apiOk({ id: 'o1', number: 'C-0004' }, 201));
    const { user, router } = setup({ ...quote, status: 'ACCEPTED' });

    await user.click(await screen.findByRole('button', { name: 'Transformer en commande' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Créer la commande' }));

    expect(post).toHaveBeenCalledWith('/api/v1/quotes/{id}/convert', {
      params: { path: { id: 'q1' } },
      body: {},
    });
    expect(await screen.findByText('Fiche commande')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/ventes/commandes/o1');
  });

  it('brouillon : modification possible et envoi en action principale', async () => {
    setup({ ...quote, status: 'DRAFT' });

    expect(await screen.findByRole('button', { name: 'Marquer comme envoyé' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/ventes/devis/q1/modifier',
    );
  });

  it('le gestionnaire peut faire avancer un devis (droit d’écriture sur les ventes)', async () => {
    setup(quote, 'MANAGER');
    expect(await screen.findByRole('button', { name: 'Le client accepte' })).toBeInTheDocument();
  });

  it('identifiant inconnu ou mal formé : « Devis introuvable » et retour à la liste', async () => {
    get.mockResolvedValue(apiError(400, { message: 'Validation failed (uuid is expected)' }));
    renderApp(<QuoteDetailPage />, { path: '/ventes/devis/:id', url: '/ventes/devis/abc' });

    expect(await screen.findByText('Devis introuvable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour aux devis' })).toHaveAttribute('href', '/ventes/devis');
  });
});
