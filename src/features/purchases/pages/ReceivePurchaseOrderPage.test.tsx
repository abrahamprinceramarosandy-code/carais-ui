// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayIsoDate } from '@/shared/lib/format/date';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import ReceivePurchaseOrderPage from './ReceivePurchaseOrderPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const line = (id: string, name: string, quantity: number, remainingQuantity: number) => ({
  id,
  position: 1,
  product: { id: `p-${id}`, reference: id.toUpperCase(), name, unit: 'Sac' },
  description: name,
  quantity,
  receivedQuantity: quantity - remainingQuantity,
  remainingQuantity,
  unitPrice: 1000,
  vatRate: 20,
  lineSubtotal: 0,
  lineVat: 0,
  lineTotal: 0,
});

const order = {
  id: 'po1',
  number: 'BC-0047',
  status: 'SENT',
  supplier: { id: 's1', name: 'Ets Rabe Distribution' },
  orderDate: '2026-09-30T00:00:00.000Z',
  expectedDate: null,
  total: 0,
  priceRequest: null,
  subtotal: 0,
  vatAmount: 0,
  notes: null,
  cancelReason: null,
  createdBy: null,
  lines: [
    line('a', 'Ciment 50 kg', 200, 200),
    line('b', 'Fer à béton 10 mm', 150, 150),
    line('c', 'Tuyau PVC', 40, 0),
  ],
  goodsReceipts: [],
  activity: [],
  createdAt: '2026-09-30T08:00:00.000Z',
  updatedAt: '2026-09-30T08:00:00.000Z',
};

function setup() {
  get.mockImplementation((path: string, options?: { params?: { path?: { id?: string } } }) => {
    if (path === '/api/v1/purchase-orders/{id}') return Promise.resolve(apiOk(order));
    if (path === '/api/v1/products/{id}') {
      const id = options?.params?.path?.id ?? '';
      return Promise.resolve(apiOk({ id, stockQuantity: id === 'p-a' ? 8 : 0 }));
    }
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<ReceivePurchaseOrderPage />, {
    path: '/achats/bons-de-commande/:id/recevoir',
    url: '/achats/bons-de-commande/po1/recevoir',
    role: 'WAREHOUSE',
  });
}

describe('ReceivePurchaseOrderPage (maquette 11)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('propose le reste à recevoir, signale le manque et montre ce qui entre en stock', async () => {
    const { user } = setup();
    const iron = await screen.findByLabelText('Quantité reçue de Fer à béton 10 mm');
    expect(screen.getByLabelText('Quantité reçue de Ciment 50 kg')).toHaveValue('200');
    expect(screen.queryByLabelText('Quantité reçue de Tuyau PVC')).not.toBeInTheDocument();
    expect(await screen.findByText(/\+200\s→\s208/)).toBeInTheDocument();

    await user.clear(iron);
    await user.type(iron, '120');
    expect(screen.getByText(/Manque/)).toHaveTextContent(/Manque\s*30/);
    expect(screen.getByText(/Il manque 1 produit/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retirer 1 à Ciment 50 kg' }));
    expect(screen.getByLabelText('Quantité reçue de Ciment 50 kg')).toHaveValue('199');
  });

  it('au-delà du reste à recevoir : erreur dès la saisie, « + » bloqué, rien n’est envoyé', async () => {
    const { user } = setup();
    const cement = await screen.findByLabelText('Quantité reçue de Ciment 50 kg');
    const message = 'Il ne reste que 200 à recevoir : le surplus se traite par un ajustement de stock.';
    // Déjà au reste à recevoir : « + » ne va pas plus loin
    expect(screen.getByRole('button', { name: 'Ajouter 1 à Ciment 50 kg' })).toBeDisabled();

    await user.clear(cement);
    await user.type(cement, '210');
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(cement).toHaveAttribute('aria-invalid', 'true');
    expect(cement).toHaveAccessibleDescription(message);
    expect(screen.queryByText(/\+210/)).not.toBeInTheDocument();
    expect(
      screen.getByText('1 produit dépasse le reste à recevoir : corrigez sa quantité avant de valider.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Tout est arrivé/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Valider la réception' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Retirer 1 à Ciment 50 kg' }));
    await user.click(screen.getByRole('button', { name: /Tout reçu/ }));
    expect(cement).toHaveValue('200');
    expect(screen.queryByText(message)).not.toBeInTheDocument();
  });

  it('valide : réception créée avec chaque ligne, puis entrée en stock après confirmation', async () => {
    post
      .mockResolvedValueOnce(apiOk({ id: 'gr1', number: 'R-0001' }, 201))
      .mockResolvedValueOnce(apiOk({ id: 'gr1', number: 'R-0001', status: 'VALIDATED' }));
    const { user } = setup();
    const iron = await screen.findByLabelText('Quantité reçue de Fer à béton 10 mm');
    await user.clear(iron);
    await user.type(iron, '120');
    await user.click(screen.getByRole('button', { name: 'Valider la réception' }));
    // Validation définitive : confirmation avant tout envoi
    const dialog = await screen.findByRole('dialog', { name: /^Valider la réception\s\?$/ });
    expect(post).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Valider la réception' }));
    await vi.waitFor(() => {
      expect(post).toHaveBeenCalledWith('/api/v1/goods-receipts/{id}/validate', {
        params: { path: { id: 'gr1' } },
      });
    });
    expect(post).toHaveBeenNthCalledWith(1, '/api/v1/goods-receipts', {
      body: {
        purchaseOrderId: 'po1',
        receivedDate: todayIsoDate(),
        notes: null,
        lines: [
          { purchaseOrderLineId: 'a', quantityReceived: 200 },
          { purchaseOrderLineId: 'b', quantityReceived: 120 },
        ],
      },
    });
  });

  it('création refusée : le message de l’API reste affiché, rien n’est validé', async () => {
    post.mockResolvedValueOnce(apiError(422, 'Ce bon de commande est déjà reçu.'));
    const { user } = setup();
    await screen.findByLabelText('Quantité reçue de Ciment 50 kg');
    await user.click(screen.getByRole('button', { name: 'Enregistrer sans valider' }));
    expect(await screen.findByText('Ce bon de commande est déjà reçu.')).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
  });
});
