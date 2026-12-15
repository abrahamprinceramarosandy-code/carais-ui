import type { TFunction } from 'i18next';
import type { Path, UseFormSetError } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/shared/api/errors';
import { type PreviewLineInput, previewLine } from '@/shared/lib/calc/document-totals';
import { addDaysIsoDate, apiDateToIso } from '@/shared/lib/format/date';
import { type DiscountChoice, discountToInput, parseDiscount } from '@/shared/lib/discount-input';
import { parsePercent, percentToInput } from '@/shared/lib/percent-input';
import { parseQuantityInput, type QuantityUnitRule } from '@/shared/lib/quantity-input';
import type {
  CreateInvoiceInput,
  CreateQuoteInput,
  CreateSalesOrderInput,
  DocumentLineInput,
  Invoice,
  Quote,
  QuoteLine,
  SalesOrder,
  UpdateInvoiceInput,
  UpdateQuoteInput,
  UpdateSalesOrderInput,
} from '../api/types';

type T = TFunction<'sales'>;

/** Unité du produit d'une ligne, par `productId` (une ligne libre accepte toujours la virgule). */
export type LineUnitRule = QuantityUnitRule;

/** Les trois documents saisis avec le même éditeur (lignes, remises, TVA). */
export type DocumentKind = 'quote' | 'order' | 'invoice';

/** Validité par défaut appliquée par l'API : date du devis + 30 jours. */
export const DEFAULT_VALIDITY_DAYS = 30;

// Lecture des remises partagée avec les bons de commande (shared/lib/discount-input)
export { type DiscountChoice, parseDiscount } from '@/shared/lib/discount-input';

export interface DocumentLineValues {
  /** null = ligne libre (transport, service…). */
  productId: string | null;
  description: string;
  /** Texte saisi : « 2,5 ». */
  quantity: string;
  unitLabel: string;
  /** Entier en plus petite unité ; null = vide. */
  unitPrice: number | null;
  discountType: DiscountChoice;
  /** « 12,5 » (%) ou « 1 000 » (montant), selon discountType. */
  discount: string;
  /** « 20 » ; vide = taux du produit, sinon de l'entreprise. */
  vatRate: string;
}

export interface DocumentFormValues {
  customerId: string;
  /** Date du devis, de la commande ou de la facture (« AAAA-MM-JJ »). */
  issueDate: string;
  /**
   * Devis : date de validité ; facture : échéance (vide = selon la condition de paiement du client) ;
   * commande : inutilisé.
   */
  deadline: string;
  salesRepId: string;
  customerReference: string;
  discountType: DiscountChoice;
  discount: string;
  notes: string;
  /** Conditions (devis et facture ; une commande n'en a pas). */
  terms: string;
  lines: DocumentLineValues[];
}

// --- Lecture des saisies ---------------------------------------------------------------------

// Remises et TVA en % : lecture partagée avec les paramètres et le stock (shared/lib/percent-input)
export { parsePercent };

export function parseLineQuantity(text: string): number | null {
  const parsed = parseQuantityInput(text);
  return parsed.ok && parsed.value !== null && parsed.value > 0 ? parsed.value : null;
}

/** Ligne prête pour l'aperçu des montants ; null tant que quantité ou prix manquent. */
export function linePreviewInput(
  line: DocumentLineValues,
  decimals: number,
  vatRate: number | null,
): PreviewLineInput | null {
  const quantity = parseLineQuantity(line.quantity);
  const discount = parseDiscount(line.discountType, line.discount, decimals);
  if (quantity === null || line.unitPrice === null || discount === undefined) return null;
  return { quantity, unitPrice: line.unitPrice, discount, vatRate };
}

// --- Validation ------------------------------------------------------------------------------

/** Sous-total HT des lignes complètes (remises de ligne déduites), pour contrôler la remise globale. */
function linesSubtotal(lines: readonly DocumentLineValues[], decimals: number): number {
  return lines.reduce((sum, line) => {
    const input = linePreviewInput(line, decimals, null);
    return input ? sum + previewLine(input).subtotal : sum;
  }, 0);
}

