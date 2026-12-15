import type { TFunction } from 'i18next';
import { z } from 'zod';
import { formatPhone } from '@/shared/lib/format/phone';
import { isEmailOrEmpty, isPlausiblePhone } from '@/shared/lib/validation';
import type { CreateCustomerInput, CustomerDetail, UpdateCustomerInput } from '../api/types';

type T = TFunction<'customers'>;

const CUSTOMER_TYPES = ['COMPANY', 'INDIVIDUAL'] as const;

export function createCustomerSchema(t: T) {
  return z.object({
    type: z.enum(CUSTOMER_TYPES),
    name: z.string().trim().min(1, t('validation.nameRequired')),
    phone: z
      .string()
      .trim()
      .min(1, t('validation.phoneRequired'))
      .refine(isPlausiblePhone, t('validation.phoneFormat')),
    email: z.string().trim().refine(isEmailOrEmpty, t('validation.emailFormat')),
    address: z.string().trim(),
    city: z.string().trim(),
    nif: z.string().trim(),
    stat: z.string().trim(),
    salesRepId: z.string(),
    paymentTermId: z.string(),
    creditLimit: z.number().int().nonnegative().nullable(),
    notes: z.string().trim(),
  });
}

export type CustomerFormValues = z.infer<ReturnType<typeof createCustomerSchema>>;

export const EMPTY_CUSTOMER: CustomerFormValues = {
  type: 'COMPANY',
  name: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  nif: '',
  stat: '',
  salesRepId: '',
  paymentTermId: '',
  creditLimit: null,
  notes: '',
};

export function customerToFormValues(customer: CustomerDetail): CustomerFormValues {
  return {
    type: customer.type,
    name: customer.name,
    phone: formatPhone(customer.phone, ' '),
    email: customer.email ?? '',
    address: customer.address ?? '',
    city: customer.city ?? '',
    nif: customer.nif ?? '',
    stat: customer.stat ?? '',
    salesRepId: customer.salesRep?.id ?? '',
    paymentTermId: customer.paymentTerm?.id ?? '',
    creditLimit: customer.creditLimit ?? null,
    notes: customer.notes ?? '',
  };
}

const orNull = (value: string) => (value === '' ? null : value);

/**
 * Création : un commercial ou une condition laissés vides ne sont pas envoyés
 * (l'API applique ses valeurs par défaut : le créateur, la condition « par défaut »).
 */
export function toCreatePayload(values: CustomerFormValues): CreateCustomerInput {
  const payload: CreateCustomerInput = {
    type: values.type,
    name: values.name,
    phone: values.phone,
    email: orNull(values.email),
    address: orNull(values.address),
    city: orNull(values.city),
    nif: orNull(values.nif),
    stat: orNull(values.stat),
    creditLimit: values.creditLimit,
    notes: orNull(values.notes),
  };
  if (values.salesRepId) payload.salesRepId = values.salesRepId;
  if (values.paymentTermId) payload.paymentTermId = values.paymentTermId;
  return payload;
}

/**
 * Modification : un champ vidé est envoyé à null (effacé côté API). `salesRepLocked` : le commercial ne change pas
 * le commercial responsable (champ en lecture seule), il n'est donc pas envoyé.
 */
export function toUpdatePayload(
  values: CustomerFormValues,
  { salesRepLocked = false }: { salesRepLocked?: boolean } = {},
): UpdateCustomerInput {
  const payload: UpdateCustomerInput = {
    type: values.type,
    name: values.name,
    phone: values.phone,
    email: orNull(values.email),
    address: orNull(values.address),
    city: orNull(values.city),
    nif: orNull(values.nif),
    stat: orNull(values.stat),
    paymentTermId: orNull(values.paymentTermId),
    creditLimit: values.creditLimit,
    notes: orNull(values.notes),
  };
  if (!salesRepLocked) payload.salesRepId = orNull(values.salesRepId);
  return payload;
}

export const CUSTOMER_FORM_FIELDS = [
  'type',
  'name',
  'phone',
  'email',
  'address',
  'city',
  'nif',
  'stat',
  'salesRepId',
  'paymentTermId',
  'creditLimit',
  'notes',
] as const satisfies readonly (keyof CustomerFormValues)[];
