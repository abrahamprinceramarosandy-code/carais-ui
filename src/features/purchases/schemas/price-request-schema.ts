import type { TFunction } from 'i18next';
import { z } from 'zod';
import { apiDateToIso } from '@/shared/lib/format/date';
import { emptyToNull } from '@/shared/lib/validation';
import { integerUnitError, parseQuantityInput, type QuantityUnitRule } from '@/shared/lib/quantity-input';
import type { CreatePriceRequestInput, PriceRequestDetail, ProductOption } from '../api/types';

type T = TFunction<'purchases'>;

/** Produit demandé ; nom, référence et unité servent à l'affichage (seuls productId et quantité partent). */
export interface PriceRequestLineValues {
  productId: string;
  name: string;
  reference: string;
  unit: string;
  quantity: string;
}

export interface SupplierChoice {
  id: string;
  name: string;
}

export interface PriceRequestFormValues {
  lines: PriceRequestLineValues[];
  suppliers: SupplierChoice[];
  responseDeadline: string;
  notes: string;
}

export const EMPTY_PRICE_REQUEST: PriceRequestFormValues = {
  lines: [],
  suppliers: [],
  responseDeadline: '',
  notes: '',
};

export const quantityText = (value: number) => String(value).replace('.', ',');

export function productToRequestLine(product: ProductOption, quantity = 1): PriceRequestLineValues {
  return {
    productId: product.id,
    name: product.name,
    reference: product.reference,
    unit: product.unit.name,
    quantity: quantityText(quantity),
  };
}

/** `units` : unités par nom (pièce, sac : entiers seulement, 422 de l'API sinon). */
export function createPriceRequestSchema(t: T, today: string, units?: QuantityUnitRule) {
  return z.object({
    lines: z
      .array(
        z
          .object({
            productId: z.string(),
            name: z.string(),
            reference: z.string(),
            unit: z.string(),
            quantity: z.string().refine((text) => {
              const parsed = parseQuantityInput(text);
              return parsed.ok && parsed.value !== null && parsed.value > 0;
            }, t('priceRequests.validation.quantity')),
          })
          .superRefine((line, ctx) => {
            const message = integerUnitError(line.quantity, line.unit, units);
            if (message) ctx.addIssue({ code: 'custom', path: ['quantity'], message });
          }),
      )
      .min(1, t('priceRequests.validation.linesRequired')),
    suppliers: z
      .array(z.object({ id: z.string(), name: z.string() }))
      .min(1, t('priceRequests.validation.suppliersRequired')),
    responseDeadline: z
      .string()
      .refine((value) => value === '' || value >= today, t('priceRequests.validation.deadlinePast')),
    notes: z.string().trim(),
  });
}

const quantityOf = (text: string) => {
  const parsed = parseQuantityInput(text);
  return parsed.ok && parsed.value !== null ? parsed.value : 0;
};

/** Création et modification d'un brouillon : la liste complète des lignes et des fournisseurs part. */
export function toPriceRequestPayload(values: PriceRequestFormValues): CreatePriceRequestInput {
  return {
    lines: values.lines.map((line) => ({ productId: line.productId, quantity: quantityOf(line.quantity) })),
    supplierIds: values.suppliers.map((supplier) => supplier.id),
    responseDeadline: emptyToNull(values.responseDeadline),
    notes: emptyToNull(values.notes),
  };
}

export function priceRequestToFormValues(request: PriceRequestDetail): PriceRequestFormValues {
  return {
    lines: request.lines.map((line) => ({
      productId: line.product.id,
      name: line.product.name,
      reference: line.product.reference,
      unit: line.product.unit,
      quantity: quantityText(line.quantity),
    })),
    suppliers: request.suppliers.map(({ supplier }) => ({ id: supplier.id, name: supplier.name })),
    responseDeadline: request.responseDeadline ? apiDateToIso(request.responseDeadline) : '',
    notes: request.notes ?? '',
  };
}
