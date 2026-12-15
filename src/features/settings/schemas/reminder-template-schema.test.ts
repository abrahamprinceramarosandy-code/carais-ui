import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  createReminderTemplateSchema,
  EMPTY_REMINDER_TEMPLATE,
  unknownVariables,
} from './reminder-template-schema';

const t = ((key: string) => key) as unknown as TFunction<'settings'>;
const schema = createReminderTemplateSchema(t);
const issues = (values: object) =>
  schema
    .safeParse({ ...EMPTY_REMINDER_TEMPLATE, ...values })
    .error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

describe('unknownVariables', () => {
  it('reconnaît les 5 variables de l’API, signale les autres une seule fois', () => {
    expect(
      unknownVariables('Bonjour {client}, facture {numéro} de {montant} échue le {date}. {entreprise}'),
    ).toEqual([]);
    expect(unknownVariables('Bonjour {prénom} {prénom}, {numero}')).toEqual(['prénom', 'numero']);
  });
});

describe('createReminderTemplateSchema', () => {
  it('accepte un modèle complet', () => {
    expect(issues({ name: 'Rappel aimable', body: 'Bonjour {client}' })).toEqual([]);
  });

  it('exige un nom et un message, refuse une variable inconnue et un nombre de jours négatif', () => {
    expect(issues({ name: ' ', body: '' })).toEqual([
      'name:reminders.validation.nameRequired',
      'body:reminders.validation.bodyRequired',
    ]);
    expect(issues({ name: 'A', body: 'Bonjour {prénom}' })).toEqual([
      'body:reminders.validation.unknownVariable',
    ]);
    expect(issues({ name: 'A', body: 'B', minDaysOverdue: -1 })).toEqual([
      'minDaysOverdue:reminders.validation.days',
    ]);
    expect(issues({ name: 'A', body: 'B', minDaysOverdue: Number.NaN })).toEqual([
      'minDaysOverdue:reminders.validation.days',
    ]);
  });
});
