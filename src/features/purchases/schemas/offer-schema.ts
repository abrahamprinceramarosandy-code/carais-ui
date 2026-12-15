import type { TFunction } from 'i18next';
import { z } from 'zod';
import { emptyToNull } from '@/shared/lib/validation';
import type { PriceRequestLine, PriceRequestSupplier, RecordOfferInput } from '../api/types';

type T = TFunction<'purchases'>;

/** Réponse d'un fournisseur : un prix par produit demandé (vide = non proposé), délai et conditions. */
export interface OfferFormValues {
  /** Dans l'ordre des lignes de la demande ; null = le fournisseur ne propose pas ce produit. */
  prices: (number | null)[];
  deliveryDays: string;
  conditions: string;
}

const DAYS = /^\d{1,3}$/;

export function createOfferSchema(t: T) {
  return z.object({
    prices: z
      .array(z.number().int().nonnegative().nullable())
      .refine((prices) => prices.some((price) => price !== null), t('offers.validation.pricesRequired')),
    deliveryDays: z
      .string()
      .trim()
      .refine((value) => value === '' || DAYS.test(value), t('offers.validation.days')),
    conditions: z.string().trim(),
  });
}

/** Offre déjà saisie : on repart de ses prix (modification d'une réponse). */
export function offerToFormValues(
  lines: readonly PriceRequestLine[],
  offer: PriceRequestSupplier | null,
): OfferFormValues {
  const prices = new Map(offer?.prices.map((price) => [price.lineId, price.unitPrice]));
  return {
    prices: lines.map((line) => prices.get(line.id) ?? null),
    deliveryDays: offer?.deliveryDays != null ? String(offer.deliveryDays) : '',
    conditions: offer?.conditions ?? '',
  };
}

export function toOfferPayload(
  lines: readonly PriceRequestLine[],
  values: OfferFormValues,
): RecordOfferInput {
  return {
    prices: lines.flatMap((line, index) => {
      const unitPrice = values.prices[index] ?? null;
      return unitPrice === null ? [] : [{ lineId: line.id, unitPrice }];
    }),
    deliveryDays: values.deliveryDays === '' ? null : Number(values.deliveryDays),
    conditions: emptyToNull(values.conditions),
  };
}
