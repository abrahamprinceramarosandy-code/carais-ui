import { describe, expect, it } from 'vitest';
import type { ProductOption } from '../api/types';
import { freeLine, previewEditor, productLine } from './document-editor';

const cement: ProductOption = {
  id: 'p1',
  reference: 'CIM-50',
  name: 'Ciment 50 kg',
  unit: { id: 'u1', name: 'Sac', allowDecimals: false },
  purchasePrice: 30000,
  salePrice: 36000,
  vatRate: 20,
  alertThreshold: 40,
  stockQuantity: 8,
  stockStatus: 'LOW',
  isDormant: false,
  isActive: true,
  createdAt: '2026-10-18T05:00:00Z',
  updatedAt: '2026-10-18T05:00:00Z',
};

const products = new Map([[cement.id, cement]]);
const options = {
  products,
  vatSubject: true,
  defaultVat: 20,
  decimals: 0,
  discountType: '' as const,
  discount: '',
};

describe('productLine / freeLine', () => {
  it('reprend la désignation, l’unité et le prix du produit', () => {
    expect(productLine(cement)).toMatchObject({
      productId: 'p1',
      description: 'Ciment 50 kg',
      quantity: '1',
      unitLabel: 'Sac',
      unitPrice: 36000,
    });
  });

  it('prix masqué pour le rôle : ligne sans prix, jamais 0', () => {
    expect(productLine({ ...cement, salePrice: null }).unitPrice).toBeNull();
  });

  it('ligne libre : rien de prérempli sauf la quantité', () => {
    expect(freeLine()).toMatchObject({ productId: null, description: '', quantity: '1', unitPrice: null });
  });
});

describe('previewEditor', () => {
  it('totaux HT, TVA du produit et total par ligne', () => {
    const preview = previewEditor([{ ...productLine(cement), quantity: '2' }], options);
    expect(preview.lineTotals).toEqual([72000]);
    expect(preview).toMatchObject({ subtotal: 72000, discountAmount: 0, vatAmount: 14400, total: 86400 });
  });

  it('ligne incomplète : ignorée dans les totaux, total de ligne null', () => {
    const preview = previewEditor(
      [productLine(cement), { ...freeLine(), description: 'Transport' }],
      options,
    );
    expect(preview.lineTotals).toEqual([36000, null]);
    expect(preview.subtotal).toBe(36000);
  });

  it('taux de l’entreprise pour une ligne libre sans taux', () => {
    const transport = { ...freeLine(), description: 'Transport', unitPrice: 10000 };
    expect(previewEditor([transport], { ...options, defaultVat: 10 }).vatAmount).toBe(1000);
  });

  it('remise globale en pourcentage', () => {
    const preview = previewEditor([productLine(cement)], {
      ...options,
      discountType: 'PERCENT',
      discount: '10',
    });
    expect(preview.globalDiscount).toEqual({ type: 'PERCENT', value: 10 });
    expect(preview.discountAmount).toBe(3600);
  });

  it('entreprise non assujettie : ni TVA ni taux', () => {
    const preview = previewEditor([productLine(cement)], { ...options, vatSubject: false });
    expect(preview).toMatchObject({ subtotal: 36000, vatAmount: 0, total: 36000 });
  });
});
