import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { purchaseKeys } from './keys';
import type {
  GoodsReceiptListQuery,
  PriceRequestListQuery,
  PurchaseOrderListQuery,
  SupplierListQuery,
} from './types';

/** Historique des prix d'un produit : assez pour le petit graphique. */
const PRICE_HISTORY_SIZE = 50;

/** Une page de liste : utilisée par les écrans et par l'export CSV (toutes les pages). */
export const fetchSuppliers = (query: SupplierListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/suppliers', { params: { query }, signal }));
export const fetchPriceRequests = (query: PriceRequestListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/price-requests', { params: { query }, signal }));
export const fetchPurchaseOrders = (query: PurchaseOrderListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/purchase-orders', { params: { query }, signal }));
export const fetchGoodsReceipts = (query: GoodsReceiptListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/goods-receipts', { params: { query }, signal }));

export function useSuppliers(query: SupplierListQuery, enabled = true) {
  return useQuery({
    queryKey: purchaseKeys.supplierList(query),
    queryFn: ({ signal }) => fetchSuppliers(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useSupplier(id: string) {
  return useQuery({
    queryKey: purchaseKeys.supplier(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/suppliers/{id}', { params: { path: { id } }, signal })),
    enabled: id !== '',
  });
}

export function usePriceRequests(query: PriceRequestListQuery, enabled = true) {
  return useQuery({
    queryKey: purchaseKeys.priceRequestList(query),
    queryFn: ({ signal }) => fetchPriceRequests(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function usePriceRequest(id: string) {
  return useQuery({
    queryKey: purchaseKeys.priceRequest(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/price-requests/{id}', { params: { path: { id } }, signal })),
  });
}

/** Comparatif calculé par l'API (meilleur prix, plus rapide, meilleur prix par produit). */
export function usePriceRequestComparison(id: string, enabled: boolean) {
  return useQuery({
    queryKey: purchaseKeys.comparison(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/price-requests/{id}/comparison', { params: { path: { id } }, signal })),
    enabled,
  });
}

export function usePurchaseOrders(query: PurchaseOrderListQuery, enabled = true) {
  return useQuery({
    queryKey: purchaseKeys.orderList(query),
    queryFn: ({ signal }) => fetchPurchaseOrders(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function usePurchaseOrder(id: string) {
  return useQuery({
    queryKey: purchaseKeys.order(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/purchase-orders/{id}', { params: { path: { id } }, signal })),
  });
}

export function useGoodsReceipts(query: GoodsReceiptListQuery, enabled = true) {
  return useQuery({
    queryKey: purchaseKeys.receiptList(query),
    queryFn: ({ signal }) => fetchGoodsReceipts(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useGoodsReceipt(id: string) {
  return useQuery({
    queryKey: purchaseKeys.receipt(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/goods-receipts/{id}', { params: { path: { id } }, signal })),
  });
}

/** Prix d'achat payés pour un produit (tous fournisseurs), du plus récent au plus ancien. */
export function useProductPriceHistory(productId: string, enabled = true) {
  return useQuery({
    queryKey: purchaseKeys.priceHistory(productId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/purchase-prices', {
          params: { query: { productId, page: 1, pageSize: PRICE_HISTORY_SIZE } },
          signal,
        }),
      ),
    enabled,
  });
}

/** Fournisseurs actifs pour les listes déroulantes et les choix (petites entreprises : une page suffit). */
export function useSupplierOptions(enabled = true) {
  return useSuppliers({ isActive: true, page: 1, pageSize: 100, sort: 'name', order: 'asc' }, enabled);
}

/** Produit prérempli (« Créer une demande de prix » depuis une alerte de stock). */
export function usePurchaseProduct(id: string) {
  return useQuery({
    queryKey: purchaseKeys.product(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/products/{id}', { params: { path: { id } }, signal })),
    enabled: id !== '',
  });
}

/** Stock actuel des produits d'une réception (« En stock avant », « Ce qui entre en stock »). */
export function usePurchaseProducts(ids: readonly string[]) {
  return useQueries({
    queries: [...new Set(ids)].map((id) => ({
      queryKey: purchaseKeys.product(id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        unwrap(api.GET('/api/v1/products/{id}', { params: { path: { id } }, signal })),
      staleTime: 30_000,
    })),
  });
}
