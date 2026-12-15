import { describe, expect, it } from 'vitest';
import { stockLevelPercent } from './stock-level';

describe('stockLevelPercent', () => {
  it('est vide en rupture', () => {
    expect(stockLevelPercent(0, 10)).toBe(0);
    expect(stockLevelPercent(-2, 10)).toBe(0);
  });

  it('est pleine à deux fois le seuil et au-delà', () => {
    expect(stockLevelPercent(20, 10)).toBe(100);
    expect(stockLevelPercent(120, 30)).toBe(100);
  });

  it('est proportionnelle sous deux fois le seuil', () => {
    expect(stockLevelPercent(8, 40)).toBe(10);
    expect(stockLevelPercent(5, 10)).toBe(25);
  });

  it('est pleine sans seuil dès qu’il reste du stock', () => {
    expect(stockLevelPercent(3, 0)).toBe(100);
  });
});
