import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { CreatePaymentTermInput, PaymentTerm } from '../api/types';
import { PAYMENT_TERM_DAYS_MAX, PAYMENT_TERM_LABEL_MAX } from '../lib/payment-term';

type T = TFunction<'settings'>;

export function createPaymentTermSchema(t: T) {
  return z.object({
    label: z
      .string()
      .trim()
      .min(1, t('validation.labelRequired'))
      .max(PAYMENT_TERM_LABEL_MAX, t('validation.labelMax')),
    // Champ numérique lu avec valueAsNumber : une saisie vide donne NaN
    days: z
      .number({ error: t('validation.daysFormat') })
      .int(t('validation.daysFormat'))
      .min(0, t('validation.daysFormat'))
      .max(PAYMENT_TERM_DAYS_MAX, t('validation.daysFormat')),
    endOfMonth: z.boolean(),
    isDefault: z.boolean(),
  });
}

export type PaymentTermFormValues = z.infer<ReturnType<typeof createPaymentTermSchema>>;

export const EMPTY_PAYMENT_TERM: PaymentTermFormValues = {
  label: '',
  days: 30,
  endOfMonth: false,
  isDefault: false,
};

export function paymentTermToFormValues(term: PaymentTerm): PaymentTermFormValues {
  return { label: term.label, days: term.days, endOfMonth: term.endOfMonth, isDefault: term.isDefault };
}

/** Même corps pour la création et la modification (endOfMonth et isDefault toujours envoyés). */
export function toPaymentTermPayload(values: PaymentTermFormValues): CreatePaymentTermInput {
  return {
    label: values.label,
    days: values.days,
    endOfMonth: values.endOfMonth,
    isDefault: values.isDefault,
  };
}

export const PAYMENT_TERM_FIELDS = [
  'label',
  'days',
  'endOfMonth',
  'isDefault',
] as const satisfies readonly (keyof PaymentTermFormValues)[];
