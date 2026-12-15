import type { TFunction } from 'i18next';
import type { Path } from 'react-hook-form';
import { z } from 'zod';
import type { CreateReminderTemplateInput, ReminderTemplate } from '../api/types';

type T = TFunction<'settings'>;

/** Variables acceptées par l'API dans le texte d'un modèle (422 sinon). */
export const TEMPLATE_VARIABLES = ['client', 'numéro', 'montant', 'date', 'entreprise'] as const;
export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number];

/** Variables {…} du texte qui ne sont pas reconnues (« {prénom} »). */
export function unknownVariables(body: string): string[] {
  const found = [...body.matchAll(/\{([^{}]*)\}/g)].map((match) => match[1] ?? '');
  return [...new Set(found.filter((name) => !TEMPLATE_VARIABLES.some((variable) => variable === name)))];
}

export interface ReminderTemplateFormValues {
  name: string;
  body: string;
  minDaysOverdue: number;
  isActive: boolean;
}

export const EMPTY_REMINDER_TEMPLATE: ReminderTemplateFormValues = {
  name: '',
  body: '',
  minDaysOverdue: 1,
  isActive: true,
};

export const REMINDER_TEMPLATE_FIELDS = [
  'name',
  'body',
  'minDaysOverdue',
  'isActive',
] as const satisfies readonly Path<ReminderTemplateFormValues>[];

export function createReminderTemplateSchema(t: T) {
  return z.object({
    name: z.string().trim().min(1, t('reminders.validation.nameRequired')),
    body: z
      .string()
      .trim()
      .min(1, t('reminders.validation.bodyRequired'))
      .superRefine((body, ctx) => {
        const unknown = unknownVariables(body)[0];
        if (unknown !== undefined) {
          ctx.addIssue({
            code: 'custom',
            message: t('reminders.validation.unknownVariable', { variable: `{${unknown}}` }),
          });
        }
      }),
    minDaysOverdue: z
      .number({ error: t('reminders.validation.days') })
      .int(t('reminders.validation.days'))
      .min(0, t('reminders.validation.days')),
    isActive: z.boolean(),
  });
}

export function reminderTemplateToFormValues(template: ReminderTemplate): ReminderTemplateFormValues {
  return {
    name: template.name,
    body: template.body,
    minDaysOverdue: template.minDaysOverdue,
    isActive: template.isActive,
  };
}

export function toReminderTemplatePayload(values: ReminderTemplateFormValues): CreateReminderTemplateInput {
  return {
    name: values.name,
    body: values.body,
    minDaysOverdue: values.minDaysOverdue,
    isActive: values.isActive,
  };
}
