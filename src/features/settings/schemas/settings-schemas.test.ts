import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { Company } from '../api/types';
import { companyToInvoicingValues, createInvoicingSchema, toInvoicingPayload } from './invoicing-schema';
import {
  createMemberSchema,
  EMPTY_MEMBER,
  toCreateMemberPayload,
  toUpdateMemberPayload,
} from './member-schema';

// Les messages ne sont pas testés ici : la clé suffit
const t = ((key: string) => key) as unknown as TFunction<'settings'>;

const company: Company = {
  id: 'c1',
  name: 'Entreprise Test',
  vatSubject: false,
  vatRate: 20,
  dormantDays: 90,
  invoiceFooter: 'Merci de votre confiance',
  termsAndConditions: null,
  country: 'MG',
  currency: 'MGA',
  currencyDecimals: 0,
  timezone: 'Indian/Antananarivo',
  acceptedPaymentMethods: ['CASH', 'MVOLA'],
  plan: 'BUSINESS',
  modules: ['COLLECTION', 'PURCHASES'],
  allowedRoles: ['ADMIN', 'SALES', 'MANAGER', 'WAREHOUSE'],
};

describe('invoicing-schema', () => {
  it('conserve le taux enregistré quand l’entreprise n’est pas assujettie', () => {
    const values = { ...companyToInvoicingValues(company), vatRate: 'abc' };
    expect(createInvoicingSchema(t).safeParse(values).success).toBe(true);
    expect(toInvoicingPayload(values)).not.toHaveProperty('vatRate');
  });

  it('exige un taux de 0 à 100, décimal accepté (2 décimales), pour une entreprise assujettie', () => {
    const schema = createInvoicingSchema(t);
    const base = { ...companyToInvoicingValues(company), vatSubject: true };
    expect(schema.safeParse({ ...base, vatRate: '20' }).success).toBe(true);
    expect(schema.safeParse({ ...base, vatRate: '0' }).success).toBe(true);
    expect(schema.safeParse({ ...base, vatRate: '20,5' }).success).toBe(true);
    expect(schema.safeParse({ ...base, vatRate: '20.25' }).success).toBe(true);
    expect(schema.safeParse({ ...base, vatRate: '20,555' }).success).toBe(false);
    expect(schema.safeParse({ ...base, vatRate: '101' }).success).toBe(false);
    expect(schema.safeParse({ ...base, vatRate: '' }).success).toBe(false);
    expect(toInvoicingPayload({ ...base, vatRate: '20,5' })).toMatchObject({
      vatSubject: true,
      vatRate: 20.5,
    });
  });

  it('affiche un taux décimal enregistré avec la virgule', () => {
    expect(companyToInvoicingValues({ ...company, vatRate: 20.5 }).vatRate).toBe('20,5');
  });

  it('envoie null pour une mention vidée', () => {
    const values = { ...companyToInvoicingValues(company), invoiceFooter: '' };
    expect(toInvoicingPayload(values)).toMatchObject({ invoiceFooter: null, bankDetails: null });
  });

  it('exige au moins un moyen de paiement et les envoie dans l’ordre habituel', () => {
    const schema = createInvoicingSchema(t);
    const base = companyToInvoicingValues(company);
    const empty = schema.safeParse({ ...base, acceptedPaymentMethods: [] });
    expect(empty.error?.issues.map((issue) => issue.message)).toEqual(['validation.paymentMethodsRequired']);
    // Cochés dans le désordre : l'ordre d'affichage (espèces, mobile money, virement…) est rétabli
    expect(
      toInvoicingPayload({ ...base, acceptedPaymentMethods: ['BANK_TRANSFER', 'CASH', 'MVOLA'] })
        .acceptedPaymentMethods,
    ).toEqual(['CASH', 'MVOLA', 'BANK_TRANSFER']);
  });
});

describe('member-schema', () => {
  it('accepte un e-mail seul et n’envoie pas le téléphone vide', () => {
    const values = { ...EMPTY_MEMBER, fullName: 'Lova', email: 'lova@exemple.mg' };
    expect(createMemberSchema(t).safeParse(values).success).toBe(true);
    expect(toCreateMemberPayload(values)).toEqual({
      fullName: 'Lova',
      role: 'SALES',
      email: 'lova@exemple.mg',
    });
  });

  it('exige l’e-mail, même avec un téléphone (il reçoit les codes de connexion)', () => {
    const result = createMemberSchema(t).safeParse({
      ...EMPTY_MEMBER,
      fullName: 'Lova',
      phone: '034 12 345 67',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [['email'], 'validation.emailRequired'],
    ]);
  });

  it('envoie le téléphone facultatif avec l’e-mail', () => {
    expect(
      toCreateMemberPayload({
        fullName: 'Toky',
        email: 'toky@exemple.mg',
        phone: '034 12 345 67',
        role: 'MANAGER',
      }),
    ).toEqual({ fullName: 'Toky', email: 'toky@exemple.mg', phone: '034 12 345 67', role: 'MANAGER' });
  });

  it('n’envoie pas le rôle depuis la fenêtre de modification', () => {
    const payload = toUpdateMemberPayload(
      { phone: '+261341234567' },
      { fullName: 'Toky', phone: '034 12 345 67', email: 'toky@exemple.mg', role: 'ADMIN' },
    );
    expect(payload).toEqual({ fullName: 'Toky', email: 'toky@exemple.mg', phone: '034 12 345 67' });
  });

  it('efface (null) un téléphone enregistré puis vidé', () => {
    expect(
      toUpdateMemberPayload(
        { phone: '+261341234567' },
        { fullName: 'Toky', phone: '', email: 'toky@exemple.mg', role: 'SALES' },
      ),
    ).toEqual({ fullName: 'Toky', email: 'toky@exemple.mg', phone: null });
    // Champ déjà vide côté API : rien à effacer, rien n'est envoyé
    expect(
      toUpdateMemberPayload({ phone: null }, { fullName: 'A', phone: '', email: 'a@b.mg', role: 'SALES' }),
    ).toEqual({ fullName: 'A', email: 'a@b.mg' });
  });
});
