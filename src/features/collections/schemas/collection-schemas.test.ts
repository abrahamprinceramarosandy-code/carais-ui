import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  createActionSchema,
  createPromiseSchema,
  createReminderSchema,
  toActionPayload,
  toPromisePayload,
  toReminderPayload,
} from './collection-schemas';

const t = ((key: string) => key) as unknown as TFunction<'collections'>;
const TODAY = '2026-10-20';
const issues = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

describe('relance', () => {
  const schema = createReminderSchema(t, TODAY);
  it('exige un message ; prochaine action facultative, jamais dans le passé', () => {
    expect(
      issues(schema.safeParse({ templateId: '', message: ' ', nextActionDate: '', nextActionNote: '' })),
    ).toEqual(['message:validation.messageRequired']);
    expect(
      issues(
        schema.safeParse({
          templateId: 't1',
          message: 'Bonjour',
          nextActionDate: '2026-10-19',
          nextActionNote: '',
        }),
      ),
    ).toEqual(['nextActionDate:validation.nextActionPast']);
  });

  it('message modifié et canal envoyés ; pas de prochaine action si la date est vide', () => {
    expect(
      toReminderPayload(
        { templateId: 't1', message: 'Bonjour', nextActionDate: '', nextActionNote: 'x' },
        'WHATSAPP',
      ),
    ).toEqual({ channel: 'WHATSAPP', message: 'Bonjour', templateId: 't1' });
    expect(
      toReminderPayload(
        { templateId: '', message: 'Bonjour', nextActionDate: '2026-10-23', nextActionNote: '' },
        'COPY',
      ),
    ).toEqual({ channel: 'COPY', message: 'Bonjour', nextActionDate: '2026-10-23', nextActionNote: null });
  });
});

describe('promesse', () => {
  const schema = createPromiseSchema(t, TODAY, 45000, (value) => `${String(value)} Ar`);
  const values = { promisedDate: '2026-10-22', amount: 20000, invoiceId: '', comment: '' };

  it('accepte une promesse future dans le reste à payer', () => {
    expect(issues(schema.safeParse(values))).toEqual([]);
  });

  it('refuse une date passée, un montant vide ou supérieur au reste à payer', () => {
    expect(issues(schema.safeParse({ ...values, promisedDate: '2026-10-19' }))).toEqual([
      'promisedDate:validation.promisePast',
    ]);
    expect(issues(schema.safeParse({ ...values, amount: null }))).toEqual([
      'amount:validation.amountRequired',
    ]);
    expect(issues(schema.safeParse({ ...values, amount: 45001 }))).toEqual(['amount:validation.amountAbove']);
  });

  it('sans facture choisie : toutes les factures du client', () => {
    expect(toPromisePayload(values)).toEqual({ promisedDate: '2026-10-22', amount: 20000, comment: null });
    expect(toPromisePayload({ ...values, invoiceId: 'i1', comment: 'Au téléphone' })).toMatchObject({
      invoiceId: 'i1',
      comment: 'Au téléphone',
    });
  });
});

describe('appel ou note', () => {
  const schema = createActionSchema(t, TODAY);
  it('exige le compte rendu', () => {
    expect(
      issues(schema.safeParse({ type: 'CALL', message: '', nextActionDate: '', nextActionNote: '' })),
    ).toEqual(['message:validation.reportRequired']);
  });

  it('prochaine action avec sa note', () => {
    expect(
      toActionPayload({
        type: 'CALL',
        message: 'Paiera vendredi',
        nextActionDate: '2026-10-24',
        nextActionNote: 'Rappeler',
      }),
    ).toEqual({
      type: 'CALL',
      message: 'Paiera vendredi',
      nextActionDate: '2026-10-24',
      nextActionNote: 'Rappeler',
    });
  });
});
