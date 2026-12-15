import { describe, expect, it } from 'vitest';
import type { SalesChartPoint } from '../api/types';
import { hasComparison, monthBars, niceCeiling } from './chart';

const point = (date: string, revenue: number): SalesChartPoint => ({
  date: `${date}-01T00:00:00.000Z`,
  revenue,
  collected: 0,
  invoiceCount: 0,
});

// 24 mois : novembre 2024 → octobre 2026
const months = Array.from({ length: 24 }, (_, index) => {
  const month = 10 + index; // novembre 2024 = index 0
  const year = 2024 + Math.floor(month / 12);
  return `${String(year)}-${String((month % 12) + 1).padStart(2, '0')}`;
});

describe('monthBars', () => {
  it('garde les 12 derniers mois, chacun avec le même mois un an plus tôt', () => {
    const points = months.map((month, index) => point(month, (index + 1) * 1000));
    const bars = monthBars(points);
    expect(bars).toHaveLength(12);
    expect(bars[0]).toEqual({ date: '2025-11-01T00:00:00.000Z', revenue: 13_000, previous: 1000 });
    expect(bars[11]).toEqual({ date: '2026-10-01T00:00:00.000Z', revenue: 24_000, previous: 12_000 });
  });

  it('accepte des points dans le désordre et un historique incomplet', () => {
    const bars = monthBars([point('2026-10', 500), point('2026-09', 300)]);
    expect(bars.map((bar) => bar.revenue)).toEqual([300, 500]);
    expect(bars.every((bar) => bar.previous === null)).toBe(true);
  });
});

describe('hasComparison', () => {
  it('comparaison seulement si l’année précédente a des ventes', () => {
    expect(hasComparison([{ date: 'x', revenue: 10, previous: 0 }])).toBe(false);
    expect(hasComparison([{ date: 'x', revenue: 10, previous: null }])).toBe(false);
    expect(hasComparison([{ date: 'x', revenue: 10, previous: 5 }])).toBe(true);
  });
});

describe('niceCeiling', () => {
  it('arrondit le haut de l’axe à une valeur ronde', () => {
    expect(niceCeiling(594_050)).toBe(1_000_000);
    expect(niceCeiling(18_400_000)).toBe(20_000_000);
    expect(niceCeiling(230_000)).toBe(250_000);
    expect(niceCeiling(5000)).toBe(5000);
    expect(niceCeiling(0)).toBe(1);
  });
});
