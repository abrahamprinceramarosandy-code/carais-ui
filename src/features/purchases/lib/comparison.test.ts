import { describe, expect, it } from 'vitest';
import type { ComparisonSupplier, PriceRequestComparison } from '../api/types';
import { rankOffers } from './comparison';

function supplier(id: string, patch: Partial<ComparisonSupplier> = {}): ComparisonSupplier {
  return { supplierId: id, name: id, status: 'ANSWERED', quotedLines: 2, complete: true, total: 0, ...patch };
}

function comparison(suppliers: ComparisonSupplier[], cheapest: string | null = null): PriceRequestComparison {
  return {
    lines: [],
    suppliers,
    cheapest: cheapest ? { supplierId: cheapest, name: cheapest, total: 0 } : null,
    fastest: null,
    bestPerLine: { total: 0, missingLineIds: [], allocations: [] },
  };
}

describe('rankOffers', () => {
  it('offres complètes d’abord, puis de la moins chère à la plus chère', () => {
    const result = rankOffers(
      comparison([
        supplier('partiel', { complete: false, quotedLines: 1, total: 1000 }),
        supplier('cher', { total: 9000 }),
        supplier('bon', { total: 5000 }),
      ]),
    );
    expect(result.ranked.map((item) => item.supplierId)).toEqual(['bon', 'cher', 'partiel']);
    expect(result.answered.map((item) => item.supplierId)).toEqual(['partiel', 'cher', 'bon']);
  });

  it('sans réponse, refus ou réponse sans prix : à part', () => {
    const result = rankOffers(
      comparison([
        supplier('attente', { status: 'PENDING' }),
        supplier('refus', { status: 'DECLINED' }),
        supplier('vide', { quotedLines: 0 }),
        supplier('offre', { total: 100 }),
      ]),
    );
    expect(result.others.map((item) => item.supplierId)).toEqual(['attente', 'refus', 'vide']);
    expect(result.ranked.map((item) => item.supplierId)).toEqual(['offre']);
  });

  it('meilleure offre : celle de l’API, sinon la première du classement', () => {
    const offers = [supplier('a', { total: 9000 }), supplier('b', { total: 5000 })];
    expect(rankOffers(comparison(offers, 'a')).bestId).toBe('a');
    expect(rankOffers(comparison(offers)).bestId).toBe('b');
    expect(rankOffers(comparison([])).bestId).toBeUndefined();
  });
});
