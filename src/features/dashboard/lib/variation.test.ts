import { describe, expect, it } from 'vitest';
import { variationPercent } from './variation';

describe('variationPercent', () => {
  it('évolution arrondie à l’entier, en hausse ou en baisse', () => {
    expect(variationPercent(18_400_000, 16_428_571)).toBe(12);
    expect(variationPercent(800_000, 1_000_000)).toBe(-20);
    expect(variationPercent(1_000_000, 1_000_000)).toBe(0);
  });

  it('sans montant sur la période précédente : pas de comparaison', () => {
    expect(variationPercent(594_050, 0)).toBeNull();
  });
});
