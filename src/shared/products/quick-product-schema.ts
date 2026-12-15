import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { components } from '@/shared/api/schema';

export type QuickProductInput = components['schemas']['CreateProductDto'];

export function createQuickProductSchema(t: TFunction) {
  return z.object({
    name: z.string().trim().min(1, t('quickProduct.validation.nameRequired')).max(160),
    reference: z.string().trim().min(1, t('quickProduct.validation.referenceRequired')).max(50),
    unitId: z.string().min(1, t('quickProduct.validation.unitRequired')),
    salePrice: z.number().int().nonnegative().nullable(),
    purchasePrice: z.number().int().nonnegative().nullable(),
  });
}

export type QuickProductValues = z.infer<ReturnType<typeof createQuickProductSchema>>;

export const EMPTY_QUICK_PRODUCT: QuickProductValues = {
  name: '',
  reference: '',
  unitId: '',
  salePrice: null,
  purchasePrice: null,
};

/** Champs de la création rapide qui peuvent recevoir une erreur 422 de l'API (référence en double…). */
export const QUICK_PRODUCT_FIELDS = [
  'name',
  'reference',
  'unitId',
  'salePrice',
  'purchasePrice',
] as const satisfies readonly (keyof QuickProductValues)[];

/** Prix que le rôle voit, donc envoie (le magasinier ne voit pas le prix de vente). */
export interface QuickProductPriceAccess {
  sale: boolean;
  purchase: boolean;
}

/**
 * Le reste (catégorie, TVA = taux de l'entreprise, seuil 0, stock 0) prend les valeurs par défaut de l'API.
 * Prix vide = 0, jamais null (même règle que le formulaire produit du stock).
 */
export function toQuickProductPayload(
  values: QuickProductValues,
  access: QuickProductPriceAccess,
): QuickProductInput {
  return {
    name: values.name.trim(),
    reference: values.reference.trim(),
    unitId: values.unitId,
    ...(access.sale ? { salePrice: values.salePrice ?? 0 } : {}),
    ...(access.purchase ? { purchasePrice: values.purchasePrice ?? 0 } : {}),
  };
}
