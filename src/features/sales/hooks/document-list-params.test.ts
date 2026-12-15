import { describe, expect, it } from 'vitest';
import { baseListQuery, documentListCodec } from './document-list-params';

const codec = documentListCodec({ DELIVERED: 'livree', OVERDUE: 'en-retard' });

describe('documentListCodec', () => {
  it('lit l’URL en français et ignore les valeurs inconnues', () => {
    const state = codec.parse(
      new URLSearchParams('q= C-0001 &page=3&statut=en-retard&commercial=u1&du=2026-10-01&au=pas-une-date'),
    );
    expect(state).toEqual({
      q: 'C-0001',
      page: 3,
      status: 'OVERDUE',
      salesRepId: 'u1',
      from: '2026-10-01',
      to: '',
    });
    expect(codec.parse(new URLSearchParams('statut=inconnu&page=-2')).status).toBe('');
    expect(codec.parse(new URLSearchParams('page=-2')).page).toBe(1);
  });

  it('écrit seulement ce qui est filtré', () => {
    expect(codec.serialize(codec.defaults).toString()).toBe('');
    expect(codec.serialize({ ...codec.defaults, status: 'DELIVERED', page: 2 }).toString()).toBe(
      'page=2&statut=livree',
    );
  });

  it('aller-retour sans perte', () => {
    const state = {
      q: 'Soa',
      page: 2,
      status: 'DELIVERED' as const,
      salesRepId: 'u1',
      from: '2026-01-01',
      to: '2026-01-31',
    };
    expect(codec.parse(codec.serialize(state))).toEqual(state);
  });

  it('signale les filtres actifs', () => {
    expect(codec.hasFilters(codec.defaults)).toBe(false);
    expect(codec.hasFilters({ ...codec.defaults, from: '2026-10-01' })).toBe(true);
  });
});

describe('baseListQuery', () => {
  it('pagination serveur de 20 et filtres non vides', () => {
    expect(baseListQuery({ ...codec.defaults, q: 'Soa', salesRepId: 'u1' })).toEqual({
      page: 1,
      pageSize: 20,
      q: 'Soa',
      salesRepId: 'u1',
    });
  });

  it('sans commercial pour les listes qui n’ont pas ce filtre (BL, paiements)', () => {
    expect(
      baseListQuery({ ...codec.defaults, salesRepId: 'u1' }, { withSalesRep: false }),
    ).not.toHaveProperty('salesRepId');
  });
});
