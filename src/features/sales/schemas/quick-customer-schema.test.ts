import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  createQuickCustomerSchema,
  EMPTY_QUICK_CUSTOMER,
  toQuickCustomerPayload,
} from './quick-customer-schema';

const t = ((key: string) => key) as unknown as TFunction<'sales'>;

describe('création rapide d’un client', () => {
  const schema = createQuickCustomerSchema(t);
  const issues = (values: typeof EMPTY_QUICK_CUSTOMER) =>
    schema.safeParse(values).error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

  it('exige un nom et un téléphone plausible', () => {
    expect(issues(EMPTY_QUICK_CUSTOMER)).toEqual([
      'name:quickCustomer.validation.nameRequired',
      'phone:quickCustomer.validation.phoneRequired',
    ]);
    expect(issues({ ...EMPTY_QUICK_CUSTOMER, name: 'Soa', phone: '034 12' })).toEqual([
      'phone:quickCustomer.validation.phoneFormat',
    ]);
    expect(issues({ ...EMPTY_QUICK_CUSTOMER, name: 'Soa', phone: '034 12 345 67' })).toEqual([]);
  });

  it('envoie la ville vide à null et laisse le reste aux valeurs par défaut de l’API', () => {
    expect(
      toQuickCustomerPayload(
        { type: 'INDIVIDUAL', name: ' Rakoto ', phone: '034 12 345 67', city: ' ' },
        false,
      ),
    ).toEqual({
      type: 'INDIVIDUAL',
      name: 'Rakoto',
      phone: '034 12 345 67',
      city: null,
      confirmDuplicate: false,
    });
  });
});
