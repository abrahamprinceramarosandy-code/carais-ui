import { describe, expect, it } from 'vitest';
import { formatQuantity, formatQuantityWithUnit } from './quantity';

const s = (text: string) => text.replaceAll(' ', String.fromCharCode(0xa0));

describe('formatQuantity', () => {
  it('formate les entiers avec séparateur de milliers', () => {
    expect(formatQuantity(0)).toBe('0');
    expect(formatQuantity(1250)).toBe(s('1 250'));
  });

  it('garde jusqu’à 3 décimales (kg, litres)', () => {
    expect(formatQuantity(2.5)).toBe('2,5');
    expect(formatQuantity(0.125)).toBe('0,125');
    expect(formatQuantity(1.23456)).toBe('1,235');
  });

  it('affiche un vrai signe moins et, si demandé, un signe plus', () => {
    expect(formatQuantity(-3)).toBe('−3');
    expect(formatQuantity(12, { signed: true })).toBe('+12');
    expect(formatQuantity(0, { signed: true })).toBe('0');
  });
});

describe('formatQuantityWithUnit', () => {
  it('colle la quantité et l’unité (espace insécable)', () => {
    expect(formatQuantityWithUnit(132, 'Pièce')).toBe(s('132 Pièce'));
    expect(formatQuantityWithUnit(-2, 'Sac', { signed: true })).toBe(s('−2 Sac'));
  });
});
