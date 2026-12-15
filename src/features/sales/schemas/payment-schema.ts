import type { TFunction } from 'i18next';
import type { Path, UseFormSetError } from 'react-hook-form';
import { z } from 'zod';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { PAYMENT_METHODS } from '@/shared/lib/payment-methods';
import type { CreatePaymentInput, PaymentMethod } from '../api/types';

type T = TFunction<'sales'>;

const MOBILE_MONEY: readonly PaymentMethod[] = ['MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY'];

/** Référence obligatoire pour le mobile money (n° de transaction) et le chèque (n° du chèque), comme l'API. */
export function referenceRequired(method: PaymentMethod): boolean {
  return MOBILE_MONEY.includes(method) || method === 'CHEQUE';
}

export function isMobileMoney(method: PaymentMethod): boolean {
  return MOBILE_MONEY.includes(method);
}

export interface PaymentFormValues {
  /** Entier en plus petite unité ; null = vide. */
  amount: number | null;
  method: PaymentMethod;
  reference: string;
  /** « AAAA-MM-JJ » */
  paymentDate: string;
  note: string;
}

/**
 * @param balanceDue reste à payer de la facture (l'API refuse au-delà)
 * @param today date du jour : un paiement ne peut pas être daté dans le futur
 * @param formatAmount montant affiché dans le message d'erreur (« 69 500 Ar »)
 */
export function createPaymentSchema(
  t: T,
  balanceDue: number,
  today: string,
  formatAmount: (value: number) => string,
) {
  return z
    .object({
      amount: z.number().int().nullable(),
      method: z.enum(PAYMENT_METHODS),
      reference: z.string().trim(),
      paymentDate: z.string().min(1, t('validation.dateRequired')),
      note: z.string().trim(),
    })
    .superRefine((value, ctx) => {
      if (value.amount === null || value.amount <= 0) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: t('payments.record.validation.amount') });
      } else if (value.amount > balanceDue) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: t('payments.record.validation.amountAbove', { amount: formatAmount(balanceDue) }),
        });
      }
      if (referenceRequired(value.method) && value.reference === '') {
        ctx.addIssue({
          code: 'custom',
          path: ['reference'],
          message: t('payments.record.validation.reference'),
        });
      }
      if (value.paymentDate > today) {
        ctx.addIssue({
          code: 'custom',
          path: ['paymentDate'],
          message: t('payments.record.validation.dateFuture'),
        });
      }
    });
}

export function toPaymentPayload(values: PaymentFormValues): CreatePaymentInput {
  return {
    amount: values.amount ?? 0,
    method: values.method,
    paymentDate: values.paymentDate,
    reference: values.reference || null,
    note: values.note || null,
  };
}

const FIELDS = [
  'amount',
  'method',
  'reference',
  'paymentDate',
  'note',
] as const satisfies readonly Path<PaymentFormValues>[];

/** 422 de l'API (référence déjà utilisée, montant au-delà du reste…) → champs du formulaire. */
export function applyPaymentFieldErrors(
  error: unknown,
  setError: UseFormSetError<PaymentFormValues>,
): boolean {
  return applyFieldErrors(error, setError, FIELDS);
}
