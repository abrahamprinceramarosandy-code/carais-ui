import '@/shared/i18n';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n';
import { createAdjustmentSchema } from './adjustment-schema';

const t = i18n.getFixedT('fr', 'stock');
const tc = i18n.getFixedT('fr', 'common');
const schema = createAdjustmentSchema(t, tc, { stockQuantity: 8, unit: 'Kg', allowDecimals: true });

describe('createAdjustmentSchema', () => {
  it('envoie une quantité positive pour un ajout', () => {
    expect(schema.parse({ direction: 'add', quantity: '12', reason: 'Correction' })).toEqual({
      quantity: 12,
      reason: 'Correction',
    });
  });

  it('envoie une quantité négative pour un retrait', () => {
    expect(schema.parse({ direction: 'remove', quantity: '2,5', reason: ' Casse ' })).toEqual({
      quantity: -2.5,
      reason: 'Casse',
    });
  });

  it('refuse un retrait supérieur au stock', () => {
    const result = schema.safeParse({ direction: 'remove', quantity: '9', reason: 'Perte' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain('8');
  });

  it('exige un motif et une quantité supérieure à zéro', () => {
    expect(schema.safeParse({ direction: 'add', quantity: '0', reason: 'x' }).success).toBe(false);
    expect(schema.safeParse({ direction: 'add', quantity: '3', reason: '  ' }).success).toBe(false);
    expect(schema.safeParse({ direction: 'add', quantity: '1,2345', reason: 'x' }).success).toBe(false);
  });

  it('unité entière : refuse 1,5 avec le message de l’API, accepte 2', () => {
    const integer = createAdjustmentSchema(t, tc, { stockQuantity: 8, unit: 'Sac', allowDecimals: false });
    const result = integer.safeParse({ direction: 'add', quantity: '1,5', reason: 'Correction' });
    // Espaces insécables de la typographie française ramenées à des espaces pour la comparaison
    expect(result.error?.issues[0]?.message.replace(/\s/g, ' ')).toBe(
      'Quantité entière attendue : l’unité « Sac » ne se fractionne pas.',
    );
    expect(integer.parse({ direction: 'remove', quantity: '2', reason: 'Casse' })).toEqual({
      quantity: -2,
      reason: 'Casse',
    });
  });
});
