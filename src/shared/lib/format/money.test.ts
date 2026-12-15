import { describe, expect, it } from 'vitest';
import { formatAmount, formatMoney, formatMoneyCompact } from './money';

const NBSP = String.fromCharCode(0xa0);
const s = (text: string) => text.replaceAll(' ', NBSP);

describe('formatMoney', () => {
  it('formate l’Ariary sans décimales avec des espaces insécables', () => {
    expect(formatMoney(1250000, 0)).toBe(s('1 250 000 Ar'));
    expect(formatMoney(1500, 0)).toBe(s('1 500 Ar'));
    expect(formatMoney(999, 0)).toBe(s('999 Ar'));
  });

  it('formate zéro', () => {
    expect(formatMoney(0, 0)).toBe(s('0 Ar'));
    expect(formatMoney(0, 2, '€')).toBe(s('0,00 €'));
  });

  it('gère les devises à décimales en entiers', () => {
    expect(formatMoney(123456, 2, '€')).toBe(s('1 234,56 €'));
    expect(formatMoney(5, 2, '€')).toBe(s('0,05 €'));
    expect(formatMoney(100, 2, '€')).toBe(s('1,00 €'));
  });

  it('formate les montants négatifs', () => {
    expect(formatMoney(-1500, 0)).toBe(s('-1 500 Ar'));
    expect(formatMoney(-5, 2, '€')).toBe(s('-0,05 €'));
  });

  it('reste exact sur de très grands montants', () => {
    expect(formatMoney(9007199254740991, 0)).toBe(s('9 007 199 254 740 991 Ar'));
  });

  it('refuse un montant non entier ou des décimales invalides', () => {
    expect(() => formatMoney(10.5, 0)).toThrow(RangeError);
    expect(() => formatMoney(10, -1)).toThrow(RangeError);
  });
});

describe('formatMoneyCompact', () => {
  const plain = (text: string) => text.replace(/\s/g, ' ');

  it('abrège en k, M et Md (maquette 08 : « 18,4 M Ar »)', () => {
    expect(plain(formatMoneyCompact(18_400_000, 0))).toBe('18,4 M Ar');
    expect(plain(formatMoneyCompact(350_000, 0))).toBe('350 k Ar');
    expect(plain(formatMoneyCompact(1_250_000_000, 0))).toBe('1,3 Md Ar');
    expect(plain(formatMoneyCompact(999, 0))).toBe('999 Ar');
    expect(plain(formatMoneyCompact(0, 0))).toBe('0 Ar');
  });

  it('tient compte des décimales de la devise', () => {
    expect(plain(formatMoneyCompact(123_456_789, 2, '€'))).toBe('1,2 M €');
  });

  it('refuse un montant non entier', () => {
    expect(() => formatMoneyCompact(1.5, 0)).toThrow(RangeError);
  });
});

describe('formatAmount', () => {
  it('montant sans la devise, mêmes règles que formatMoney', () => {
    expect(formatAmount(1_250_000, 0).replace(/\s/g, ' ')).toBe('1 250 000');
    expect(formatAmount(-123_456, 2).replace(/\s/g, ' ')).toBe('-1 234,56');
  });
});