export function createDocumentSchema(
  t: T,
  decimals: number,
  kind: DocumentKind = 'quote',
  units?: LineUnitRule,
) {
  const line = z
    .object({
      productId: z.string().nullable(),
      description: z.string().trim(),
      quantity: z.string(),
      unitLabel: z.string().trim(),
      unitPrice: z.number().int().nonnegative().nullable(),
      discountType: z.enum(['', 'PERCENT', 'AMOUNT']),
      discount: z.string(),
      vatRate: z.string(),
    })
    .superRefine((value, ctx) => {
      const issue = (path: keyof DocumentLineValues, message: string) => {
        ctx.addIssue({ code: 'custom', path: [path], message });
      };
      // L'API refuse aussi une désignation vide sur une ligne produit (422)
      if (value.description === '') issue('description', t('validation.descriptionRequired'));
      const quantity = parseLineQuantity(value.quantity);
      const unit = value.productId ? units?.unitOf(value.productId) : undefined;
      // « 2,5 » sur une unité entière : quantité lisible mais refusée par l'API
      const decimalOnInteger =
        unit !== undefined && !unit.allowDecimals && quantity !== null && !Number.isInteger(quantity);
      if (units && unit && decimalOnInteger) {
        issue('quantity', units.tc('quantity.integerOnly', { unit: unit.name }));
      } else if (quantity === null) issue('quantity', t('validation.quantity'));
      if (value.unitPrice === null) issue('unitPrice', t('validation.unitPriceRequired'));
      const discount = parseDiscount(value.discountType, value.discount, decimals);
      if (discount === undefined) {
        issue(
          'discount',
          value.discountType === 'PERCENT' ? t('validation.percent') : t('validation.amount'),
        );
      } else if (discount?.type === 'AMOUNT' && quantity !== null && value.unitPrice !== null) {
        // L'API accepte une remise supérieure à la ligne et la ramène à 0 : on la refuse avant l'envoi
        const { gross } = previewLine({ quantity, unitPrice: value.unitPrice, discount: null });
        if (discount.value > gross) issue('discount', t('validation.discountAboveLine'));
      }
      if (value.vatRate !== '' && parsePercent(value.vatRate) == null)
        issue('vatRate', t('validation.vatRate'));
    });

  return z
    .object({
      customerId: z.string().min(1, t('validation.customerRequired')),
      issueDate: z.string().min(1, t('validation.dateRequired')),
      deadline: z.string(),
      salesRepId: z.string(),
      customerReference: z.string().trim(),
      discountType: z.enum(['', 'PERCENT', 'AMOUNT']),
      discount: z.string(),
      notes: z.string().trim(),
      terms: z.string().trim(),
      lines: z.array(line).min(1, t('validation.linesRequired')),
    })
    .superRefine((value, ctx) => {
      if (kind !== 'order' && value.deadline !== '' && value.deadline < value.issueDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['deadline'],
          message:
            kind === 'invoice' ? t('validation.dueBeforeIssue') : t('validation.validUntilBeforeIssue'),
        });
      }
      const discount = parseDiscount(value.discountType, value.discount, decimals);
      if (discount === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['discount'],
          message: value.discountType === 'PERCENT' ? t('validation.percent') : t('validation.amount'),
        });
      } else if (discount?.type === 'AMOUNT' && discount.value > linesSubtotal(value.lines, decimals)) {
        // L'API ramène une remise globale trop forte au sous-total (total à 0) sans erreur : on la refuse
        ctx.addIssue({ code: 'custom', path: ['discount'], message: t('validation.discountAboveSubtotal') });
      }
    });
}

// --- Conversions formulaire ↔ API --------------------------------------------------------------

/** Devis : validité +30 jours (comme l'API) ; facture : échéance laissée à la condition du client. */
export function emptyDocumentValues(
  customerId: string,
  today: string,
  kind: DocumentKind = 'quote',
): DocumentFormValues {
  return {
    customerId,
    issueDate: today,
    deadline: kind === 'quote' ? addDaysIsoDate(today, DEFAULT_VALIDITY_DAYS) : '',
    salesRepId: '',
    customerReference: '',
    discountType: '',
    discount: '',
    notes: '',
    terms: '',
    lines: [],
  };
}

const quantityText = (value: number) => String(value).replace('.', ',');

