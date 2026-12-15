import { describe, expect, it } from 'vitest';
import {
  priceRequestListCodec,
  purchaseOrderListCodec,
  receiptListCodec,
  supplierListCodec,
  toPriceRequestQuery,
  toPurchaseOrderQuery,
  toReceiptQuery,
  toSupplierQuery,
} from './purchase-list-params';

describe('listes de documents d’achat', () => {
  it('lit et réécrit l’URL en français, ignore les valeurs inconnues', () => {
    const state = purchaseOrderListCodec.parse(
      new URLSearchParams('q=BC-00&page=3&statut=recu-en-partie&fournisseur=s1&du=2026-10-01&au=bad'),
    );
    expect(state).toEqual({
      q: 'BC-00',
      page: 3,
      status: 'PARTIALLY_RECEIVED',
      supplierId: 's1',
      from: '2026-10-01',
      to: '',
    });
    expect(purchaseOrderListCodec.serialize(state).toString()).toBe(
      'q=BC-00&page=3&statut=recu-en-partie&fournisseur=s1&du=2026-10-01',
    );
    expect(purchaseOrderListCodec.parse(new URLSearchParams('statut=EXPIRED&page=-2'))).toEqual(
      purchaseOrderListCodec.defaults,
    );
  });

  it('requêtes de l’API : 20 par page, période pour les bons de commande et les réceptions seulement', () => {
    const base = {
      q: '',
      page: 1,
      status: '' as const,
      supplierId: '',
      from: '2026-10-01',
      to: '2026-10-31',
    };
    expect(toPurchaseOrderQuery(base)).toEqual({
      page: 1,
      pageSize: 20,
      from: '2026-10-01',
      to: '2026-10-31',
    });
    expect(toReceiptQuery({ ...base, status: 'DRAFT' })).toEqual({
      page: 1,
      pageSize: 20,
      status: 'DRAFT',
      from: '2026-10-01',
      to: '2026-10-31',
    });
    expect(toPriceRequestQuery({ ...base, status: 'SENT', supplierId: 's1' })).toEqual({
      page: 1,
      pageSize: 20,
      status: 'SENT',
      supplierId: 's1',
    });
  });

  it('filtres actifs : recherche, état, fournisseur ou période', () => {
    expect(priceRequestListCodec.hasFilters(priceRequestListCodec.defaults)).toBe(false);
    expect(receiptListCodec.hasFilters({ ...receiptListCodec.defaults, supplierId: 's1' })).toBe(true);
  });
});

describe('liste des fournisseurs', () => {
  it('actifs par nom par défaut ; inactifs, ville et tri dans l’URL', () => {
    expect(supplierListCodec.parse(new URLSearchParams())).toEqual(supplierListCodec.defaults);
    expect(toSupplierQuery(supplierListCodec.defaults)).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'name',
      order: 'asc',
      isActive: true,
    });
    const state = supplierListCodec.parse(new URLSearchParams('statut=tous&ville=Toamasina&tri=recent'));
    expect(supplierListCodec.serialize(state).toString()).toBe('statut=tous&ville=Toamasina&tri=recent');
    expect(toSupplierQuery(state)).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'createdAt',
      order: 'desc',
      city: 'Toamasina',
    });
    expect(supplierListCodec.hasFilters(state)).toBe(true);
  });
});
