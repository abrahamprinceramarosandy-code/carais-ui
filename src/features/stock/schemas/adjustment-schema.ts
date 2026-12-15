import type { TFunction } from 'i18next';
import { z } from 'zod';
import { formatQuantity } from '@/shared/lib/format/quantity';
import { parseQuantityInput } from '@/shared/lib/quantity-input';

type T = TFunction<'stock'>;
// Espace par défaut (« common ») : messages partagés, comme les quantités entières
type TCommon = TFunction;

export const ADJUSTMENT_DIRECTIONS = ['add', 'remove'] as const;
export type AdjustmentDirection = (typeof ADJUSTMENT_DIRECTIONS)[number];

/** `allowDecimals` false (pièce, sac) : quantité entière seulement, comme l'exige l'API. */
export function createAdjustmentSchema(
  t: T,
  tc: TCommon,
  product: { stockQuantity: number; unit: string; allowDecimals: boolean },
) {
  const { stockQuantity: currentStock, unit, allowDecimals } = product;
  return z
    .object({
      direction: z.enum(ADJUSTMENT_DIRECTIONS),
      quantity: z.string(),
      reason: z.string().trim().min(1, t('validation.reasonRequired')),
    })
    .transform((values, ctx) => {
      const parsed = parseQuantityInput(values.quantity, allowDecimals);
      if (!parsed.ok) {
        const message =
          parsed.reason === 'decimals'
            ? tc('quantity.integerOnly', { unit })
            : t('validation.quantityInvalid');
        ctx.addIssue({ code: 'custom', path: ['quantity'], message });
        return z.NEVER;
      }
      if (parsed.value === null || parsed.value === 0) {
        ctx.addIssue({ code: 'custom', path: ['quantity'], message: t('validation.quantityRequired') });
        return z.NEVER;
      }
      if (values.direction === 'remove' && parsed.value > currentStock) {
        ctx.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: t('validation.insufficientStock', {
            quantity: formatQuantity(Math.max(0, currentStock)),
            unit,
          }),
        });
        return z.NEVER;
      }
      // Quantité signée envoyée à l'API : positive = ajout, négative = retrait
      return {
        quantity: values.direction === 'remove' ? -parsed.value : parsed.value,
        reason: values.reason,
      };
    });
}

export type AdjustmentFormInput = z.input<ReturnType<typeof createAdjustmentSchema>>;
export type AdjustmentFormOutput = z.output<ReturnType<typeof createAdjustmentSchema>>;
