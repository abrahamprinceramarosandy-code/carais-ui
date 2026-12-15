import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { Quote } from '../api/types';
import {
  createDocumentSchema,
  emptyDocumentValues,
  parseDiscount,
  parsePercent,
  type DocumentFormValues,
  type DocumentLineValues,
  documentFieldPath,
  quoteToFormValues,
  toCreateQuotePayload,
  toUpdateQuotePayload,
} from './document-schema';

const t = ((key: string) => key) as unknown as TFunction<'sales'>;

const productLine: DocumentLineValues = {
  productId: 'p-eau',
  description: 'Eau minérale 1,5 L',
  quantity: '5',
  unitLabel: 'Pièce',
  unitPrice: 1800,
  discountType: 'PERCENT',
  discount: '10',
  vatRate: '',
};

const values = (overrides: Partial<DocumentFormValues> = {}): DocumentFormValues => ({
  ...emptyDocumentValues('c1', '2026-10-19'),
  lines: [productLine],
  ...overrides,
});

describe('saisie des remises et taux', () => {
  it('lit un pourcentage avec virgule, refuse au-delà de 100 ou de 2 décimales', () => {
    expect(parsePercent('12,5')).toBe(12.5);
    expect(parsePercent('')).toBeNull();
    expect(parsePercent('101')).toBeUndefined();
    expect(parsePercent('1,234')).toBeUndefined();
  });

  it('lit une remise en montant avec espaces de milliers', () => {
    expect(parseDiscount('AMOUNT', '1 000', 0)).toEqual({ type: 'AMOUNT', value: 1000 });
    expect(parseDiscount('', '10', 0)).toBeNull();
    expect(parseDiscount('AMOUNT', '12,5', 0)).toBeUndefined();
  });
});

describe('createDocumentSchema', () => {
  const schema = createDocumentSchema(t, 0);
  const issues = (form: DocumentFormValues) =>
    schema.safeParse(form).error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

  it('accepte un devis complet', () => {
    expect(issues(values())).toEqual([]);
  });

  it('exige un client, au moins une ligne et une validité postérieure à la date', () => {
    expect(issues(values({ customerId: '', lines: [], deadline: '2026-10-01' }))).toEqual([
      'customerId:validation.customerRequired',
      'lines:validation.linesRequired',
      'deadline:validation.validUntilBeforeIssue',
    ]);
  });

  it('refuse une remise en montant supérieure à la ligne (l’API la ramènerait à 0 sans erreur)', () => {
    const line = { ...productLine, discountType: 'AMOUNT' as const, discount: '9 001' };
    expect(issues(values({ lines: [line] }))).toEqual(['lines.0.discount:validation.discountAboveLine']);
  });

  it('exige description et prix pour une ligne libre', () => {
    const free: DocumentLineValues = { ...productLine, productId: null, description: '', unitPrice: null };
    expect(issues(values({ lines: [free] }))).toEqual([
      'lines.0.description:validation.descriptionRequired',
      'lines.0.unitPrice:validation.unitPriceRequired',
    ]);
  });

  it('exige une désignation aussi sur une ligne produit (l’API la refuse vide)', () => {
    expect(issues(values({ lines: [{ ...productLine, description: '  ' }] }))).toEqual([
      'lines.0.description:validation.descriptionRequired',
    ]);
  });

  it('refuse une remise globale en montant supérieure au sous-total (lignes remisées)', () => {
    // 5 × 1 800 = 9 000, remise de ligne 10 % → sous-total 8 100
    expect(issues(values({ discountType: 'AMOUNT', discount: '8 101' }))).toEqual([
      'discount:validation.discountAboveSubtotal',
    ]);
    expect(issues(values({ discountType: 'AMOUNT', discount: '8 100' }))).toEqual([]);
  });

  it('refuse une quantité nulle ou à plus de 3 décimales', () => {
    expect(issues(values({ lines: [{ ...productLine, quantity: '0' }] }))).toEqual([
      'lines.0.quantity:validation.quantity',
    ]);
    expect(issues(values({ lines: [{ ...productLine, quantity: '1,2345' }] }))).toEqual([
      'lines.0.quantity:validation.quantity',
    ]);
  });
});

describe('conversion vers l’API', () => {
  it('envoie les nombres attendus et laisse les défauts à l’API', () => {
    const payload = toCreateQuotePayload(
      values({
        discountType: 'PERCENT',
        discount: '5',
        lines: [
          productLine,
          {
            ...productLine,
            productId: null,
            description: 'Transport',
            quantity: '1',
            unitLabel: '',
            unitPrice: 5000,
            discountType: '',
            discount: '',
          },
        ],
      }),
      0,
    );
    expect(payload).toEqual({
      customerId: 'c1',
      issueDate: '2026-10-19',
      validUntil: '2026-11-18',
      customerReference: null,
      discountType: 'PERCENT',
      discountValue: 5,
      notes: null,
      terms: null,
      lines: [
        {
          productId: 'p-eau',
          description: 'Eau minérale 1,5 L',
          quantity: 5,
          unitLabel: 'Pièce',
          unitPrice: 1800,
          discountType: 'PERCENT',
          discountValue: 10,
        },
        {
          description: 'Transport',
          quantity: 1,
          unitLabel: null,
          unitPrice: 5000,
          discountType: null,
          discountValue: null,
        },
      ],
    });
  });

  it('en modification, un commercial retiré part à null', () => {
    expect(toUpdateQuotePayload(values(), 0)).toMatchObject({ salesRepId: null });
    expect(toCreateQuotePayload(values(), 0)).not.toHaveProperty('salesRepId');
  });

  it('reprend un devis de l’API dans le formulaire (dates calendaires, quantités et remises en texte)', () => {
    const quote = {
      customer: { id: 'c1', name: 'Client' },
      issueDate: '2026-10-19T00:00:00.000Z',
      validUntil: '2026-11-18T00:00:00.000Z',
      salesRep: null,
      customerReference: null,
      discountType: 'AMOUNT',
      discountValue: 7777,
      notes: null,
      terms: null,
      lines: [
        {
          productId: 'p1',
          description: 'Ciment',
          quantity: 2.5,
          unitLabel: 'Sac',
          unitPrice: 36000,
          discountType: 'PERCENT',
          discountValue: 12.5,
          vatRate: 20,
        },
      ],
    } as unknown as Quote;
    const form = quoteToFormValues(quote, 0, true);
    expect(form).toMatchObject({ issueDate: '2026-10-19', deadline: '2026-11-18', discount: '7 777' });
    expect(form.lines[0]).toMatchObject({ quantity: '2,5', discount: '12,5', vatRate: '20' });
    expect(quoteToFormValues(quote, 0, false).lines[0]?.vatRate).toBe('');
  });
});

describe('documentFieldPath (erreurs 422)', () => {
  it.each([
    ['customerId', 'customerId'],
    ['validUntil', 'deadline'],
    ['dueDate', 'deadline'],
    ['orderDate', 'issueDate'],
    ['discountValue', 'discount'],
    ['lines.2.quantity', 'lines.2.quantity'],
    ['lines.0.discountValue', 'lines.0.discount'],
    ['lines.1.productId', 'lines.1.description'],
    ['lines.0.inconnu', null],
    ['status', null],
  ])('%s → %s', (field, path) => {
    expect(documentFieldPath(field)).toBe(path);
  });
});
