import { describe, expect, it } from 'vitest';
import { type PreviewLineInput, previewDocument, previewLine } from './document-totals';

// Cas réels : réponses de l'API (devis D-0001, entreprise assujettie)
const lines: PreviewLineInput[] = [
  { quantity: 3, unitPrice: 36000, discount: { type: 'PERCENT', value: 10 }, vatRate: 20 },
  { quantity: 7, unitPrice: 1800, discount: { type: 'AMOUNT', value: 1000 }, vatRate: 20 },
  { quantity: 1, unitPrice: 15000, discount: null, vatRate: 0 },
  { quantity: 2.5, unitPrice: 333, discount: { type: 'PERCENT', value: 12.5 }, vatRate: 20 },
];

describe('previewLine', () => {
  it('arrondit le brut au plus proche, demi vers le haut (2,5 × 333 = 832,5 → 833)', () => {
    expect(previewLine({ quantity: 2.5, unitPrice: 333, discount: null }).gross).toBe(833);
  });

  it('applique une remise en % arrondie (12,5 % de 833 = 104)', () => {
    expect(
      previewLine({ quantity: 2.5, unitPrice: 333, discount: { type: 'PERCENT', value: 12.5 } }),
    ).toEqual({ gross: 833, discountAmount: 104, subtotal: 729 });
  });

  it('applique une remise en montant sur toute la ligne', () => {
    expect(previewLine({ quantity: 7, unitPrice: 1800, discount: { type: 'AMOUNT', value: 1000 } })).toEqual({
      gross: 12600,
      discountAmount: 1000,
      subtotal: 11600,
    });
  });

  it('plafonne une remise en montant au brut de la ligne (comme l’API)', () => {
    expect(
      previewLine({ quantity: 1, unitPrice: 1800, discount: { type: 'AMOUNT', value: 999999 } }).subtotal,
    ).toBe(0);
  });

  it('calcule une petite quantité sans erreur de flottant (0,333 × 36 000 = 11 988)', () => {
    expect(previewLine({ quantity: 0.333, unitPrice: 36000, discount: null }).gross).toBe(11988);
  });
});

describe('previewDocument', () => {
  it('sans remise globale : TVA ligne par ligne', () => {
    const preview = previewDocument(lines, null);
    expect(preview.lines.map((line) => line.vat)).toEqual([19440, 2320, 0, 146]);
    expect(preview).toMatchObject({ subtotal: 124529, discountAmount: 0, vatAmount: 21906, total: 146435 });
  });

  it('remise globale de 5 % répartie au prorata des lignes', () => {
    const preview = previewDocument(lines, { type: 'PERCENT', value: 5 });
    expect(preview.lines.map((line) => line.vat)).toEqual([18468, 2204, 0, 139]);
    expect(preview).toMatchObject({
      subtotal: 124529,
      discountAmount: 6226,
      vatAmount: 20811,
      total: 139114,
    });
  });

  it('remise globale en montant répartie au prorata des lignes', () => {
    const preview = previewDocument(lines, { type: 'AMOUNT', value: 7777 });
    expect(preview.lines.map((line) => line.vat)).toEqual([18226, 2175, 0, 137]);
    expect(preview).toMatchObject({ discountAmount: 7777, vatAmount: 20538, total: 137290 });
  });

  it('taux de TVA personnalisé et petite quantité', () => {
    const preview = previewDocument(
      [
        { quantity: 1, unitPrice: 1800, discount: null, vatRate: 7 },
        { quantity: 0.333, unitPrice: 36000, discount: null, vatRate: 20 },
      ],
      null,
    );
    expect(preview).toMatchObject({ subtotal: 13788, vatAmount: 2524, total: 16312 });
  });

  it('taux de TVA décimal (20,5 %, voulu par l’API) : 20,5 % de 1 001 = 205,2 → 205', () => {
    const preview = previewDocument([{ quantity: 1, unitPrice: 1001, discount: null, vatRate: 20.5 }], null);
    expect(preview.vatAmount).toBe(205);
    expect(preview.total).toBe(1206);
  });

  it('entreprise non assujettie : TVA à 0, total = HT remisé', () => {
    const preview = previewDocument(
      lines.map((line) => ({ ...line, vatRate: 0 })),
      { type: 'PERCENT', value: 5 },
    );
    expect(preview).toMatchObject({ vatAmount: 0, total: 124529 - 6226 });
  });

  it('taux inconnu : pas de TVA ni de total en aperçu', () => {
    const preview = previewDocument([{ quantity: 1, unitPrice: 1000, discount: null, vatRate: null }], null);
    expect(preview).toMatchObject({ subtotal: 1000, vatAmount: null, total: null });
    expect(preview.lines[0]?.vat).toBeNull();
  });

  it('document vide', () => {
    expect(previewDocument([], { type: 'PERCENT', value: 10 })).toMatchObject({
      subtotal: 0,
      discountAmount: 0,
      vatAmount: 0,
      total: 0,
    });
  });

  it('reste exact sur de très gros montants', () => {
    const preview = previewDocument([{ quantity: 1000, unitPrice: 9_000_000, discount: null, vatRate: 20 }], {
      type: 'PERCENT',
      value: 3,
    });
    expect(preview).toMatchObject({ subtotal: 9_000_000_000, discountAmount: 270_000_000 });
    expect(preview.vatAmount).toBe(1_746_000_000);
  });
});
