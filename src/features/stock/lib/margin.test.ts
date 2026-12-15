import { describe, expect, it } from 'vitest';
import { formatRateTenths, marginPreview } from './margin';

describe('marginPreview', () => {
  it('calcule la marge et son taux sur le prix de vente, en entiers', () => {
    expect(marginPreview(1800, 1200)).toEqual({ amount: 600, rateTenths: 333 });
    expect(marginPreview(36000, 30000)).toEqual({ amount: 6000, rateTenths: 167 });
  });

  it('gère une marge négative', () => {
    expect(marginPreview(1000, 1200)).toEqual({ amount: -200, rateTenths: -200 });
  });

  it('ne calcule pas de taux pour un prix de vente nul', () => {
    expect(marginPreview(0, 500)).toEqual({ amount: -500, rateTenths: null });
  });

  it('renvoie null si un prix manque (ou est masqué pour le rôle)', () => {
    expect(marginPreview(null, 1200)).toBeNull();
    expect(marginPreview(1800, null)).toBeNull();
  });
});

describe('formatRateTenths', () => {
  it('affiche une décimale', () => {
    expect(formatRateTenths(333)).toBe('33,3');
    expect(formatRateTenths(1000)).toBe('100,0');
    expect(formatRateTenths(-200)).toBe('-20,0');
    expect(formatRateTenths(5)).toBe('0,5');
  });
});
