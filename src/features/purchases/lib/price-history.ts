import type { PurchasePrice } from '../api/types';

/** Les `count` derniers prix payés, du plus ancien au plus récent (l'API les renvoie du plus récent au plus ancien). */
export function recentPrices(history: readonly PurchasePrice[], count = 3): PurchasePrice[] {
  return [...history].sort((a, b) => a.priceDate.localeCompare(b.priceDate)).slice(-count);
}

/** Dernier prix payé (le plus récent), ou null sans historique. */
export function lastPrice(history: readonly PurchasePrice[]): PurchasePrice | null {
  return recentPrices(history, 1)[0] ?? null;
}
