import type { TFunction } from 'i18next';
import { z } from 'zod';
import { formatPhone } from '@/shared/lib/format/phone';
import { emptyToNull, isEmailOrEmpty, isPlausiblePhone } from '@/shared/lib/validation';
import type { Company, UpdateCompanyInput } from '../api/types';

type T = TFunction<'settings'>;

export function createCompanySchema(t: T) {
  return z.object({
    name: z.string().trim().min(1, t('validation.nameRequired')),
    legalForm: z.string().trim(),
    nif: z.string().trim(),
    stat: z.string().trim(),
    rcs: z.string().trim(),
    taxRegime: z.string().trim(),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || isPlausiblePhone(value), t('validation.phoneFormat')),
    email: z.string().trim().refine(isEmailOrEmpty, t('validation.emailFormat')),
    address: z.string().trim(),
    city: z.string().trim(),
  });
}

export type CompanyFormValues = z.infer<ReturnType<typeof createCompanySchema>>;

export function companyToFormValues(company: Company): CompanyFormValues {
  return {
    name: company.name,
    legalForm: company.legalForm ?? '',
    nif: company.nif ?? '',
    stat: company.stat ?? '',
    rcs: company.rcs ?? '',
    taxRegime: company.taxRegime ?? '',
    phone: company.phone ? formatPhone(company.phone, ' ') : '',
    email: company.email ?? '',
    address: company.address ?? '',
    city: company.city ?? '',
  };
}

/** Un champ vidé est envoyé à null (effacé côté API). */
export function toCompanyPayload(values: CompanyFormValues): UpdateCompanyInput {
  return {
    name: values.name,
    legalForm: emptyToNull(values.legalForm),
    nif: emptyToNull(values.nif),
    stat: emptyToNull(values.stat),
    rcs: emptyToNull(values.rcs),
    taxRegime: emptyToNull(values.taxRegime),
    phone: emptyToNull(values.phone),
    email: emptyToNull(values.email),
    address: emptyToNull(values.address),
    city: emptyToNull(values.city),
  };
}

export const COMPANY_FIELDS = [
  'name',
  'legalForm',
  'nif',
  'stat',
  'rcs',
  'taxRegime',
  'phone',
  'email',
  'address',
  'city',
] as const satisfies readonly (keyof CompanyFormValues)[];
