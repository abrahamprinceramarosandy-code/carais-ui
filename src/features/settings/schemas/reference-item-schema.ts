import type { TFunction } from 'i18next';
import { z } from 'zod';

export function createReferenceItemSchema(t: TFunction<'settings'>) {
  return z.object({
    name: z.string().trim().min(1, t('validation.itemNameRequired')),
    // Unités seulement (ignoré pour une catégorie)
    allowDecimals: z.boolean(),
  });
}

export type ReferenceItemFormValues = z.infer<ReturnType<typeof createReferenceItemSchema>>;
