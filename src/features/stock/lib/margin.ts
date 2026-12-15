export interface MarginPreview {
  /** Marge unitaire en plus petite unité de la devise (entier). */
  amount: number;
  /** Taux de marge sur le prix de vente, en dixièmes de pourcent (entier : 333 = 33,3 %). */
  rateTenths: number | null;
}

/** Aperçu pendant la saisie, en entiers uniquement (le backend reste la référence). */
export function marginPreview(salePrice: number | null, purchasePrice: number | null): MarginPreview | null {
  if (salePrice === null || purchasePrice === null) return null;
  const amount = salePrice - purchasePrice;
  const rateTenths = salePrice > 0 ? Math.round((amount * 1000) / salePrice) : null;
  return { amount, rateTenths };
}

/** 333 → « 33,3 » */
export function formatRateTenths(rateTenths: number): string {
  const sign = rateTenths < 0 ? '-' : '';
  const absolute = Math.abs(rateTenths);
  return `${sign}${String(Math.trunc(absolute / 10))},${String(absolute % 10)}`;
}
