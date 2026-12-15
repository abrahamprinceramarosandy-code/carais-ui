/**
 * Évolution en % par rapport à la période précédente (valeurs de l'API), arrondie à l'entier :
 * 18 400 000 contre 16 428 571 → 12. Sans montant précédent, pas de comparaison possible : null.
 */
export function variationPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) * 100) / previous);
}
