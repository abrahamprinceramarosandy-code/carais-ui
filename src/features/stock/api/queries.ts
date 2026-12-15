import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { stockKeys } from './keys';
import type { InventoryListQuery, MovementListQuery, ProductListQuery } from './types';

/** Une page de liste : utilisée par les écrans et par l'export CSV (toutes les pages). */
export const fetchProducts = (query: ProductListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/products', { params: { query }, signal }));
export const fetchMovements = (query: MovementListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/stock/movements', { params: { query }, signal }));

export function useProducts(query: ProductListQuery) {
  return useQuery({
    queryKey: stockKeys.productList(query),
    queryFn: ({ signal }) => fetchProducts(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string, enabled = true) {
  return useQuery({
    queryKey: stockKeys.product(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/products/{id}', { params: { path: { id } }, signal })),
    enabled,
  });
}

/** Compteurs des produits actifs et valeur du stock. */
export function useProductSummary() {
  return useQuery({
    queryKey: stockKeys.summary(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/products/summary', { signal })),
  });
}

export function useMovements(query: MovementListQuery, enabled = true) {
  return useQuery({
    queryKey: stockKeys.movementList(query),
    queryFn: ({ signal }) => fetchMovements(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useInventories(query: InventoryListQuery) {
  return useQuery({
    queryKey: stockKeys.inventoryList(query),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/inventories', { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

export function useInventory(id: string) {
  return useQuery({
    queryKey: stockKeys.inventory(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/inventories/{id}', { params: { path: { id } }, signal })),
  });
}

/** Prix d'achat d'un produit par fournisseur : dernier, plus bas, plus haut (onglet « Prix d'achat », §6.5). */
export function useProductPurchasePrices(productId: string, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.purchasePrices(productId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/purchase-prices/products/{productId}', { params: { path: { productId } }, signal }),
      ),
    enabled,
  });
}

/** Derniers prix payés (petit graphique d'évolution). */
export function useProductPurchasePriceHistory(productId: string, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.purchasePriceHistory(productId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/purchase-prices', {
          params: { query: { productId, page: 1, pageSize: 12 } },
          signal,
        }),
      ),
    enabled,
  });
}
