import type { TFunction } from 'i18next';
import type { z } from 'zod';
import { emptyToNull } from '@/shared/lib/validation';
import type { CreateSupplierInput } from '../api/types';
import { createSupplierSchema } from './supplier-schema';

/** Création sans quitter le document : raison sociale, téléphone et ville (mêmes règles que la fiche). */
export function createQuickSupplierSchema(t: TFunction<'purchases'>) {
  return createSupplierSchema(t).pick({ name: true, phone: true, city: true });
}

export type QuickSupplierValues = z.infer<ReturnType<typeof createQuickSupplierSchema>>;

export const EMPTY_QUICK_SUPPLIER: QuickSupplierValues = { name: '', phone: '', city: '' };

/** Champs de la création rapide qui peuvent recevoir une erreur 422 de l'API. */
export const QUICK_SUPPLIER_FIELDS = ['name', 'phone', 'city'] as const;

/** Le reste (pays, condition de paiement…) prend les valeurs par défaut de l'API. */
export function toQuickSupplierPayload(
  values: QuickSupplierValues,
  confirmDuplicate: boolean,
): CreateSupplierInput {
  return {
    name: values.name.trim(),
    phone: emptyToNull(values.phone.trim()),
    city: emptyToNull(values.city.trim()),
    confirmDuplicate,
  };
}
