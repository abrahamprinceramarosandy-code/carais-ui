// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import SalesOrderDetailPage from './SalesOrderDetailPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const line = {
  id: 'ol1',
  position: 1,
  productId: 'p1',
  description: 'Ciment 50 kg',
  quantity: 3,
  deliveredQuantity: 0,
  preparedQuantity: 0,
  remainingQuantity: 3,
  unitLabel: 'Sac',
  unitPrice: 36500,
  discountType: null,
  discountValue: null,
  vatRate: 0,
  lineSubtotal: 109500,
  lineVat: 0,
  lineTotal: 109500,
};

const order = {
  id: 'o1',
  number: 'C-0005',
  status: 'CONFIRMED',
  customer: { id: 'c1', name: 'Quincaillerie Ravao' },
  salesRep: { id: 'u1', fullName: 'Toky Rabe' },
  quote: { id: 'q1', number: 'D-0009' },
  orderDate: '2026-10-20T00:00:00.000Z',
  total: 109500,
  customerReference: null,
  discountType: null,
  discountValue: null,
  subtotal: 109500,
  discountAmount: 0,
  vatAmount: 0,
  notes: null,
  cancelReason: null,
  lines: [line],
  deliveryNotes: [],
  activity: [],
  createdAt: '2026-10-20T06:00:00Z',
  updatedAt: '2026-10-20T06:00:00Z',
};

const draftInvoice = {
  id: 'i1',
  number: null,
  status: 'DRAFT',
  isOverdue: false,
  daysOverdue: 0,
  customer: order.customer,
  issueDate: '2026-10-20T00:00:00.000Z',
  dueDate: '2026-11-19T00:00:00.000Z',
  total: 109500,
  amountPaid: 0,
  balanceDue: 109500,
};

function setup(role: Role, { data = order }: { data?: object } = {}) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/sales-orders/{id}') return Promise.resolve(apiOk(data));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<SalesOrderDetailPage />, {
    path: '/ventes/commandes/:id',
    url: '/ventes/commandes/o1',
    role,
    extraRoutes: [{ path: '/ventes/factures/:id', element: <p>Fiche facture</p> }],
  });
}

describe('SalesOrderDetailPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('administrateur : livrer en action principale, facturer et annuler dans le menu', async () => {
    const { user } = setup('ADMIN');
    expect(await screen.findByRole('link', { name: 'Préparer la livraison' })).toHaveAttribute(
      'href',
      '/ventes/commandes/o1/livrer',
    );
    await user.click(await screen.findByRole('button', { name: 'Autres actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Facturer' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Annuler la commande' })).toBeInTheDocument();
    expect(screen.getByText('Pas encore facturée')).toBeInTheDocument();
  });

  it('commercial : facturer en action principale (il ne crée pas de BL), puis la facture s’ouvre', async () => {
    post.mockResolvedValueOnce(apiOk(draftInvoice, 201));
    const { user } = setup('SALES');
    await user.click(await screen.findByRole('button', { name: 'Facturer' }));
    expect(screen.queryByRole('link', { name: 'Préparer la livraison' })).not.toBeInTheDocument();
    const dialog = await screen.findByRole('dialog', { name: /Facturer la commande C-0005/ });
    await user.click(within(dialog).getByRole('button', { name: 'Créer la facture' }));
    expect(post).toHaveBeenCalledWith('/api/v1/sales-orders/{id}/invoice', {
      params: { path: { id: 'o1' } },
      body: {},
    });
    expect(await screen.findByText('Fiche facture')).toBeInTheDocument();
  });

  it('déjà facturée (facture donnée par la commande) : ni nouvelle facture ni annulation', async () => {
    setup('ADMIN', { data: { ...order, invoice: { id: 'i1', number: null, status: 'DRAFT' } } });
    // Chaîne documentaire et bloc « Facture »
    expect(await screen.findAllByRole('link', { name: /Facture en brouillon/ })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Facturer' })).not.toBeInTheDocument();
  });

  it('magasinier : livrer, sans montants ni factures', async () => {
    setup('WAREHOUSE', {
      data: {
        ...order,
        invoice: { id: 'i1', number: 'F-0026', status: 'ISSUED' },
        total: null,
        subtotal: null,
        lines: [{ ...line, unitPrice: null, lineSubtotal: null }],
      },
    });
    expect(await screen.findByRole('link', { name: 'Préparer la livraison' })).toBeInTheDocument();
    expect(screen.getByText('Les montants ne sont pas affichés pour votre rôle.')).toBeInTheDocument();
    expect(screen.queryByText('Pas encore facturée')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /F-0026/ })).not.toBeInTheDocument();
  });
});
