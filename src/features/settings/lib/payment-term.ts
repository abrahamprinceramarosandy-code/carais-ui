import type { PaymentTerm } from '../api/types';

/** Échéance d'une condition, dans les mots du commerçant (« Le client paie sous 30 jours »). */
export type PaymentTermRule =
  | { kind: 'immediate' }
  | { kind: 'endOfMonth' }
  | { kind: 'days'; days: number }
  | { kind: 'daysEndOfMonth'; days: number };

export function paymentTermRule({
  days,
  endOfMonth,
}: Pick<PaymentTerm, 'days' | 'endOfMonth'>): PaymentTermRule {
  if (days <= 0) return endOfMonth ? { kind: 'endOfMonth' } : { kind: 'immediate' };
  return endOfMonth ? { kind: 'daysEndOfMonth', days } : { kind: 'days', days };
}

export const PAYMENT_TERM_DAYS_MAX = 365;
export const PAYMENT_TERM_LABEL_MAX = 60;

/** Ordre d'affichage : la condition par défaut, puis les actives par délai croissant, puis les désactivées. */
export function sortPaymentTerms(terms: readonly PaymentTerm[]): PaymentTerm[] {
  return [...terms].sort(
    (a, b) =>
      Number(b.isDefault) - Number(a.isDefault) ||
      Number(b.isActive) - Number(a.isActive) ||
      a.days - b.days ||
      Number(a.endOfMonth) - Number(b.endOfMonth) ||
      a.label.localeCompare(b.label, 'fr'),
  );
}
