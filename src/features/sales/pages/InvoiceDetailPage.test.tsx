// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import InvoiceDetailPage from './InvoiceDetailPage';

const { get, post, del } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), del: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: del } }));

const base = {
  id: 'i1',
  number: null,
  status: 'DRAFT',
  isOverdue: false,
  daysOverdue: 0,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  salesRep: null,
  issueDate: '2026-10-20T00:00:00.000Z',
  dueDate: '2026-11-19T00:00:00.000Z',
  total: 109500,
  amountPaid: 0,
  balanceDue: 109500,
  customerReference: null,
  salesOrder: { id: 'o1', number: 'C-0005' },
  quote: null,
  discountType: null,
  discountValue: null,
  subtotal: 109500,
  discountAmount: 0,
  vatAmount: 0,
  notes: null,
  terms: null,
  cancelReason: null,
  validatedAt: null,
  paidAt: null,
  lines: [
    {
      id: 'l1',
      position: 1,
      productId: 'p1',
      description: 'Ciment 50 kg',
      quantity: 3,
      unitLabel: 'Sac',
      unitPrice: 36500,
      discountType: null,
      discountValue: null,
      vatRate: 0,
      lineSubtotal: 109500,
      lineVat: 0,
      lineTotal: 109500,
    },
  ],
  payments: [],
  deliveryNotes: [],
  activity: [],
  createdAt: '2026-10-20T06:00:00Z',
  updatedAt: '2026-10-20T06:00:00Z',
};

const issued = {
  ...base,
  number: 'F-0001',
  status: 'PARTIALLY_PAID',
  isOverdue: true,
  daysOverdue: 15,
  amountPaid: 30000,
  balanceDue: 79500,
  payments: [
    {
      id: 'pay1',
      paymentDate: '2026-10-20T00:00:00.000Z',
      amount: 30000,
      method: 'MVOLA',
      reference: 'MV123',
      note: null,
      cancelledAt: null,
      cancelReason: null,
      createdAt: '2026-10-20T07:00:00Z',
    },
  ],
};

let current: object = base;

/** La fiche relue après une écriture renvoie le dernier état connu (comme l'API). */
function setup(data: object, role: Role = 'ADMIN') {
  current = data;
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/invoices/{id}') return Promise.resolve(apiOk(current));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<InvoiceDetailPage />, {
    path: '/ventes/factures/:id',
    url: '/ventes/factures/i1',
    role,
    extraRoutes: [
      { path: '/ventes/factures/:id/encaisser', element: <p>Encaissement</p> },
      { path: '/ventes/factures', element: <p>Liste des factures</p> },
    ],
  });
}

describe('InvoiceDetailPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    del.mockReset();
  });

  it('brouillon : la suppression (204 sans corps) ramène à la liste', async () => {
    del.mockResolvedValueOnce(apiOk(undefined, 204));
    const { user } = setup(base);

    await user.click(await screen.findByRole('button', { name: 'Autres actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Supprimer le brouillon' }));
    const dialog = await screen.findByRole('dialog', { name: /Supprimer ce brouillon de facture/ });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer le brouillon' }));

    expect(del).toHaveBeenCalledWith('/api/v1/invoices/{id}', { params: { path: { id: 'i1' } } });
    expect(await screen.findByText('Liste des factures')).toBeInTheDocument();
  });

  it('brouillon : valider après confirmation, la fiche affiche la réponse de l’API', async () => {
    post.mockImplementationOnce(() => {
      current = { ...base, number: 'F-0001', status: 'ISSUED' };
      return Promise.resolve(apiOk(current));
    });
    const { user } = setup(base);

    expect(await screen.findByRole('heading', { name: 'Facture en brouillon' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Encaisser/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Valider la facture' }));
    const dialog = await screen.findByRole('dialog', { name: /Valider cette facture/ });
    await user.click(within(dialog).getByRole('button', { name: 'Valider la facture' }));

    expect(post).toHaveBeenCalledWith('/api/v1/invoices/{id}/validate', { params: { path: { id: 'i1' } } });
    expect(await screen.findByRole('heading', { name: 'Facture F-0001' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Encaisser/ })).toHaveAttribute(
      'href',
      '/ventes/factures/i1/encaisser',
    );
  });

  it('en retard : badge, reste dû et paiements de l’API', async () => {
    setup(issued);

    expect(
      await screen.findByText('Échue depuis 15 jours : reste 79 500 Ar à encaisser.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('En retard').length).toBeGreaterThan(0);
    expect(screen.getByText('MVola · 20/10/2026')).toBeInTheDocument();
    expect(screen.getByText('Réf. MV123')).toBeInTheDocument();
  });

  it('annule un paiement avec un motif obligatoire', async () => {
    post.mockResolvedValueOnce(apiOk({ ...issued, amountPaid: 0, balanceDue: 109500, status: 'ISSUED' }));
    const { user } = setup(issued, 'ADMIN');

    await user.click(await screen.findByRole('button', { name: 'Annuler ce paiement' }));
    const dialog = await screen.findByRole('dialog', { name: /Annuler le paiement de 30\s000\sAr/ });
    await user.click(within(dialog).getByRole('button', { name: 'Annuler le paiement' }));
    expect(post).not.toHaveBeenCalled();
    await user.type(within(dialog).getByLabelText('Motif'), 'Doublon');
    await user.click(within(dialog).getByRole('button', { name: 'Annuler le paiement' }));

    expect(post).toHaveBeenCalledWith('/api/v1/payments/{id}/cancel', {
      params: { path: { id: 'pay1' } },
      body: { reason: 'Doublon' },
    });
  });

  it('annulation d’un paiement : administrateur seulement', async () => {
    setup(issued, 'MANAGER');
    expect(await screen.findByText('Réf. MV123')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Annuler ce paiement' })).not.toBeInTheDocument();
  });

  it('facture avec un paiement : l’annulation est proposée et le refus de l’API s’affiche', async () => {
    const message = 'Annulez d’abord les paiements de cette facture.';
    post.mockResolvedValueOnce(apiError(422, { statusCode: 422, message }));
    const { user } = setup(issued, 'ADMIN');

    await user.click(await screen.findByRole('button', { name: 'Autres actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Annuler la facture' }));
    const dialog = await screen.findByRole('dialog', { name: /Annuler la facture F-0001/ });
    await user.type(within(dialog).getByLabelText('Motif'), 'Erreur de prix');
    await user.click(within(dialog).getByRole('button', { name: 'Annuler la facture' }));

    expect(post).toHaveBeenCalledWith('/api/v1/invoices/{id}/cancel', {
      params: { path: { id: 'i1' } },
      body: { reason: 'Erreur de prix' },
    });
    expect(await within(dialog).findByText(message)).toBeInTheDocument();
  });

  it('annulation d’une facture validée : administrateur seulement', async () => {
    const unpaid = { ...issued, status: 'ISSUED', amountPaid: 0, payments: [], isOverdue: false };
    const admin = setup(unpaid, 'ADMIN');
    await admin.user.click(await screen.findByRole('button', { name: 'Autres actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Annuler la facture' })).toBeInTheDocument();
    admin.unmount();

    const manager = setup(unpaid, 'MANAGER');
    await manager.user.click(await screen.findByRole('button', { name: 'Autres actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Télécharger le PDF' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Annuler la facture' })).not.toBeInTheDocument();
  });
});
