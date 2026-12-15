import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { UpdateSequenceInput } from '../api/types';
import {
  PADDING_MAX,
  PADDING_MIN,
  PREFIX_MAX_LENGTH,
  PREFIX_PATTERN,
  parseNextNumber,
} from '../lib/document-sequence';

type T = TFunction<'settings'>;

/**
 * Préfixe obligatoire et propre à chaque type (l'API le vérifie aussi). Le prochain numéro sert à
 * reprendre une numérotation existante : il ne peut qu'avancer (l'API refuse de revenir en arrière).
 */
export function createSequenceSchema(t: T, currentNextNumber: number) {
  return z.object({
    prefix: z
      .string()
      .trim()
      .min(1, t('validation.prefixRequired'))
      .max(PREFIX_MAX_LENGTH, t('validation.prefixFormat'))
      .regex(PREFIX_PATTERN, t('validation.prefixFormat')),
    padding: z.number().int().min(PADDING_MIN).max(PADDING_MAX),
    yearly: z.boolean(),
    nextNumber: z
      .string()
      .refine((value) => parseNextNumber(value) !== null, t('validation.nextNumberFormat'))
      .refine(
        (value) => (parseNextNumber(value) ?? currentNextNumber) >= currentNextNumber,
        t('validation.nextNumberBackwards', { min: currentNextNumber }),
      ),
  });
}

export type SequenceFormValues = z.infer<ReturnType<typeof createSequenceSchema>>;

export const SEQUENCE_FIELDS = [
  'prefix',
  'padding',
  'yearly',
  'nextNumber',
] as const satisfies readonly (keyof SequenceFormValues)[];

/** Le prochain numéro n'est envoyé que s'il avance : l'avancer est définitif. */
export function toSequencePayload(
  values: SequenceFormValues,
  currentNextNumber: number,
): UpdateSequenceInput {
  const nextNumber = parseNextNumber(values.nextNumber);
  return {
    prefix: values.prefix,
    padding: values.padding,
    yearly: values.yearly,
    ...(nextNumber !== null && nextNumber > currentNextNumber ? { nextNumber } : {}),
  };
}