/** Ligne d'un devis, d'une commande ou d'une facture (prix null pour un rôle qui ne les voit pas). */
type EditableLine = Pick<
  QuoteLine,
  'productId' | 'description' | 'quantity' | 'unitLabel' | 'discountType' | 'discountValue'
> & {
  unitPrice?: number | null;
  vatRate?: number | null;
};

function linesToFormValues(
  lines: readonly EditableLine[],
  decimals: number,
  vatSubject: boolean,
): DocumentLineValues[] {
  return lines.map((line) => ({
    productId: line.productId ?? null,
    description: line.description,
    quantity: quantityText(line.quantity),
    unitLabel: line.unitLabel ?? '',
    unitPrice: line.unitPrice ?? null,
    discountType: line.discountType ?? '',
    discount: discountToInput(line.discountType, line.discountValue, decimals),
    // Entreprise non assujettie : l'API force la TVA à 0, le champ est masqué
    vatRate: vatSubject && line.vatRate != null ? percentToInput(line.vatRate) : '',
  }));
}

type DocumentHeader = Pick<
  Quote,
  'customer' | 'salesRep' | 'customerReference' | 'discountType' | 'discountValue' | 'notes'
> & { lines: readonly EditableLine[] };

function headerToFormValues(
  doc: DocumentHeader,
  decimals: number,
  vatSubject: boolean,
): Omit<DocumentFormValues, 'issueDate' | 'deadline' | 'terms'> {
  return {
    customerId: doc.customer.id,
    salesRepId: doc.salesRep?.id ?? '',
    customerReference: doc.customerReference ?? '',
    discountType: doc.discountType ?? '',
    discount: discountToInput(doc.discountType, doc.discountValue, decimals),
    notes: doc.notes ?? '',
    lines: linesToFormValues(doc.lines, decimals, vatSubject),
  };
}

export function quoteToFormValues(quote: Quote, decimals: number, vatSubject: boolean): DocumentFormValues {
  return {
    ...headerToFormValues(quote, decimals, vatSubject),
    issueDate: apiDateToIso(quote.issueDate),
    deadline: quote.validUntil ? apiDateToIso(quote.validUntil) : '',
    terms: quote.terms ?? '',
  };
}

export function orderToFormValues(
  order: SalesOrder,
  decimals: number,
  vatSubject: boolean,
): DocumentFormValues {
  return {
    ...headerToFormValues(order, decimals, vatSubject),
    issueDate: apiDateToIso(order.orderDate),
    deadline: '',
    terms: '',
  };
}

export function invoiceToFormValues(
  invoice: Invoice,
  decimals: number,
  vatSubject: boolean,
): DocumentFormValues {
  return {
    ...headerToFormValues(invoice, decimals, vatSubject),
    issueDate: apiDateToIso(invoice.issueDate),
    deadline: apiDateToIso(invoice.dueDate),
    terms: invoice.terms ?? '',
  };
}

function toLinePayload(line: DocumentLineValues, decimals: number): DocumentLineInput {
  const discount = parseDiscount(line.discountType, line.discount, decimals) ?? null;
  const vatRate = parsePercent(line.vatRate);
  return {
    ...(line.productId ? { productId: line.productId } : {}),
    description: line.description,
    quantity: parseLineQuantity(line.quantity) ?? 0,
    unitLabel: line.unitLabel || null,
    ...(line.unitPrice !== null ? { unitPrice: line.unitPrice } : {}),
    discountType: discount?.type ?? null,
    discountValue: discount?.value ?? null,
    ...(vatRate != null ? { vatRate } : {}),
  };
}

function commonPayload(values: DocumentFormValues, decimals: number) {
  const discount = parseDiscount(values.discountType, values.discount, decimals) ?? null;
  return {
    customerId: values.customerId,
    customerReference: values.customerReference || null,
    discountType: discount?.type ?? null,
    discountValue: discount?.value ?? null,
    notes: values.notes || null,
    lines: values.lines.map((line) => toLinePayload(line, decimals)),
  };
}

const quoteDates = (values: DocumentFormValues) => ({
  issueDate: values.issueDate,
  ...(values.deadline ? { validUntil: values.deadline } : {}),
  terms: values.terms || null,
});

