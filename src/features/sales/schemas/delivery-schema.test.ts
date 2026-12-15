import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { SalesOrderLine } from '../api/types';
import { createDeliverySchema, defaultQuantities, deliveryChoices, toDeliveryLines } from './delivery-schema';

const t = ((key: string) => key) as unknown as TFunction<'sales'>;

const line = (id: string, quantity: number, delivered = 0, prepared = 0): SalesOrderLine => ({
  id,
  position: 1,
  productId: `p-${id}`,
  description: `Article ${id}`,
  quantity,
  deliveredQuantity: delivered,
  preparedQuantity: prepared,
  remainingQuantity: quantity - delivered,
  unitLabel: 'Sac',
  unitPrice: 1000,
  vatRate: 0,
  lineSubtotal: quantity * 1000,
  lineVat: 0,
  lineTotal: quantity * 1000,
});

describe('deliveryChoices', () => {
  it('propose le reste à préparer et écarte les lignes terminées', () => {
    const choices = deliveryChoices([line('a', 3, 1), line('b', 2, 2), line('c', 5, 0, 5)]);
    expect(choices.map((choice) => [choice.salesOrderLineId, choice.max])).toEqual([['a', 2]]);
  });

  it('en modification, ajoute le contenu du BL au reste', () => {
    const choices = deliveryChoices([line('a', 5, 0, 2)], new Map([['a', 2]]));
    expect(choices[0]?.max).toBe(5);
  });
});

describe('defaultQuantities', () => {
  it('création : tout livrer ; modification : quantités du BL', () => {
    const choices = deliveryChoices([line('a', 2.5), line('b', 4)]);
    expect(defaultQuantities(choices)).toEqual(['2,5', '4']);
    expect(defaultQuantities(choices, new Map([['a', 1]]))).toEqual(['1', '0']);
  });
});

describe('createDeliverySchema', () => {
  const choices = deliveryChoices([line('a', 2), line('b', 4)]);
  const schema = createDeliverySchema(t, choices);
  const issues = (quantities: string[]) =>
    schema
      .safeParse({ deliveryDate: '2026-10-20', notes: '', quantities })
      .error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

  it('accepte une livraison partielle', () => {
    expect(issues(['1', '0'])).toEqual([]);
  });

  it('refuse plus que le reste, une saisie invalide, ou rien du tout', () => {
    expect(issues(['3', '0'])).toEqual(['quantities.0:orders.deliver.over']);
    expect(issues(['abc', '1'])).toEqual(['quantities.0:orders.deliver.invalid']);
    expect(issues(['0', ''])).toEqual(['quantities:orders.deliver.nothing']);
  });
});

describe('toDeliveryLines', () => {
  it('n’envoie que les quantités positives', () => {
    const choices = deliveryChoices([line('a', 2), line('b', 4)]);
    expect(toDeliveryLines(choices, ['0', '2,5'])).toEqual([{ salesOrderLineId: 'b', quantity: 2.5 }]);
  });
});

describe('createDeliverySchema : unité entière (allowDecimals, 21/10)', () => {
  it('refuse 1,5 Sac avec le message de l’API, accepte 1,5 kg', () => {
    const tc = ((key: string, options?: { unit?: string }) =>
      `${key}:${options?.unit ?? ''}`) as unknown as TFunction;
    const choices = deliveryChoices([line('a', 4), line('b', 4)]);
    const units = new Map([
      ['p-a', { name: 'Sac', allowDecimals: false }],
      ['p-b', { name: 'Kg', allowDecimals: true }],
    ]);
    const schema = createDeliverySchema(t, choices, { tc, unitOf: (id) => units.get(id) });
    const result = schema.safeParse({ deliveryDate: '2026-10-21', notes: '', quantities: ['1,5', '1,5'] });
    expect(result.error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`)).toEqual([
      'quantities.0:quantity.integerOnly:Sac',
    ]);
  });
});
