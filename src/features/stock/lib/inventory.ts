import type { StatusKey } from '@/shared/ui/status/status-map';
import type { InventoryLine, InventoryStatus } from '../api/types';

export const INVENTORY_STATUS_BADGE: Record<InventoryStatus, StatusKey> = {
  IN_PROGRESS: 'inventoryInProgress',
  VALIDATED: 'inventoryValidated',
  CANCELLED: 'inventoryCancelled',
};

export type LineFilter = 'all' | 'toCount' | 'discrepancies';

/** Écart renvoyé par l'API (null tant que la ligne n'est pas comptée). */
export function lineDifference(line: InventoryLine): number | null {
  return line.countedQuantity == null ? null : (line.difference ?? null);
}

export function differenceBadge(difference: number): StatusKey {
  if (difference === 0) return 'countExact';
  return difference < 0 ? 'countMissing' : 'countSurplus';
}

const isCounted = (line: InventoryLine) => line.countedQuantity != null;

/**
 * Écart enregistré sans motif : l'API accepte le comptage et n'exige le motif qu'à la validation
 * (422 « 1 écart(s) sans motif »).
 */
export function isMissingReason(line: InventoryLine): boolean {
  const difference = lineDifference(line);
  return difference !== null && difference !== 0 && !line.reason?.trim();
}

export interface InventoryProgress {
  total: number;
  counted: number;
  remaining: number;
  discrepancies: number;
  /** Écarts dont le motif reste à indiquer avant la validation. */
  missingReasons: number;
}

export function inventoryProgress(lines: readonly InventoryLine[]): InventoryProgress {
  const counted = lines.filter(isCounted).length;
  const discrepancies = lines.filter((line) => {
    const difference = lineDifference(line);
    return difference !== null && difference !== 0;
  }).length;
  return {
    total: lines.length,
    counted,
    remaining: lines.length - counted,
    discrepancies,
    missingReasons: lines.filter(isMissingReason).length,
  };
}

/** Validation possible : tout est compté et chaque écart a son motif. */
export function canValidate(lines: readonly InventoryLine[]): boolean {
  const progress = inventoryProgress(lines);
  return progress.total > 0 && progress.remaining === 0 && progress.missingReasons === 0;
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Recherche insensible aux accents sur le nom et la référence. */
export function filterLines(
  lines: readonly InventoryLine[],
  filter: LineFilter,
  search: string,
): InventoryLine[] {
  const query = normalize(search.trim());
  return lines.filter((line) => {
    if (query && !normalize(`${line.name} ${line.reference}`).includes(query)) return false;
    if (filter === 'toCount') return !isCounted(line);
    if (filter === 'discrepancies') {
      const difference = lineDifference(line);
      return difference !== null && difference !== 0;
    }
    return true;
  });
}
