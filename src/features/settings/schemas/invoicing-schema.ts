import type { TFunction } from 'i18next';
import { z } from 'zod';
import { PAYMENT_METHODS } from '@/shared/lib/payment-methods';
import { parsePercent, percentToInput } from '@/shared/lib/percent-input';
import { emptyToNull } from '@/shared/lib/validation';
import type { Company, UpdateCompanyInput } from '../api/types';

type T = TFunction<'settings'>;

export function createInvoicingSchema(t: T) {
  return z
    .object({
      vatSubject: z.boolean(),
      vatRate: z.string().trim(),
      invoiceFooter: z.string().trim(),
      termsAndConditions: z.string().trim(),
      bankDetails: z.string().trim(),
      mobileMoneyDetails: z.string().trim(),
      // L'API en exige au moins un (affichés sur les factures)
      acceptedPaymentMethods: z.array(z.enum(PAYMENT_METHODS)).min(1, t('validation.paymentMethodsRequired')),
    })
    .superRefine((values, ctx) => {
      // Le taux n'est saisi (et contrôlé) que pour une entreprise assujettie
      if (!values.vatSubject) return;
      // Taux décimal accepté (20,5)
      if (parsePercent(values.vatRate) == null) {
        ctx.addIssue({ code: 'custom', path: ['vatRate'], message: t('validation.vatRate') });
      }
    });
}

export type InvoicingFormValues = z.infer<ReturnType<typeof createInvoicingSchema>>;

export function companyToInvoicingValues(company: Company): InvoicingFormValues {
  return {
    vatSubject: company.vatSubject,
    vatRate: percentToInput(company.vatRate),
    invoiceFooter: company.invoiceFooter ?? '',
    termsAndConditions: company.termsAndConditions ?? '',
    bankDetails: company.bankDetails ?? '',
    mobileMoneyDetails: company.mobileMoneyDetails ?? '',
    acceptedPaymentMethods: [...company.acceptedPaymentMethods],
  };
}

/** Non assujettie : le taux enregistré est conservé (il resservira si l'entreprise le devient). */
export function toInvoicingPayload(values: InvoicingFormValues): UpdateCompanyInput {
  return {
    vatSubject: values.vatSubject,
    ...(values.vatSubject ? { vatRate: parsePercent(values.vatRate) ?? 0 } : {}),
    invoiceFooter: emptyToNull(values.invoiceFooter),
    termsAndConditions: emptyToNull(values.termsAndConditions),
    bankDetails: emptyToNull(values.bankDetails),
    mobileMoneyDetails: emptyToNull(values.mobileMoneyDetails),
    // Ordre habituel (espèces, mobile money…), quel que soit l'ordre des clics
    acceptedPaymentMethods: PAYMENT_METHODS.filter((method) =>
      values.acceptedPaymentMethods.includes(method),
    ),
  };
}

export const INVOICING_FIELDS = [
  'vatSubject',
  'vatRate',
  'invoiceFooter',
  'termsAndConditions',
  'bankDetails',
  'mobileMoneyDetails',
  'acceptedPaymentMethods',
] as const satisfies readonly (keyof InvoicingFormValues)[];
