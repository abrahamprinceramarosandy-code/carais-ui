import { describe, expect, it } from 'vitest';
import type { PaymentTerm } from '../api/types';
import { paymentTermRule, sortPaymentTerms } from './payment-term';

const term = (overrides: Partial<PaymentTerm>): PaymentTerm => ({
  id: overrides.label ?? 'x',
  label: 'x',
  days: 0,
  endOfMonth: false,
  isDefault: false,
  isActive: true,
  ...overrides,
});

describe('paymentTermRule', () => {
  it('0 jour = paiement immédiat', () => {
    expect(paymentTermRule({ days: 0, endOfMonth: false })).toEqual({ kind: 'immediate' });
  });

  it('0 jour + fin de mois = fin du mois en cours', () => {
    expect(paymentTermRule({ days: 0, endOfMonth: true })).toEqual({ kind: 'endOfMonth' });
  });

  it('N jours, avec ou sans report en fin de mois', () => {
    expect(paymentTermRule({ days: 30, endOfMonth: false })).toEqual({ kind: 'days', days: 30 });
    expect(paymentTermRule({ days: 45, endOfMonth: true })).toEqual({ kind: 'daysEndOfMonth', days: 45 });
  });
});

describe('sortPaymentTerms', () => {
  it('met la condition par défaut en tête et les désactivées à la fin', () => {
    const sorted = sortPaymentTerms([
      term({ label: '60 jours', days: 60 }),
      term({ label: '45 jours', days: 45, isActive: false }),
      term({ label: 'Fin de mois', endOfMonth: true }),
      term({ label: '30 jours', days: 30, isDefault: true }),
      term({ label: 'Comptant' }),
    ]);
    expect(sorted.map((t) => t.label)).toEqual([
      '30 jours',
      'Comptant',
      'Fin de mois',
      '60 jours',
      '45 jours',
    ]);
  });
});
