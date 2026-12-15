import type { TFunction } from 'i18next';
import { z } from 'zod';
import { formatQuantity } from '@/shared/lib/format/quantity';
import { parseQuantityInput } from '@/shared/lib/quantity-input';
import type { SalesOrderLine } from '../api/types';
import { remainingToPrepare } from '../lib/document-status';
import type { LineUnitRule } from './document-schema';

type T = TFunction<'sales'>;

/** Ligne de commande proposée à la livraison : `max` = ce qui peut encore être préparé sur ce BL. */
export interface DeliveryLineChoice {
  salesOrderLineId: string;
  productId: string | null;
  description: string;
  unitLabel: string;
  ordered: number;
  max: number;
}

export interface DeliveryFormValues {
  deliveryDate: string;
  notes: string;
  /** Quantités saisies, dans l'ordre des lignes proposées. */
  quantities: string[];
}

const quantityText = (value: number) => String(value).replace('.', ',');

/**
 * Lignes d'une commande à proposer. Création : reste à préparer. Modification d'un BL préparé : son
 * propre contenu s'ajoute au reste (la commande le compte déjà comme préparé).
 */
export function deliveryChoices(
  lines: readonly SalesOrderLine[],
  current: ReadonlyMap<string, number> = new Map(),
): DeliveryLineChoice[] {
  return lines.flatMap((line) => {
    const max = remainingToPrepare(line) + (current.get(line.id) ?? 0);
    return max > 0
      ? [
          {
            salesOrderLineId: line.id,
            productId: line.productId ?? null,
            description: line.description,
            unitLabel: line.unitLabel ?? '',
            ordered: line.quantity,
            max,
          },
        ]
      : [];
  });
}

/** Création : tout livrer par défaut ; modification : les quantités du BL. */
export function defaultQuantities(
  choices: readonly DeliveryLineChoice[],
  current?: ReadonlyMap<string, number>,
): string[] {
  return choices.map((choice) =>
    quantityText(current ? (current.get(choice.salesOrderLineId) ?? 0) : choice.max),
  );
}

/** `units` : quantité entière pour un produit dont l'unité ne se fractionne pas (422 de l'API sinon). */
export function createDeliverySchema(t: T, choices: readonly DeliveryLineChoice[], units?: LineUnitRule) {
  return z
    .object({
      deliveryDate: z.string().min(1, t('validation.dateRequired')),
      notes: z.string().trim(),
      quantities: z.array(z.string()),
    })
    .superRefine((value, ctx) => {
      let total = 0;
      value.quantities.forEach((text, index) => {
        const choice = choices[index];
        if (!choice) return;
        const unit = choice.productId ? units?.unitOf(choice.productId) : undefined;
        const parsed = parseQuantityInput(text, unit?.allowDecimals ?? true);
        if (!parsed.ok) {
          const message =
            parsed.reason === 'decimals' && units && unit
              ? units.tc('quantity.integerOnly', { unit: unit.name })
              : t('orders.deliver.invalid');
          ctx.addIssue({ code: 'custom', path: ['quantities', index], message });
          return;
        }
        const quantity = parsed.value ?? 0;
        if (quantity > choice.max) {
          ctx.addIssue({
            code: 'custom',
            path: ['quantities', index],
            message: t('orders.deliver.over', { max: formatQuantity(choice.max) }),
          });
        }
        total += quantity;
      });
      if (total <= 0)
        ctx.addIssue({ code: 'custom', path: ['quantities'], message: t('orders.deliver.nothing') });
    });
}

/** Lignes à envoyer à l'API : seulement les quantités > 0. */
export function toDeliveryLines(
  choices: readonly DeliveryLineChoice[],
  quantities: readonly string[],
): { salesOrderLineId: string; quantity: number }[] {
  return choices.flatMap((choice, index) => {
    const parsed = parseQuantityInput(quantities[index] ?? '');
    const quantity = parsed.ok ? (parsed.value ?? 0) : 0;
    return quantity > 0 ? [{ salesOrderLineId: choice.salesOrderLineId, quantity }] : [];
  });
}
