import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  createPaymentSchema,
  type PaymentFormValues,
  referenceRequired,
  toPaymentPayload,
} from './payment-schema';

const t = ((key: string) => key) as unknown as TFunction<'sales'>;
const schema = createPaymentSchema(t, 69500, '2026-10-20', (value) => `${String(value)} Ar`);
const values = (overrides: Partial<PaymentFormValues> = {}): PaymentFormValues => ({
  amount: 30000,
  method: 'CASH',
  reference: '',
  paymentDate: '2026-10-20',
  note: '',
  ...overrides,
});
const issues = (form: PaymentFormValues) =>
  schema.safeParse(form).error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

describe('createPaymentSchema', () => {
  it('accepte un paiement partiel en espèces', () => {
    expect(issues(values())).toEqual([]);
  });

  it('refuse un montant vide, nul ou supérieur au reste à payer', () => {
    expect(issues(values({ amount: null }))).toEqual(['amount:payments.record.validation.amount']);
    expect(issues(values({ amount: 0 }))).toEqual(['amount:payments.record.validation.amount']);
    expect(issues(values({ amount: 69501 }))).toEqual(['amount:payments.record.validation.amountAbove']);
    expect(issues(values({ amount: 69500 }))).toEqual([]);
  });

  it('exige la référence pour le mobile money et le chèque (règle de l’API)', () => {
    expect(issues(values({ method: 'MVOLA' }))).toEqual(['reference:payments.record.validation.reference']);
    expect(issues(values({ method: 'CHEQUE', reference: '  ' }))).toEqual([
      'reference:payments.record.validation.reference',
    ]);
    expect(issues(values({ method: 'BANK_TRANSFER' }))).toEqual([]);
  });

  it('refuse une date future', () => {
    expect(issues(values({ paymentDate: '2026-10-21' }))).toEqual([
      'paymentDate:payments.record.validation.dateFuture',
    ]);
  });
});

describe('referenceRequired', () => {
  it.each([
    ['CASH', false],
    ['MVOLA', true],
    ['ORANGE_MONEY', true],
    ['AIRTEL_MONEY', true],
    ['BANK_TRANSFER', false],
    ['CHEQUE', true],
    ['OTHER', false],
  ] as const)('%s → %s', (method, required) => {
    expect(referenceRequired(method)).toBe(required);
  });
});

describe('toPaymentPayload', () => {
  it('référence et note vides → null', () => {
    expect(toPaymentPayload(values({ method: 'MVOLA', reference: 'MV123' }))).toEqual({
      amount: 30000,
      method: 'MVOLA',
      paymentDate: '2026-10-20',
      reference: 'MV123',
      note: null,
    });
    expect(toPaymentPayload(values())).toMatchObject({ reference: null });
  });
});
