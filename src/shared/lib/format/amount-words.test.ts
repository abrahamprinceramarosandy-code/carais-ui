import { describe, expect, it } from 'vitest';
import { amountInWords, numberToWords } from './amount-words';

describe('numberToWords', () => {
  it.each([
    [0, 'zéro'],
    [1, 'un'],
    [16, 'seize'],
    [17, 'dix-sept'],
    [21, 'vingt et un'],
    [22, 'vingt-deux'],
    [70, 'soixante-dix'],
    [71, 'soixante et onze'],
    [77, 'soixante-dix-sept'],
    [80, 'quatre-vingts'],
    [81, 'quatre-vingt-un'],
    [90, 'quatre-vingt-dix'],
    [91, 'quatre-vingt-onze'],
    [99, 'quatre-vingt-dix-neuf'],
    [100, 'cent'],
    [101, 'cent un'],
    [200, 'deux cents'],
    [201, 'deux cent un'],
    [1000, 'mille'],
    [1800, 'mille huit cents'],
    [2000, 'deux mille'],
    [80000, 'quatre-vingt mille'],
    [200000, 'deux cent mille'],
    [80845, 'quatre-vingt mille huit cent quarante-cinq'],
    [1_000_000, 'un million'],
    [2_480_000, 'deux millions quatre cent quatre-vingt mille'],
    [200_000_000, 'deux cents millions'],
    [80_000_000, 'quatre-vingts millions'],
    [1_000_000_000, 'un milliard'],
    [3_250_000_021, 'trois milliards deux cent cinquante millions vingt et un'],
  ])('%i → %s', (value, words) => {
    expect(numberToWords(value)).toBe(words);
  });
});

describe('amountInWords', () => {
  it('écrit le montant comme le PDF de l’API (« Mille huit cents ariary »)', () => {
    expect(amountInWords(1800, 0)).toBe('Mille huit cents ariary');
  });

  it('ne garde que la partie entière quand la devise a des décimales', () => {
    expect(amountInWords(125050, 2, 'euros')).toBe('Mille deux cent cinquante euros');
  });
});
