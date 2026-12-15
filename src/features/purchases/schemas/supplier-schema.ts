import type { TFunction } from 'i18next';
import { z } from 'zod';
import { formatPhone } from '@/shared/lib/format/phone';
import { emptyToNull, isEmailOrEmpty, isPlausiblePhone } from '@/shared/lib/validation';
import type { CreateSupplierInput, SupplierDetail, UpdateSupplierInput } from '../api/types';

type T = TFunction<'purchases'>;

/** Fiche fournisseur : seule la raison sociale est obligatoire. */
export function createSupplierSchema(t: T) {
  return z.object({
    name: z.string().trim().min(1, t('suppliers.validation.nameRequired')),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || isPlausiblePhone(value), t('suppliers.validation.phoneFormat')),
    email: z.string().trim().refine(isEmailOrEmpty, t('suppliers.validation.emailFormat')),
    address: z.string().trim(),
    city: z.string().trim(),
    nif: z.string().trim(),
    stat: z.string().trim(),
    paymentTermId: z.string(),
    notes: z.string().trim(),
  });
}

export type SupplierFormValues = z.infer<ReturnType<typeof createSupplierSchema>>;

export const EMPTY_SUPPLIER: SupplierFormValues = {
  name: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  nif: '',
  stat: '',
  paymentTermId: '',
  notes: '',
};

export const SUPPLIER_FORM_FIELDS = [
  'name',
  'phone',
  'email',
  'address',
  'city',
  'nif',
  'stat',
  'paymentTermId',
  'notes',
] as const satisfies readonly (keyof SupplierFormValues)[];

export function supplierToFormValues(supplier: SupplierDetail): SupplierFormValues {
  return {
    name: supplier.name,
    phone: supplier.phone ? formatPhone(supplier.phone, ' ') : '',
    email: supplier.email ?? '',
    address: supplier.address ?? '',
    city: supplier.city ?? '',
    nif: supplier.nif ?? '',
    stat: supplier.stat ?? '',
    paymentTermId: supplier.paymentTerm?.id ?? '',
    notes: supplier.notes ?? '',
  };
}

/** Un champ vide est envoyé à null : effacé en modification, absent en création. */
export function toSupplierPayload(values: SupplierFormValues): CreateSupplierInput & UpdateSupplierInput {
  return {
    name: values.name,
    phone: emptyToNull(values.phone),
    email: emptyToNull(values.email),
    address: emptyToNull(values.address),
    city: emptyToNull(values.city),
    nif: emptyToNull(values.nif),
    stat: emptyToNull(values.stat),
    paymentTermId: emptyToNull(values.paymentTermId),
    notes: emptyToNull(values.notes),
  };
}
