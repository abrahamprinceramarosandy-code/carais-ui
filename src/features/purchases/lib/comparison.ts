import type { ComparisonSupplier, PriceRequestComparison } from '../api/types';

export interface RankedOffers {
  /** Fournisseurs qui ont chiffré au moins un produit, dans l'ordre de l'API (colonnes du tableau par produit). */
  answered: ComparisonSupplier[];
  /** Les mêmes : ceux qui chiffrent tout d'abord, puis du moins cher au plus cher (cartes des offres). */
  ranked: ComparisonSupplier[];
  /** Pas encore de réponse, refus ou réponse sans aucun prix. */
  others: ComparisonSupplier[];
  /** Moins cher selon l'API (parmi ceux qui chiffrent tout), sinon la première offre. */
  bestId: string | undefined;
}

export function rankOffers(comparison: PriceRequestComparison): RankedOffers {
  const answered = comparison.suppliers.filter(
    (supplier) => supplier.status === 'ANSWERED' && supplier.quotedLines > 0,
  );
  const others = comparison.suppliers.filter((supplier) => !answered.includes(supplier));
  const ranked = [...answered].sort((a, b) => Number(b.complete) - Number(a.complete) || a.total - b.total);
  return { answered, ranked, others, bestId: comparison.cheapest?.supplierId ?? ranked[0]?.supplierId };
}
