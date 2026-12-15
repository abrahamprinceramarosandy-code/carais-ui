import type { TFunction } from 'i18next';
import type { UseFormSetError } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/shared/api/errors';
import { type DocumentPreview, previewDocument, previewLine } from '@/shared/lib/calc/document-totals';
import { type DiscountChoice, discountToInput, parseDiscount } from '@/shared/lib/discount-input';
import { apiDateToIso } from '@/shared/lib/format/date';
import { parsePercent, percentToInput } from '@/shared/lib/percent-input';
import { integerUnitError, parseQuantityInput, type QuantityUnitRule } from '@/shared/lib/quantity-input';
import { emptyToNull } from '@/shared/lib/validation';
import type {
  CreatePurchaseOrderInput,
  ProductOption,
  PurchaseOrderDetail,
  PurchaseOrderLineInput,
} from '../api/types';
import { quantityText } from './price-request-schema';

type T = TFunction<'purchases'>;

export interface PurchaseOrderLineValues {
  /** null = ligne libre (transport, frais…) : jamais reçue en stock. */
  productId: string | null;
  /** Nom du produit (affiché, non modifiable) ou désignation saisie d'une ligne libre. */
  description: string;
  /** Référence du produit ; '' pour une ligne libre. */
  reference: string;
  /** Unité du produit, ou unité saisie d'une ligne libre (facultative : « forfait »). */
  unit: string;
  quantity: string;
  /** Prix unitaire HT, plus petite unité ; prérempli avec le prix d'achat de référence. */
  unitPrice: number | null;
  discountType: DiscountChoice;
  /** « 12,5 » (%) ou « 1 000 » (montant), selon discountType. */
  discount: string;
  /** Taux en % ; vide = taux du produit, sinon de l'entreprise (règle de l'API). */
  vatRate: string;
}

export interface PurchaseOrderFormValues {
  supplierId: string;
  orderDate: string;
  expectedDate: string;
  notes: string;
  /** Remise globale sur le bon de commande. */
  discountType: DiscountChoice;
  discount: string;
  lines: PurchaseOrderLineValues[];
}

export function emptyPurchaseOrder(today: string, supplierId = ''): PurchaseOrderFormValues {
  return {
    supplierId,
    orderDate: today,
    expectedDate: '',
    notes: '',
    discountType: '',
    discount: '',
    lines: [],
  };
}

export function productToOrderLine(product: ProductOption, quantity = 1): PurchaseOrderLineValues {
  return {
    productId: product.id,
    description: product.name,
    reference: product.reference,
    unit: product.unit.name,
    quantity: quantityText(quantity),
    unitPrice: product.purchasePrice ?? null,
    discountType: '',
    discount: '',
    vatRate: product.vatRate != null ? percentToInput(product.vatRate) : '',
  };
}

/** Ligne libre vide (transport, frais de dossier…) : désignation et prix à saisir. */
export function freeOrderLine(): PurchaseOrderLineValues {
  return {
    productId: null,
    description: '',
    reference: '',
    unit: '',
    quantity: '1',
    unitPrice: null,
    discountType: '',
    discount: '',
    vatRate: '',
  };
}

const quantityOf = (text: string) => {
  const parsed = parseQuantityInput(text);
  return parsed.ok && parsed.value !== null && parsed.value > 0 ? parsed.value : null;
};

/** Sous-total HT des lignes complètes (remises de ligne déduites), pour contrôler la remise globale. */
function linesSubtotal(lines: readonly PurchaseOrderLineValues[], decimals: number): number {
  return lines.reduce((sum, line) => {
    const quantity = quantityOf(line.quantity);
    const discount = parseDiscount(line.discountType, line.discount, decimals);
    if (quantity === null || line.unitPrice === null || discount === undefined) return sum;
    return sum + previewLine({ quantity, unitPrice: line.unitPrice, discount }).subtotal;
  }, 0);
}

/**
 * `decimals` : décimales de la devise (remises en montant). `units` : unités par nom (pièce, sac : entiers
 * seulement, 422 de l'API sinon) ; une ligne libre accepte toujours la virgule.
 */
