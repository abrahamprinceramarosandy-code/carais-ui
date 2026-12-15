import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INVENTORY_STATE,
  DEFAULT_MOVEMENT_STATE,
  DEFAULT_PRODUCT_STATE,
  hasMovementFilters,
  hasProductFilters,
  parseInventoryParams,
  parseMovementParams,
  parseProductParams,
  serializeInventoryParams,
  serializeMovementParams,
  serializeProductParams,
  toInventoryQuery,
  toMovementQuery,
  toProductQuery,
} from './list-params';

describe('paramètres de la liste des produits', () => {
  it('lit l’URL française', () => {
    expect(
      parseProductParams(
        new URLSearchParams('q=ciment&page=2&tri=stock&ordre=desc&etat=a-commander&categorie=c1&statut=tous'),
      ),
    ).toEqual({
      q: 'ciment',
      page: 2,
      sort: 'stockQuantity',
      order: 'desc',
      stock: 'TO_ORDER',
      categoryId: 'c1',
      status: 'all',
    });
  });

  it('ignore les valeurs inconnues', () => {
    expect(parseProductParams(new URLSearchParams('tri=prix&etat=xyz&page=0'))).toEqual(
      DEFAULT_PRODUCT_STATE,
    );
  });

  it('fait l’aller-retour et n’écrit pas les valeurs par défaut', () => {
    expect(serializeProductParams(DEFAULT_PRODUCT_STATE).toString()).toBe('');
    const state = { ...DEFAULT_PRODUCT_STATE, stock: 'OUT' as const, sort: 'reference' as const };
    expect(parseProductParams(serializeProductParams(state))).toEqual(state);
  });

  it('construit la requête API (actifs par défaut, filtre d’état)', () => {
    expect(toProductQuery(DEFAULT_PRODUCT_STATE)).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'name',
      order: 'asc',
      isActive: true,
    });
    expect(toProductQuery({ ...DEFAULT_PRODUCT_STATE, stock: 'TO_ORDER', status: 'all' })).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'name',
      order: 'asc',
      stockStatus: 'TO_ORDER',
    });
  });

  it('« Dormants » : filtre dormant=true, pas un état de stock (21/10)', () => {
    const state = parseProductParams(new URLSearchParams('etat=dormants'));
    expect(state.stock).toBe('DORMANT');
    const query = toProductQuery(state);
    expect(query.dormant).toBe(true);
    expect(query.stockStatus).toBeUndefined();
    expect(serializeProductParams(state).toString()).toBe('etat=dormants');
  });

  it('détecte un filtre actif', () => {
    expect(hasProductFilters(DEFAULT_PRODUCT_STATE)).toBe(false);
    expect(hasProductFilters({ ...DEFAULT_PRODUCT_STATE, categoryId: 'c1' })).toBe(true);
  });
});

describe('paramètres de la liste des mouvements', () => {
  it('lit le type et les dates ISO', () => {
    expect(
      parseMovementParams(new URLSearchParams('type=ajustement&du=2026-10-01&au=2026-10-18&page=3')),
    ).toEqual({
      page: 3,
      productId: '',
      type: 'ADJUSTMENT',
      from: '2026-10-01',
      to: '2026-10-18',
    });
  });

  it('lit et écrit le produit filtré', () => {
    const state = { ...DEFAULT_MOVEMENT_STATE, productId: 'p1' };
    expect(serializeMovementParams(state).toString()).toBe('produit=p1');
    expect(parseMovementParams(new URLSearchParams('produit=p1'))).toEqual(state);
    expect(hasMovementFilters(state)).toBe(true);
    expect(hasMovementFilters(DEFAULT_MOVEMENT_STATE)).toBe(false);
  });

  it('ignore les dates mal formées', () => {
    expect(parseMovementParams(new URLSearchParams('du=18/10/2026&au=2026-13-45'))).toEqual(
      DEFAULT_MOVEMENT_STATE,
    );
  });

  it('fait l’aller-retour', () => {
    const state = { page: 2, productId: 'p9', type: 'OUT' as const, from: '2026-10-01', to: '' };
    expect(parseMovementParams(serializeMovementParams(state))).toEqual(state);
  });

  it('construit la requête API, filtrée par produit si besoin', () => {
    expect(toMovementQuery(DEFAULT_MOVEMENT_STATE)).toEqual({ page: 1, pageSize: 20 });
    expect(toMovementQuery({ ...DEFAULT_MOVEMENT_STATE, type: 'IN' }, 'p1')).toEqual({
      page: 1,
      pageSize: 20,
      type: 'IN',
      productId: 'p1',
    });
    // Filtre de la page Mouvements ; la fiche produit l'emporte
    expect(toMovementQuery({ ...DEFAULT_MOVEMENT_STATE, productId: 'p2' })).toMatchObject({ productId: 'p2' });
    expect(toMovementQuery({ ...DEFAULT_MOVEMENT_STATE, productId: 'p2' }, 'p1')).toMatchObject({
      productId: 'p1',
    });
  });
});

describe('paramètres de la liste des inventaires', () => {
  it('lit et écrit le statut en français', () => {
    expect(parseInventoryParams(new URLSearchParams('statut=en-cours&page=2'))).toEqual({
      page: 2,
      status: 'IN_PROGRESS',
    });
    expect(serializeInventoryParams({ page: 1, status: 'VALIDATED' }).toString()).toBe('statut=valides');
    expect(parseInventoryParams(new URLSearchParams('statut=xyz'))).toEqual(DEFAULT_INVENTORY_STATE);
  });

  it('construit la requête API', () => {
    expect(toInventoryQuery(DEFAULT_INVENTORY_STATE)).toEqual({ page: 1, pageSize: 20 });
    expect(toInventoryQuery({ page: 1, status: 'CANCELLED' })).toEqual({
      page: 1,
      pageSize: 20,
      status: 'CANCELLED',
    });
  });
});
