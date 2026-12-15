const NBSP = String.fromCharCode(0xa0);

/** 12.5 → « 12,5 % » (virgule décimale, espace insécable avant %). */
export function formatPercent(value: number): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value).replace(/\s/g, NBSP)}${NBSP}%`;
}
