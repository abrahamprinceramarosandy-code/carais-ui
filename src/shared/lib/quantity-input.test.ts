import { describe, expect, it } from 'vitest';
import { addQuantities, parseQuantityInput, quantityInputMode } from './quantity-input';

describe('parseQuantityInput', () => {
  it('lit les entiers et les décimales (virgule ou point)', () => {
    expect(parseQuantityInput('12')).toEqual({ ok: true, value: 12 });
    expect(parseQuantityInput('2,5')).toEqual({ ok: true, value: 2.5 });
    expect(parseQuantityInput('0.125')).toEqual({ ok: true, value: 0.125 });
    expect(parseQuantityInput(' 1 250 ')).toEqual({ ok: true, value: 1250 });
  });

  it('renvoie null pour un champ vide', () => {
    expect(parseQuantityInput('')).toEqual({ ok: true, value: null });
  });

  it('refuse le négatif, les lettres et plus de 3 décimales', () => {
    expect(parseQuantityInput('-3')).toEqual({ ok: false, reason: 'format' });
    expect(parseQuantityInput('abc')).toEqual({ ok: false, reason: 'format' });
    expect(parseQuantityInput('1,2345')).toEqual({ ok: false, reason: 'format' });
    expect(parseQuantityInput('1,2,3')).toEqual({ ok: false, reason: 'format' });
  });

  it('unité entière : refuse la virgule, accepte « 2,0 » (règle de l’API, 21/10)', () => {
    expect(parseQuantityInput('2,5', false)).toEqual({ ok: false, reason: 'decimals' });
    expect(parseQuantityInput('0,001', false)).toEqual({ ok: false, reason: 'decimals' });
    expect(parseQuantityInput('12', false)).toEqual({ ok: true, value: 12 });
    expect(parseQuantityInput('2,0', false)).toEqual({ ok: true, value: 2 });
    expect(parseQuantityInput('', false)).toEqual({ ok: true, value: null });
    expect(parseQuantityInput('abc', false)).toEqual({ ok: false, reason: 'format' });
  });
});

describe('quantityInputMode', () => {
  it('clavier sans virgule pour une unité entière', () => {
    expect(quantityInputMode(false)).toBe('numeric');
    expect(quantityInputMode(true)).toBe('decimal');
  });
});

describe('addQuantities', () => {
  it('évite les erreurs d’arrondi flottant', () => {
    expect(addQuantities(0.1, 0.2)).toBe(0.3);
    expect(addQuantities(10, -2.5)).toBe(7.5);
    expect(addQuantities(1.005, 0.001)).toBe(1.006);
  });
});
