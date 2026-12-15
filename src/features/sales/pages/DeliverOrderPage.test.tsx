// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayIsoDate } from '@/shared/lib/format/date';
import { apiOk, renderApp } from '@/test/render-app';
import DeliverOrderPage from './DeliverOrderPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const orderLine = (id: string, description: string, quantity: number, productId: string) => ({
  id,
  position: 1,
  productId,
  description,
  quantity,
  deliveredQuantity: 0,
  preparedQuantity: 0,
  remainingQuantity: quantity,
  unitLabel: 'Sac',
  unitPrice: null,
  vatRate: 0,
  lineSubtotal: null,
  lineVat: null,
  lineTotal: null,
});

const order = {
  id: 'o1',
  number: 'C-0005',
  status: 'CONFIRMED',
  customer: { id: 'c1', name: 'Quincaillerie Ravao' },
  lines: [orderLine('ol1', 'Ciment 50 kg', 20, 'p1'), orderLine('ol2', 'Tôle ondulée', 10, 'p2')],
  deliveryNotes: [],
};

const product = (id: string, stockQuantity: number) => ({
  id,
  stockQuantity,
  unit: { id: 'u', name: 'Sac' },
});

function setup() {
  get.mockImplementation((path: string, options: { params: { path: { id: string } } }) => {
    if (path === '/api/v1/sales-orders/{id}') return Promise.resolve(apiOk(order));
    if (path === '/api/v1/products/{id}')
      return Promise.resolve(
        apiOk(product(options.params.path.id, options.params.path.id === 'p1' ? 8 : 120)),
      );
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<DeliverOrderPage />, {
    path: '/ventes/commandes/:id/livrer',
    url: '/ventes/commandes/o1/livrer',
    role: 'WAREHOUSE',
    extraRoutes: [{ path: '/ventes/livraisons/:id', element: <p>Fiche BL</p> }],
  });
}

describe('DeliverOrderPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('propose tout le reste, prévient du stock insuffisant et envoie une livraison partielle', async () => {
    post.mockResolvedValueOnce(apiOk({ id: 'bl1', number: 'BL-0004' }, 201));
    const { user } = setup();

    const cement = await screen.findByLabelText('Quantité livrée pour Ciment 50 kg');
    expect(cement).toHaveValue('20');
    expect(await screen.findByText(/Stock insuffisant \(8/)).toBeInTheDocument();
    await user.clear(cement);
    await user.type(cement, '8');
    expect(screen.queryByText(/Stock insuffisant \(8/)).not.toBeInTheDocument();
    const sheet = screen.getByLabelText('Quantité livrée pour Tôle ondulée');
    await user.clear(sheet);
    await user.type(sheet, '0');
    await user.click(screen.getByRole('button', { name: 'Préparer le bon de livraison' }));

    expect(post).toHaveBeenCalledWith('/api/v1/delivery-notes', {
      body: {
        salesOrderId: 'o1',
        deliveryDate: todayIsoDate(),
        notes: null,
        lines: [{ salesOrderLineId: 'ol1', quantity: 8 }],
      },
    });
    expect(await screen.findByText('Fiche BL')).toBeInTheDocument();
  });

  it('refuse plus que le reste à livrer, ou rien du tout', async () => {
    const { user } = setup();
    const cement = await screen.findByLabelText('Quantité livrée pour Ciment 50 kg');
    await user.clear(cement);
    await user.type(cement, '25');
    await user.click(screen.getByRole('button', { name: 'Préparer le bon de livraison' }));
    expect(await screen.findByText('Au plus 20.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rien' }));
    await user.click(screen.getByRole('button', { name: 'Préparer le bon de livraison' }));
    expect(await screen.findByText('Indiquez au moins une quantité à livrer.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});
