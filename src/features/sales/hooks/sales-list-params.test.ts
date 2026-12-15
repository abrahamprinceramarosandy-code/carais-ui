import { describe, expect, it } from 'vitest';
import {
  deliveryListCodec,
  invoiceFilterCount,
  invoiceListCodec,
  orderListCodec,
  paymentListCodec,
  toDeliveryQuery,
  toInvoiceQuery,
  toOrderQuery,
  toPaymentQuery,
} from './sales-list-params';

describe('listes des documents de vente', () => {
  it('commandes : statut de l’API', () => {
    const state = orderListCodec.parse(new URLSearchParams('statut=livree-en-partie&commercial=u1'));
    expect(toOrderQuery(state)).toEqual({
      page: 1,
      pageSize: 20,
      status: 'PARTIALLY_DELIVERED',
      salesRepId: 'u1',
    });
  });

  it('BL : filtre commercial envoyé (accepté par l’API depuis le 21/10)', () => {
    const state = deliveryListCodec.parse(new URLSearchParams('statut=prepare&commercial=u1'));
    expect(toDeliveryQuery(state)).toEqual({ page: 1, pageSize: 20, salesRepId: 'u1', status: 'PREPARED' });
  });

  it('factures : « en retard » devient overdue=true, « à venir » overdue=false, un état une liste', () => {
    expect(toInvoiceQuery(invoiceListCodec.parse(new URLSearchParams('statut=en-retard')))).toEqual({
      page: 1,
      pageSize: 20,
      overdue: true,
    });
    expect(toInvoiceQuery(invoiceListCodec.parse(new URLSearchParams('statut=a-venir')))).toEqual({
      page: 1,
      pageSize: 20,
      overdue: false,
    });
    expect(toInvoiceQuery(invoiceListCodec.parse(new URLSearchParams('statut=payee')))).toMatchObject({
      status: ['PAID'],
    });
  });

  it('factures : nombre de chaque pastille lu dans les compteurs de l’API', () => {
    const counts = {
      all: 31,
      DRAFT: 4,
      ISSUED: 18,
      PARTIALLY_PAID: 5,
      PAID: 1,
      CANCELLED: 3,
      overdue: 16,
      upcoming: 7,
    };
    expect(invoiceFilterCount(counts, 'OVERDUE')).toBe(16);
    expect(invoiceFilterCount(counts, 'UPCOMING')).toBe(7);
    expect(invoiceFilterCount(counts, 'ISSUED')).toBe(18);
    expect(invoiceFilterCount(undefined, 'PAID')).toBeUndefined();
  });

  it('paiements : le filtre porte sur le mode', () => {
    expect(toPaymentQuery(paymentListCodec.parse(new URLSearchParams('statut=mvola&q=MV123')))).toEqual({
      page: 1,
      pageSize: 20,
      q: 'MV123',
      method: 'MVOLA',
    });
  });
});
