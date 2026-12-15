import type { StatusKey } from '@/shared/ui/status/status-map';
import type { StockStatus } from '../api/types';

export const STOCK_STATUS_BADGE: Record<StockStatus, StatusKey> = {
  IN_STOCK: 'stockInStock',
  LOW: 'stockLow',
  OUT: 'stockOut',
};

export const STOCK_BAR_COLOR: Record<StockStatus, string> = {
  IN_STOCK: 'bg-success',
  LOW: 'bg-warning',
  OUT: 'bg-danger',
};

/**
 * Remplissage de la jauge (affichage seulement) : la jauge est pleine à deux fois le seuil d'alerte.
 * Sans seuil, elle est pleine dès qu'il reste du stock.
 */
export function stockLevelPercent(quantity: number, threshold: number): number {
  if (quantity <= 0) return 0;
  if (threshold <= 0) return 100;
  return Math.min(100, Math.round((quantity * 100) / (threshold * 2)));
}
