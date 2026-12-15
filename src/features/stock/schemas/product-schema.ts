import type { TFunction } from 'i18next';
import { z } from 'zod';
import { parseQuantityInput } from '@/shared/lib/quantity-input';
import type { CreateProductInput, Product, UpdateProductInput } from '../api/types';
import { parsePercent, percentToInput } from '@/shared/lib/percent-input';

type T = TFunction<'stock'>;
// Espace par défaut (« common ») : messages partagés, comme les quantités entières
type TCommon = TFunction;

/** Unité de la liste des paramètres : `allowDecimals` false = quantités entières seulement. */
export interface UnitOption {
  id: string;
  name: string;
  allowDecimals: boolean;
}

const isQuantityOrEmpty = (value: string) => parseQuantityInput(value).ok;

function isVatOrEmpty(value: string): boolean {
  return parsePercent(value) !== undefined;
}

export function createProductSchema(t: T, tc: TCommon, units: readonly UnitOption[]) {
  return (
    z
      .object({
        reference: z.string().trim().min(1, t('validation.referenceRequired')).max(50),
        name: z.string().trim().min(1, t('validation.nameRequired')).max(160),
        barcode: z.string().trim().max(64),
        description: z.string().trim(),
        categoryId: z.string(),
        unitId: z.string().min(1, t('validation.unitRequired')),
        purchasePrice: z.number().int().nonnegative().nullable(),
        salePrice: z.number().int().nonnegative().nullable(),
        vatRate: z.string().refine(isVatOrEmpty, t('validation.vatInvalid')),
        alertThreshold: z.string().refine(isQuantityOrEmpty, t('validation.quantityInvalid')),
        initialStock: z.string().refine(isQuantityOrEmpty, t('validation.quantityInvalid')),
      })
      // Seuil et stock de départ suivent l'unité choisie (pièce : entiers seulement, refusés en 422 sinon)
      .superRefine((values, ctx) => {
        const unit = units.find((item) => item.id === values.unitId);
        if (!unit || unit.allowDecimals) return;
        for (const field of ['alertThreshold', 'initialStock'] as const) {
          const parsed = parseQuantityInput(values[field], false);
          if (!parsed.ok && parsed.reason === 'decimals') {
            ctx.addIssue({
              code: 'custom',
              path: [field],
              message: tc('quantity.integerOnly', { unit: unit.name }),
            });
          }
        }
      })
  );
}

export type ProductFormValues = z.infer<ReturnType<typeof createProductSchema>>;

export const EMPTY_PRODUCT: ProductFormValues = {
  reference: '',
  name: '',
  barcode: '',
  description: '',
  categoryId: '',
  unitId: '',
  purchasePrice: null,
  salePrice: null,
  vatRate: '',
  alertThreshold: '',
  initialStock: '',
};

export const PRODUCT_FORM_FIELDS = [
  'reference',
  'name',
  'barcode',
  'description',
  'categoryId',
  'unitId',
  'purchasePrice',
  'salePrice',
  'vatRate',
  'alertThreshold',
  'initialStock',
] as const satisfies readonly (keyof ProductFormValues)[];

/** Prix que le rôle peut voir, donc envoyer : un prix masqué n'est jamais écrasé. */
export interface PriceAccess {
  canSeeSalePrice: boolean;
  canSeePurchasePrice: boolean;
}

const orNull = (value: string) => (value === '' ? null : value);
const quantity = (value: string) => {
  const parsed = parseQuantityInput(value);
  return parsed.ok ? parsed.value : null;
};
const vat = (value: string) => {
  const cleaned = value.trim().replace(',', '.');
  return cleaned === '' ? null : Number(cleaned);
};

export function productToFormValues(product: Product): ProductFormValues {
  return {
    reference: product.reference,
    name: product.name,
    barcode: product.barcode ?? '',
    description: product.description ?? '',
    categoryId: product.category?.id ?? '',
    unitId: product.unit.id,
    purchasePrice: product.purchasePrice ?? null,
    salePrice: product.salePrice ?? null,
    vatRate: product.vatRate == null ? '' : percentToInput(product.vatRate),
    alertThreshold: String(product.alertThreshold).replace('.', ','),
    initialStock: '',
  };
}

function common(values: ProductFormValues, access: PriceAccess, vatSubject: boolean) {
  const payload: UpdateProductInput = {
    reference: values.reference,
    name: values.name,
    barcode: orNull(values.barcode),
    description: orNull(values.description),
    categoryId: orNull(values.categoryId),
    unitId: values.unitId,
    alertThreshold: quantity(values.alertThreshold) ?? 0,
  };
  if (vatSubject) payload.vatRate = vat(values.vatRate);
  // Prix vide = 0 (ce que l'API enregistre pour un prix absent) ; jamais null : l'API répond 500.
  if (access.canSeePurchasePrice) payload.purchasePrice = values.purchasePrice ?? 0;
  if (access.canSeeSalePrice) payload.salePrice = values.salePrice ?? 0;
  return payload;
}

export function toCreateProductPayload(
  values: ProductFormValues,
  access: PriceAccess,
  vatSubject: boolean,
): CreateProductInput {
  const initialStock = quantity(values.initialStock);
  return {
    ...common(values, access, vatSubject),
    reference: values.reference,
    name: values.name,
    unitId: values.unitId,
    ...(initialStock ? { initialStock } : {}),
  };
}

export function toUpdateProductPayload(
  values: ProductFormValues,
  access: PriceAccess,
  vatSubject: boolean,
): UpdateProductInput {
  return common(values, access, vatSubject);
}
