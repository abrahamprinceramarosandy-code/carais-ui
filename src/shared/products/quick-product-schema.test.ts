import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  createQuickProductSchema,
  EMPTY_QUICK_PRODUCT,
  type QuickProductValues,
  toQuickProductPayload,
} from './quick-product-schema';

// Les messages ne sont pas testés ici : la clé suffit
const t = ((key: string) => key) as unknown as TFunction;
const schema = createQuickProductSchema(t);

const valid: QuickProductValues = {
  name: ' Ciment 50 kg ',
  reference: ' CIM-50 ',
  unitId: 'u-sac',
  salePrice: 36000,
  purchasePrice: null,
};

describe('quick-product-schema', () => {
  it('exige le nom, la référence et l’unité', () => {
    const result = schema.safeParse(EMPTY_QUICK_PRODUCT);
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['name', 'reference', 'unitId']));
  });

  it('accepte des prix vides', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it('refuse un prix négatif ou décimal', () => {
    expect(schema.safeParse({ ...valid, salePrice: -1 }).success).toBe(false);
    expect(schema.safeParse({ ...valid, salePrice: 10.5 }).success).toBe(false);
  });

  it('envoie un prix vide à 0, jamais null', () => {
    expect(toQuickProductPayload(valid, { sale: true, purchase: true })).toEqual({
      name: 'Ciment 50 kg',
      reference: 'CIM-50',
      unitId: 'u-sac',
      salePrice: 36000,
      purchasePrice: 0,
    });
  });

  it('n’envoie pas un prix que le rôle ne voit pas', () => {
    const payload = toQuickProductPayload(valid, { sale: false, purchase: true });
    expect(payload).not.toHaveProperty('salePrice');
    expect(payload.purchasePrice).toBe(0);
  });
});
