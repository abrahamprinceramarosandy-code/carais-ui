import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STATE,
  hasActiveFilters,
  parseListParams,
  serializeListParams,
  toApiQuery,
} from './list-params';

describe('parseListParams', () => {
  it('renvoie l’état par défaut pour une URL vide', () => {
    expect(parseListParams(new URLSearchParams())).toEqual(DEFAULT_STATE);
  });

  it('lit les paramètres français de l’URL', () => {
    const state = parseListParams(
      new URLSearchParams(
        'q=soa&page=3&tri=ville&ordre=desc&commercial=u1&ville=Tamatave&encours=1&retard=1&plafond=1&statut=tous',
      ),
    );
    expect(state).toEqual({
      q: 'soa',
      page: 3,
      sort: 'city',
      order: 'desc',
      salesRepId: 'u1',
      city: 'Tamatave',
      withBalance: true,
      overdue: true,
      overLimit: true,
      status: 'all',
    });
  });

  it('plafond dépassé et nouveaux tris (21/10) : vers l’API', () => {
    const state = parseListParams(new URLSearchParams('plafond=1&tri=commercial'));
    expect(state.sort).toBe('salesRep');
    expect(toApiQuery(state)).toMatchObject({ creditStatus: 'OVER', sort: 'salesRep' });
    expect(serializeListParams(state).toString()).toBe('tri=commercial&plafond=1');
    expect(parseListParams(new URLSearchParams('tri=statut')).sort).toBe('status');
  });

  it('ignore les valeurs invalides', () => {
    const state = parseListParams(new URLSearchParams('page=-2&tri=solde&statut=xyz&ordre=n'));
    expect(state.page).toBe(1);
    expect(state.sort).toBe('name');
    expect(state.status).toBe('active');
    expect(state.order).toBe('asc');
  });
});

describe('serializeListParams', () => {
  it('n’écrit pas les valeurs par défaut', () => {
    expect(serializeListParams(DEFAULT_STATE).toString()).toBe('');
  });

  it('fait l’aller-retour avec parseListParams', () => {
    const state = {
      ...DEFAULT_STATE,
      q: 'épicerie',
      page: 2,
      sort: 'createdAt' as const,
      overdue: true,
      status: 'inactive' as const,
    };
    expect(parseListParams(serializeListParams(state))).toEqual(state);
  });
});

describe('toApiQuery', () => {
  it('envoie la pagination, le tri et les actifs par défaut', () => {
    expect(toApiQuery(DEFAULT_STATE)).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'name',
      order: 'asc',
      isActive: true,
    });
  });

  it('n’envoie pas isActive pour « tous » et ajoute les filtres', () => {
    expect(
      toApiQuery({ ...DEFAULT_STATE, status: 'all', q: 'x', salesRepId: 'u1', withBalance: true }),
    ).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'name',
      order: 'asc',
      q: 'x',
      salesRepId: 'u1',
      withBalance: true,
    });
  });
});

describe('hasActiveFilters', () => {
  it('détecte un filtre actif', () => {
    expect(hasActiveFilters(DEFAULT_STATE)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_STATE, city: 'Tana' })).toBe(true);
  });
});
