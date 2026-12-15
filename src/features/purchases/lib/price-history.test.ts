import { describe, expect, it } from 'vitest';
import type { PurchasePrice } from '../api/types';
import { lastPrice, recentPrices } from './price-history';

const price = (id: string, priceDate: string, unitPrice: number): PurchasePrice => ({
  id,
  product: { id: 'p1', reference: 'CIM50', name: 'Ciment 50 kg', unit: 'Sac' },
  supplier: { id: 's1', name: 'Ets Rabe' },
  unitPrice,
  priceDate,
});

describe('historique des prix d’achat', () => {
  const history = [
    price('d', '2026-08-20T00:00:00Z', 34900),
    price('a', '2026-04-02T00:00:00Z', 34200),
    price('c', '2026-06-15T00:00:00Z', 34600),
    price('b', '2026-05-01T00:00:00Z', 34400),
  ];

  it('garde les derniers prix, du plus ancien au plus récent', () => {
    expect(recentPrices(history).map((item) => item.id)).toEqual(['b', 'c', 'd']);
    expect(recentPrices(history, 10)).toHaveLength(4);
  });

  it('dernier prix payé, ou null sans achat', () => {
    expect(lastPrice(history)?.unitPrice).toBe(34900);
    expect(lastPrice([])).toBeNull();
  });
});