const invoiceDates = (values: DocumentFormValues) => ({
  issueDate: values.issueDate,
  // Vide : l'API calcule l'échéance avec la condition de paiement du client
  ...(values.deadline ? { dueDate: values.deadline } : {}),
  terms: values.terms || null,
});

/** Création : sans commercial choisi, l'API prend celui du client (ou le commercial connecté). */
const createRep = (values: DocumentFormValues) =>
  values.salesRepId ? { salesRepId: values.salesRepId } : {};
/** Modification : un commercial retiré est envoyé à null. */
const updateRep = (values: DocumentFormValues) => ({ salesRepId: values.salesRepId || null });

export function toCreateQuotePayload(values: DocumentFormValues, decimals: number): CreateQuoteInput {
  return { ...commonPayload(values, decimals), ...quoteDates(values), ...createRep(values) };
}

export function toUpdateQuotePayload(values: DocumentFormValues, decimals: number): UpdateQuoteInput {
  return { ...commonPayload(values, decimals), ...quoteDates(values), ...updateRep(values) };
}

export function toCreateOrderPayload(values: DocumentFormValues, decimals: number): CreateSalesOrderInput {
  return { ...commonPayload(values, decimals), orderDate: values.issueDate, ...createRep(values) };
}

export function toUpdateOrderPayload(values: DocumentFormValues, decimals: number): UpdateSalesOrderInput {
  return { ...commonPayload(values, decimals), orderDate: values.issueDate, ...updateRep(values) };
}

export function toCreateInvoicePayload(values: DocumentFormValues, decimals: number): CreateInvoiceInput {
  return { ...commonPayload(values, decimals), ...invoiceDates(values), ...createRep(values) };
}

export function toUpdateInvoicePayload(values: DocumentFormValues, decimals: number): UpdateInvoiceInput {
  return { ...commonPayload(values, decimals), ...invoiceDates(values), ...updateRep(values) };
}

// --- Erreurs 422 de l'API ----------------------------------------------------------------------

const HEADER_FIELDS = [
  'customerId',
  'issueDate',
  'deadline',
  'salesRepId',
  'customerReference',
  'notes',
  'terms',
  'lines',
] as const satisfies readonly Path<DocumentFormValues>[];
const LINE_FIELDS = [
  'description',
  'quantity',
  'unitLabel',
  'unitPrice',
  'vatRate',
] as const satisfies readonly (keyof DocumentLineValues)[];

type HeaderField = (typeof HEADER_FIELDS)[number];
type LineField = (typeof LINE_FIELDS)[number] | 'discount';
export type DocumentFieldPath = HeaderField | 'discount' | `lines.${number}.${LineField}`;

/** Champs de date de l'API → champs du formulaire. */
const API_DATE_FIELDS: Record<string, HeaderField> = {
  orderDate: 'issueDate',
  validUntil: 'deadline',
  dueDate: 'deadline',
};

const isHeaderField = (field: string): field is HeaderField => HEADER_FIELDS.some((name) => name === field);
const lineField = (field: string): LineField | null =>
  field === 'discountValue' || field === 'discountType' || field === 'productId'
    ? field === 'productId'
      ? 'description'
      : 'discount'
    : (LINE_FIELDS.find((name) => name === field) ?? null);

/**
 * Nom de champ de l'API → chemin du formulaire : « lines.0.discountValue » → « lines.0.discount »,
 * « lines.0.productId » (produit introuvable) → la description de la ligne, « dueDate » → « deadline ».
 */
export function documentFieldPath(apiField: string): DocumentFieldPath | null {
  if (apiField === 'discountValue' || apiField === 'discountType') return 'discount';
  const dateField = API_DATE_FIELDS[apiField];
  if (dateField) return dateField;
  if (isHeaderField(apiField)) return apiField;
  const match = /^lines\.(\d+)\.(\w+)$/.exec(apiField);
  if (!match) return null;
  const field = lineField(match[2] ?? '');
  return field ? `lines.${Number(match[1])}.${field}` : null;
}

/** Reporte les erreurs 422 sur les champs (lignes comprises). Renvoie true si au moins un champ en a reçu une. */
export function applyDocumentFieldErrors(
  error: unknown,
  setError: UseFormSetError<DocumentFormValues>,
): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const path = documentFieldPath(field);
    const message = messages[0];
    if (path && message) {
      setError(path, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
}
