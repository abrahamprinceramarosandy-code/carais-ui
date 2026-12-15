import type { TFunction } from 'i18next';
import { z } from 'zod';
import type {
  CreateCollectionActionInput,
  CreatePaymentPromiseInput,
  ReminderChannel,
  SendReminderInput,
} from '../api/types';

type T = TFunction<'collections'>;

/** Prochaine action facultative : pas dans le passé (règle de l'API). */
function nextActionRules(t: T, today: string) {
  return {
    nextActionDate: z
      .string()
      .refine((value) => value === '' || value >= today, { message: t('validation.nextActionPast') }),
    nextActionNote: z.string().trim(),
  };
}

// --- Relance -----------------------------------------------------------------------------------

export interface ReminderFormValues {
  templateId: string;
  /** Message prérempli par l'API, modifiable. */
  message: string;
  nextActionDate: string;
  nextActionNote: string;
}

export function createReminderSchema(t: T, today: string) {
  return z.object({
    templateId: z.string(),
    message: z.string().trim().min(1, t('validation.messageRequired')),
    ...nextActionRules(t, today),
  });
}

export function toReminderPayload(values: ReminderFormValues, channel: ReminderChannel): SendReminderInput {
  return {
    channel,
    message: values.message,
    ...(values.templateId ? { templateId: values.templateId } : {}),
    ...(values.nextActionDate
      ? { nextActionDate: values.nextActionDate, nextActionNote: values.nextActionNote || null }
      : {}),
  };
}

// --- Promesse de paiement ------------------------------------------------------------------------

export interface PromiseFormValues {
  promisedDate: string;
  /** Entier en plus petite unité ; null = vide. */
  amount: number | null;
  /** '' = toutes les factures du client. */
  invoiceId: string;
  comment: string;
}

/**
 * @param maxAmount reste à payer de la facture choisie, ou du client (l'API refuse au-delà)
 * @param formatAmount montant affiché dans le message (« 45 000 Ar »)
 */
export function createPromiseSchema(
  t: T,
  today: string,
  maxAmount: number,
  formatAmount: (value: number) => string,
) {
  return z
    .object({
      promisedDate: z.string().min(1, t('validation.dateRequired')),
      amount: z.number().int().nullable(),
      invoiceId: z.string(),
      comment: z.string().trim(),
    })
    .superRefine((value, ctx) => {
      if (value.promisedDate !== '' && value.promisedDate < today) {
        ctx.addIssue({ code: 'custom', path: ['promisedDate'], message: t('validation.promisePast') });
      }
      if (value.amount === null || value.amount <= 0) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: t('validation.amountRequired') });
      } else if (value.amount > maxAmount) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: t('validation.amountAbove', { amount: formatAmount(maxAmount) }),
        });
      }
    });
}

export function toPromisePayload(values: PromiseFormValues): CreatePaymentPromiseInput {
  return {
    promisedDate: values.promisedDate,
    amount: values.amount ?? 0,
    ...(values.invoiceId ? { invoiceId: values.invoiceId } : {}),
    comment: values.comment || null,
  };
}

// --- Appel ou note -------------------------------------------------------------------------------

export interface ActionFormValues {
  type: 'CALL' | 'NOTE';
  message: string;
  nextActionDate: string;
  nextActionNote: string;
}

export function createActionSchema(t: T, today: string) {
  return z.object({
    type: z.enum(['CALL', 'NOTE']),
    message: z.string().trim().min(1, t('validation.reportRequired')),
    ...nextActionRules(t, today),
  });
}

export function toActionPayload(values: ActionFormValues): CreateCollectionActionInput {
  return {
    type: values.type,
    message: values.message,
    ...(values.nextActionDate
      ? { nextActionDate: values.nextActionDate, nextActionNote: values.nextActionNote || null }
      : {}),
  };
}
