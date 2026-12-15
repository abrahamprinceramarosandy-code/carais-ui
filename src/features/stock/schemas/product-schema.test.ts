import '@/shared/i18n';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n';
import { createProductSchema, EMPTY_PRODUCT } from './product-schema';

const t = i18n.getFixedT('fr', 'stock');
const tc = i18n.getFixedT('fr', 'common');
const units = [
  { id: 'u-sac', name: 'Sac', allowDecimals: false },
  { id: 'u-kg', name: 'Kg', allowDecimals: true },
];
const schema = createProductSchema(t, tc, units);
const base = { ...EMPTY_PRODUCT, reference: 'CIM-50', name: 'Ciment 50 kg' };

describe('createProductSchema : quantités selon l’unité (allowDecimals, 21/10)', () => {
  it('unité entière : refuse un seuil ou un stock de départ à virgule', () => {
    const result = schema.safeParse({
      ...base,
      unitId: 'u-sac',
      alertThreshold: '2,5',
      initialStock: '10,5',
    });
    const messages = result.error?.issues.map((issue) => [
      issue.path.join('.'),
      issue.message.replace(/\s/g, ' '),
    ]);
    expect(messages).toEqual([
      ['alertThreshold', 'Quantité entière attendue : l’unité « Sac » ne se fractionne pas.'],
      ['initialStock', 'Quantité entière attendue : l’unité « Sac » ne se fractionne pas.'],
    ]);
  });

  it('unité entière : accepte les nombres entiers', () => {
    expect(
      schema.safeParse({ ...base, unitId: 'u-sac', alertThreshold: '5', initialStock: '40' }).success,
    ).toBe(true);
  });

  it('unité décimale : accepte la virgule', () => {
    expect(
      schema.safeParse({ ...base, unitId: 'u-kg', alertThreshold: '2,5', initialStock: '7,25' }).success,
    ).toBe(true);
  });
});