export function createPurchaseOrderSchema(t: T, decimals: number, units?: QuantityUnitRule) {
  const line = z
    .object({
      productId: z.string().nullable(),
      description: z.string().trim(),
      reference: z.string(),
      unit: z.string().trim(),
      quantity: z.string(),
      unitPrice: z.number().int().nonnegative().nullable(),
      discountType: z.enum(['', 'PERCENT', 'AMOUNT']),
      discount: z.string(),
      vatRate: z.string(),
    })
    .superRefine((value, ctx) => {
      const issue = (path: keyof PurchaseOrderLineValues, message: string) => {
        ctx.addIssue({ code: 'custom', path: [path], message });
      };
      if (value.productId === null && value.description === '') {
        issue('description', t('orders.validation.descriptionRequired'));
      }
      const quantity = quantityOf(value.quantity);
      const integerOnly = value.productId ? integerUnitError(value.quantity, value.unit, units) : null;
      if (quantity === null) issue('quantity', t('orders.validation.quantity'));
      else if (integerOnly) issue('quantity', integerOnly);
      if (value.unitPrice === null) issue('unitPrice', t('orders.validation.unitPrice'));
      const discount = parseDiscount(value.discountType, value.discount, decimals);
      if (discount === undefined) {
        issue(
          'discount',
          value.discountType === 'PERCENT' ? t('orders.validation.percent') : t('orders.validation.amount'),
        );
      } else if (discount?.type === 'AMOUNT' && quantity !== null && value.unitPrice !== null) {
        // L'API ramène une remise supérieure à la ligne à la ligne entière : on la refuse avant l'envoi
        const { gross } = previewLine({ quantity, unitPrice: value.unitPrice, discount: null });
        if (discount.value > gross) issue('discount', t('orders.validation.discountAboveLine'));
      }
      if (parsePercent(value.vatRate) === undefined) issue('vatRate', t('orders.validation.vatRate'));
    });

  return z
    .object({
      supplierId: z.string().min(1, t('orders.validation.supplierRequired')),
      orderDate: z.string().min(1, t('orders.validation.orderDateRequired')),
      expectedDate: z.string(),
      notes: z.string().trim(),
      discountType: z.enum(['', 'PERCENT', 'AMOUNT']),
      discount: z.string(),
      lines: z.array(line).min(1, t('orders.validation.linesRequired')),
    })
    .superRefine((values, ctx) => {
      if (values.expectedDate !== '' && values.expectedDate < values.orderDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['expectedDate'],
          message: t('orders.validation.expectedBeforeOrder'),
        });
      }
      const discount = parseDiscount(values.discountType, values.discount, decimals);
      if (discount === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['discount'],
          message:
            values.discountType === 'PERCENT'
              ? t('orders.validation.percent')
              : t('orders.validation.amount'),
        });
      } else if (discount?.type === 'AMOUNT' && discount.value > linesSubtotal(values.lines, decimals)) {
        ctx.addIssue({
          code: 'custom',
          path: ['discount'],
          message: t('orders.validation.discountAboveSubtotal'),
        });
      }
    });
}

/**
 * Aperçu des totaux pendant la saisie (HT, remises, TVA, TTC) avec les règles de calcul des ventes ; les montants
 * de référence viennent de l'API. Une ligne incomplète compte pour 0.
 */
export function previewPurchaseOrder(
  values: Pick<PurchaseOrderFormValues, 'lines' | 'discountType' | 'discount'>,
  decimals: number,
): DocumentPreview {
  return previewDocument(
    values.lines.map((line) => ({
      quantity: quantityOf(line.quantity) ?? 0,
      unitPrice: line.unitPrice ?? 0,
      discount: parseDiscount(line.discountType, line.discount, decimals) ?? null,
      vatRate: parsePercent(line.vatRate) ?? null,
    })),
    parseDiscount(values.discountType, values.discount, decimals) ?? null,
  );
}

