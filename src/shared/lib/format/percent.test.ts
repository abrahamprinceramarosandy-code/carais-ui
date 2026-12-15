import { describe, expect, it } from 'vitest';
import { formatPercent } from './percent';

const NBSP = String.fromCharCode(0xa0);

describe('formatPercent', () => {
  it('écrit un pourcentage à la française', () => {
    expect(formatPercent(20)).toBe(`20${NBSP}%`);
    expect(formatPercent(12.5)).toBe(`12,5${NBSP}%`);
    expect(formatPercent(5.25)).toBe(`5,25${NBSP}%`);
  });
});
