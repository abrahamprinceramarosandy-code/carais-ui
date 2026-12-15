import { describe, expect, it } from 'vitest';
import { parsePercent, percentToInput } from './percent-input';

describe('parsePercent', () => {
  it('lit un taux entier ou décimal, virgule ou point', () => {
    expect(parsePercent('20')).toBe(20);
    expect(parsePercent('20,5')).toBe(20.5);
    expect(parsePercent('12.25')).toBe(12.25);
    expect(parsePercent(' 0 ')).toBe(0);
    expect(parsePercent('100')).toBe(100);
  });

  it('vide → null', () => {
    expect(parsePercent('')).toBeNull();
    expect(parsePercent('  ')).toBeNull();
  });

  it('refuse plus de 100, plus de 2 décimales, les négatifs et le texte', () => {
    expect(parsePercent('101')).toBeUndefined();
    expect(parsePercent('100,5')).toBeUndefined();
    expect(parsePercent('1,234')).toBeUndefined();
    expect(parsePercent('-5')).toBeUndefined();
    expect(parsePercent('vingt')).toBeUndefined();
  });
});

describe('percentToInput', () => {
  it('affiche la virgule décimale', () => {
    expect(percentToInput(20.5)).toBe('20,5');
    expect(percentToInput(20)).toBe('20');
  });
});
