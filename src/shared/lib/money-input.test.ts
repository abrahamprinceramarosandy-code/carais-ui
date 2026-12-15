import { describe, expect, it } from 'vitest';
import { formatMoneyInput, formatTypingMoney, parseMoneyInput } from './money-input';

const s = (text: string) => text.replaceAll(' ', String.fromCharCode(0xa0));

describe('parseMoneyInput', () => {
  it('lit un montant en Ariary avec espaces', () => {
    expect(parseMoneyInput('1 250 000', 0)).toEqual({ ok: true, value: 1250000 });
    expect(parseMoneyInput(s('5 000 000'), 0)).toEqual({ ok: true, value: 5000000 });
  });

  it('renvoie null pour un champ vide', () => {
    expect(parseMoneyInput('  ', 0)).toEqual({ ok: true, value: null });
  });

  it('convertit les décimales en entier sans flottant', () => {
    expect(parseMoneyInput('12,5', 2)).toEqual({ ok: true, value: 1250 });
    expect(parseMoneyInput('0.07', 2)).toEqual({ ok: true, value: 7 });
    expect(parseMoneyInput('19,99', 2)).toEqual({ ok: true, value: 1999 });
  });

  it('refuse les décimales en trop et les saisies invalides', () => {
    expect(parseMoneyInput('10,5', 0)).toEqual({ ok: false });
    expect(parseMoneyInput('1,234', 2)).toEqual({ ok: false });
    expect(parseMoneyInput('12a', 0)).toEqual({ ok: false });
    expect(parseMoneyInput(',', 2)).toEqual({ ok: false });
  });

  it('refuse le négatif sauf autorisation', () => {
    expect(parseMoneyInput('-500', 0)).toEqual({ ok: false });
    expect(parseMoneyInput('-500', 0, true)).toEqual({ ok: true, value: -500 });
  });

  it('refuse un montant hors des entiers sûrs', () => {
    expect(parseMoneyInput('99999999999999999999', 0)).toEqual({ ok: false });
  });
});

describe('formatTypingMoney', () => {
  it('groupe les milliers pendant la frappe', () => {
    expect(formatTypingMoney('1250000')).toBe(s('1 250 000'));
    expect(formatTypingMoney(s('12 5000'))).toBe(s('125 000'));
  });

  it('garde la partie décimale telle que tapée', () => {
    expect(formatTypingMoney('1250,')).toBe(s('1 250,'));
    expect(formatTypingMoney('1250.5')).toBe(s('1 250,5'));
  });

  it('retire les zéros de tête et garde le signe', () => {
    expect(formatTypingMoney('0050')).toBe('50');
    expect(formatTypingMoney('-1500')).toBe(s('-1 500'));
  });
});

describe('formatMoneyInput', () => {
  it('groupe les milliers', () => {
    expect(formatMoneyInput(1250000, 0)).toBe(s('1 250 000'));
    expect(formatMoneyInput(0, 0)).toBe('0');
    expect(formatMoneyInput(null, 0)).toBe('');
  });

  it('affiche les décimales', () => {
    expect(formatMoneyInput(1250, 2)).toBe('12,50');
    expect(formatMoneyInput(7, 2)).toBe('0,07');
    expect(formatMoneyInput(-123456, 2)).toBe(s('-1 234,56'));
  });
});
