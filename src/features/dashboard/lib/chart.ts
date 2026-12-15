import type { SalesChartPoint } from '../api/types';

export interface MonthBar {
  /** Début du mois (date renvoyée par l'API). */
  date: string;
  revenue: number;
  /** Même mois un an plus tôt ; null si l'API ne le fournit pas. */
  previous: number | null;
}

/**
 * Découpe les 24 mois de l'API en 12 mois récents, chacun avec le même mois de l'année précédente.
 * Les points sont classés par date ; les valeurs restent celles de
 * l'API.
 */
export function monthBars(points: readonly SalesChartPoint[]): MonthBar[] {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const recent = sorted.slice(-12);
  const byMonth = new Map(sorted.map((point) => [point.date.slice(0, 7), point.revenue]));
  return recent.map((point) => {
    const year = Number(point.date.slice(0, 4)) - 1;
    const key = `${String(year)}${point.date.slice(4, 7)}`;
    return { date: point.date, revenue: point.revenue, previous: byMonth.get(key) ?? null };
  });
}

/** Comparaison affichée seulement si l'année précédente a au moins une vente. */
export function hasComparison(bars: readonly MonthBar[]): boolean {
  return bars.some((bar) => (bar.previous ?? 0) > 0);
}

/**
 * Haut de l'axe arrondi à une valeur ronde (1, 2, 2,5, 5 × 10ⁿ) au-dessus du maximum, pour des graduations
 * lisibles : 594 050 → 1 000 000 ; 18 400 000 → 20 000 000.
 */
export function niceCeiling(max: number): number {
  if (max <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= max) ?? 10;
  return step * magnitude;
}
