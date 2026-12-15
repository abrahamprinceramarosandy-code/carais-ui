import type { TFunction } from 'i18next';
import { z } from 'zod';
import { emptyToNull, isPlausiblePhone } from '@/shared/lib/validation';
import type { CreateCustomerInput, CustomerType } from '../api/types';

export interface QuickCustomerValues {
  type: CustomerType;
  name: string;
  phone: string;
  city: string;
}

export const EMPTY_QUICK_CUSTOMER: QuickCustomerValues = { type: 'COMPANY', name: '', phone: '', city: '' };

/** Champs de la création rapide qui peuvent recevoir une erreur 422 de l'API. */
export const QUICK_CUSTOMER_FIELDS = ['name', 'phone', 'city'] as const;

export function createQuickCustomerSchema(t: TFunction<'sales'>) {
  return z.object({
    type: z.enum(['COMPANY', 'INDIVIDUAL']),
    name: z.string().trim().min(1, t('quickCustomer.validation.nameRequired')),
    phone: z
      .string()
      .trim()
      .min(1, t('quickCustomer.validation.phoneRequired'))
      .refine((value) => value === '' || isPlausiblePhone(value), t('quickCustomer.validation.phoneFormat')),
    city: z.string().trim(),
  });
}

/** Le reste (commercial, condition de paiement) prend les valeurs par défaut de l'API. */
export function toQuickCustomerPayload(
  values: QuickCustomerValues,
  confirmDuplicate: boolean,
): CreateCustomerInput {
  return {
    type: values.type,
    name: values.name.trim(),
    phone: values.phone.trim(),
    city: emptyToNull(values.city.trim()),
    confirmDuplicate,
  };
}
