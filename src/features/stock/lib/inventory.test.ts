import { describe, expect, it } from 'vitest';
import type { InventoryLine } from '../api/types';
import {
  canValidate,
  differenceBadge,
  filterLines,
  inventoryProgress,
  isMissingReason,
  lineDifference,
} from './inventory';

function line(
  id: string,
  name: string,
  theoretical: number,
  counted: number | null = null,
  reason: string | null = counted !== null && counted !== theoretical ? 'Casse' : null,
): InventoryLine {
  return {
    id,
    productId: `p-${id}`,
    reference: `REF-${id.toUpperCase()}`,
    allowDecimals: true,
    name,
    unit: 'Pièce',
    theoreticalQuantity: theoretical,
    countedQuantity: counted,
    difference: counted === null ? null : counted - theoretical,
    reason,
    countedAt: counted === null ? null : '2026-10-18T07:00:00Z',
  };
}

const ciment = line('a', 'Ciment 50 kg', 208, 205); // écart -3 avec motif
const fer = line('b', 'Fer à béton 10 mm', 120, 120); // juste
const brouette = line('c', 'Brouette renforcée', 12); // à compter
const pelle = line('d', 'Pelle carrée', 24); // à compter
const lines = [ciment, fer, brouette, pelle];

describe('lineDifference', () => {
  it('prend l’écart de l’API, null tant que la ligne n’est pas comptée', () => {
    expect(lineDifference(ciment)).toBe(-3);
    expect(lineDifference(fer)).toBe(0);
    expect(lineDifference(brouette)).toBeNull();
  });
});

describe('differenceBadge', () => {
  it('donne Juste, Manque ou Surplus', () => {
    expect(differenceBadge(0)).toBe('countExact');
    expect(differenceBadge(-3)).toBe('countMissing');
    expect(differenceBadge(2)).toBe('countSurplus');
  });
});

describe('isMissingReason (comptage enregistré, motif exigé à la validation depuis le 21/10)', () => {
  it('signale un écart enregistré sans motif, pas une ligne juste ni une ligne à compter', () => {
    expect(isMissingReason(line('e', 'Clous', 50, 48, null))).toBe(true);
    expect(isMissingReason(line('f', 'Vis', 50, 48, '   '))).toBe(true);
    expect(isMissingReason(ciment)).toBe(false);
    expect(isMissingReason(fer)).toBe(false);
    expect(isMissingReason(brouette)).toBe(false);
  });
});

describe('inventoryProgress', () => {
  it('compte les lignes comptées, restantes, les écarts et les motifs manquants', () => {
    expect(inventoryProgress(lines)).toEqual({
      total: 4,
      counted: 2,
      remaining: 2,
      discrepancies: 1,
      missingReasons: 0,
    });
    expect(inventoryProgress([...lines, line('e', 'Clous', 50, 48, null)])).toMatchObject({
      counted: 3,
      discrepancies: 2,
      missingReasons: 1,
    });
  });
});

describe('canValidate', () => {
  it('refuse tant qu’il reste des lignes à compter ou un motif à indiquer', () => {
    expect(canValidate(lines)).toBe(false);
    expect(canValidate([line('a', 'A', 5, 5), line('b', 'B', 3, 2)])).toBe(true);
    expect(canValidate([line('a', 'A', 5, 5), line('b', 'B', 3, 2, null)])).toBe(false);
    expect(canValidate([])).toBe(false);
  });
});

describe('filterLines', () => {
  it('filtre les lignes à compter et les écarts', () => {
    expect(filterLines(lines, 'toCount', '').map((l) => l.id)).toEqual(['c', 'd']);
    expect(filterLines(lines, 'discrepancies', '').map((l) => l.id)).toEqual(['a']);
  });

  it('cherche sans tenir compte des accents ni de la casse, sur le nom et la référence', () => {
    expect(filterLines(lines, 'all', 'beton').map((l) => l.id)).toEqual(['b']);
    expect(filterLines(lines, 'all', 'ref-d').map((l) => l.id)).toEqual(['d']);
  });
});
