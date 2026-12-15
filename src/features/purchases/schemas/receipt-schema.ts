import type { TFunction } from 'i18next';
import { z } from 'zod';
import { apiDateToIso } from '@/shared/lib/format/date';
import { formatQuantity } from '@/shared/lib/format/quantity';
import { integerUnitError, parseQuantityInput, type QuantityUnitRule } from '@/shared/lib/quantity-input';
import { emptyToNull } from '@/shared/lib/validation';
import type {
  CreateGoodsReceiptInput,
  GoodsReceiptDetail,
  PurchaseOrderLine,
  UpdateGoodsReceiptInput,
} from '../api/types';
import { quantityText } from './price-request-schema';

type T = TFunction<'purchases'>;

/** Produit attendu sur une réception : `expected` = reste à recevoir sur le bon de commande. */
export interface ReceiptLineChoice {
  purchaseOrderLineId: string;
  productId: string;
  name: string;
  unit: string;
  ordered: number;
  expected: number;
}

export interface ReceiptFormValues {
  receivedDate: string;
  notes: string;
  /** Quantités comptées, dans l'ordre des produits proposés (texte saisi, virgule permise). */
  quantities: string[];
}

/**
 * Produits restant à recevoir. Les lignes libres (transport, frais) n'entrent jamais en stock : elles ne sont pas
 * proposées. En modification d'un brouillon, ses propres quantités sont encore comptées dans le reste du bon de
 * commande (elles ne sont reçues qu'à la validation).
 */
export function receiptChoices(lines: readonly PurchaseOrderLine[]): ReceiptLineChoice[] {
  return lines.flatMap(({ product, ...line }) =>
    product && line.remainingQuantity > 0
      ? [
          {
            purchaseOrderLineId: line.id,
            productId: product.id,
            name: product.name,
            unit: product.unit,
            ordered: line.quantity,
            expected: line.remainingQuantity,
          },
        ]
      : [],
  );
}

/** Choix d'une réception en brouillon : ce qui était attendu au moment de la réception. */
export function draftReceiptChoices(receipt: GoodsReceiptDetail): ReceiptLineChoice[] {
  return receipt.lines.map((line) => ({
    purchaseOrderLineId: line.purchaseOrderLineId,
    productId: line.product.id,
    name: line.product.name,
    unit: line.product.unit,
    ordered: line.quantityOrdered,
    expected: line.quantityExpected,
  }));
}

/** « Tout reçu comme commandé » par défaut : on corrige ce qui manque. */
export function defaultReceipt(choices: readonly ReceiptLineChoice[], today: string): ReceiptFormValues {
  return {
    receivedDate: today,
    notes: '',
    quantities: choices.map((choice) => quantityText(choice.expected)),
  };
}

export function receiptToFormValues(receipt: GoodsReceiptDetail): ReceiptFormValues {
  return {
    receivedDate: apiDateToIso(receipt.receivedDate),
    notes: receipt.notes ?? '',
    quantities: receipt.lines.map((line) => quantityText(line.quantityReceived)),
  };
}

const quantityOf = (text: string) => {
  const parsed = parseQuantityInput(text);
  return parsed.ok && parsed.value !== null ? parsed.value : 0;
};

/**
 * Quantité reçue au-delà du reste à recevoir : refusée par l'API (« Il ne reste que N à recevoir… ») ; le surplus
 * passe par un ajustement de stock. Message affiché dès la saisie, puis bloquant à l'envoi.
 */
export function overRemainingError(t: T, choice: ReceiptLineChoice, received: number | null): string | null {
  return received !== null && received > choice.expected
    ? t('receipts.validation.overRemaining', { quantity: formatQuantity(choice.expected) })
    : null;
}

/** `units` : unités par nom ; une quantité à virgule est refusée pour un produit à l'unité entière. */
export function createReceiptSchema(
  t: T,
  today: string,
  choices: readonly ReceiptLineChoice[] = [],
  units?: QuantityUnitRule,
) {
  return z
    .object({
      receivedDate: z
        .string()
        .min(1, t('receipts.validation.dateRequired'))
        .refine((value) => value <= today, t('receipts.validation.dateFuture')),
      notes: z.string().trim(),
      quantities: z
        .array(
          z.string().refine((text) => {
            const parsed = parseQuantityInput(text);
            return parsed.ok && parsed.value !== null;
          }, t('receipts.validation.quantity')),
        )
        .refine(
          (quantities) => quantities.some((text) => quantityOf(text) > 0),
          t('receipts.validation.nothingReceived'),
        ),
    })
    .superRefine((values, ctx) => {
      values.quantities.forEach((text, index) => {
        const choice = choices[index];
        if (!choice) return;
        const message =
          integerUnitError(text, choice.unit, units) ?? overRemainingError(t, choice, quantityOf(text));
        if (message) ctx.addIssue({ code: 'custom', path: ['quantities', index], message });
      });
    });
}

/** Quantités reçues de chaque produit (0 = rien reçu) : chaque ligne part pour que l'écart soit noté. */
function receiptLines(choices: readonly ReceiptLineChoice[], values: ReceiptFormValues) {
  return choices.map((choice, index) => ({
    purchaseOrderLineId: choice.purchaseOrderLineId,
    quantityReceived: quantityOf(values.quantities[index] ?? ''),
  }));
}

export function toCreateReceiptPayload(
  purchaseOrderId: string,
  choices: readonly ReceiptLineChoice[],
  values: ReceiptFormValues,
): CreateGoodsReceiptInput {
  return {
    purchaseOrderId,
    receivedDate: values.receivedDate,
    notes: emptyToNull(values.notes),
    lines: receiptLines(choices, values),
  };
}

export function toUpdateReceiptPayload(
  choices: readonly ReceiptLineChoice[],
  values: ReceiptFormValues,
): UpdateGoodsReceiptInput {
  return {
    receivedDate: values.receivedDate,
    notes: emptyToNull(values.notes),
    lines: receiptLines(choices, values),
  };
}