function toLinePayload(line: PurchaseOrderLineValues, decimals: number): PurchaseOrderLineInput {
  const vatRate = parsePercent(line.vatRate);
  const discount = parseDiscount(line.discountType, line.discount, decimals) ?? null;
  return {
    // Ligne produit : la désignation est celle du produit (défaut de l'API)
    ...(line.productId ? { productId: line.productId } : { description: line.description }),
    ...(line.productId === null ? { unitLabel: line.unit || null } : {}),
    quantity: quantityOf(line.quantity) ?? 0,
    unitPrice: line.unitPrice ?? 0,
    discountType: discount?.type ?? null,
    discountValue: discount?.value ?? null,
    ...(vatRate != null ? { vatRate } : {}),
  };
}

/** Les lignes envoyées remplacent toutes les lignes (création et modification d'un brouillon). */
export function toPurchaseOrderPayload(
  values: PurchaseOrderFormValues,
  decimals: number,
): CreatePurchaseOrderInput {
  const discount = parseDiscount(values.discountType, values.discount, decimals) ?? null;
  return {
    supplierId: values.supplierId,
    orderDate: values.orderDate,
    expectedDate: emptyToNull(values.expectedDate),
    notes: emptyToNull(values.notes),
    discountType: discount?.type ?? null,
    discountValue: discount?.value ?? null,
    lines: values.lines.map((line) => toLinePayload(line, decimals)),
  };
}

export function purchaseOrderToFormValues(
  order: PurchaseOrderDetail,
  decimals: number,
): PurchaseOrderFormValues {
  return {
    supplierId: order.supplier.id,
    orderDate: apiDateToIso(order.orderDate),
    expectedDate: order.expectedDate ? apiDateToIso(order.expectedDate) : '',
    notes: order.notes ?? '',
    discountType: order.discountType ?? '',
    discount: discountToInput(order.discountType, order.discountValue, decimals),
    lines: order.lines.map((line) => ({
      productId: line.product?.id ?? null,
      description: line.product?.name ?? line.description,
      reference: line.product?.reference ?? '',
      unit: line.product?.unit ?? line.unitLabel ?? '',
      quantity: quantityText(line.quantity),
      unitPrice: line.unitPrice,
      discountType: line.discountType ?? '',
      discount: discountToInput(line.discountType, line.discountValue, decimals),
      vatRate: percentToInput(line.vatRate),
    })),
  };
}

// --- Erreurs 422 de l'API ----------------------------------------------------------------------

type HeaderField = 'supplierId' | 'orderDate' | 'expectedDate' | 'notes' | 'lines' | 'discount';
type LineField = 'description' | 'unit' | 'quantity' | 'unitPrice' | 'discount' | 'vatRate';
export type PurchaseOrderFieldPath = HeaderField | `lines.${number}.${LineField}`;

const HEADER_FIELDS: Record<string, HeaderField> = {
  supplierId: 'supplierId',
  orderDate: 'orderDate',
  expectedDate: 'expectedDate',
  notes: 'notes',
  lines: 'lines',
  discountType: 'discount',
  discountValue: 'discount',
};
const LINE_FIELDS: Record<string, LineField> = {
  // Produit introuvable ou désignation manquante : sous la désignation de la ligne
  productId: 'description',
  description: 'description',
  unitLabel: 'unit',
  quantity: 'quantity',
  unitPrice: 'unitPrice',
  discountType: 'discount',
  discountValue: 'discount',
  vatRate: 'vatRate',
};

/** Nom de champ de l'API → chemin du formulaire : « lines.0.discountValue » → « lines.0.discount ». */
export function purchaseOrderFieldPath(apiField: string): PurchaseOrderFieldPath | null {
  const header = HEADER_FIELDS[apiField];
  if (header) return header;
  const match = /^lines\.(\d+)\.(\w+)$/.exec(apiField);
  const field = match ? LINE_FIELDS[match[2] ?? ''] : undefined;
  return match && field ? `lines.${Number(match[1])}.${field}` : null;
}

/** Reporte les erreurs 422 sur les champs (lignes comprises). Renvoie true si au moins un champ en a reçu une. */
export function applyPurchaseOrderFieldErrors(
  error: unknown,
  setError: UseFormSetError<PurchaseOrderFormValues>,
): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const path = purchaseOrderFieldPath(field);
    const message = messages[0];
    if (path && message) {
      setError(path, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
}
