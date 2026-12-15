import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type {
  GoodsReceiptListQuery,
  PriceRequestListQuery,
  PurchaseOrderListQuery,
  SupplierListQuery,
} from './types';

/** Document d'achat dont on garde le PDF en cache (version = updatedAt). */
export type PurchasePdf = 'priceRequest' | 'purchaseOrder';

export const purchaseKeys = {
  all: QUERY_ROOTS.purchases,
  suppliers: () => [...purchaseKeys.all, 'suppliers'] as const,
  supplierList: (query: SupplierListQuery) => [...purchaseKeys.suppliers(), 'list', query] as const,
  supplier: (id: string) => [...purchaseKeys.suppliers(), 'detail', id] as const,
  priceRequests: () => [...purchaseKeys.all, 'price-requests'] as const,
  priceRequestList: (query: PriceRequestListQuery) =>
    [...purchaseKeys.priceRequests(), 'list', query] as const,
  priceRequest: (id: string) => [...purchaseKeys.priceRequests(), 'detail', id] as const,
  comparison: (id: string) => [...purchaseKeys.priceRequests(), 'comparison', id] as const,
  orders: () => [...purchaseKeys.all, 'orders'] as const,
  orderList: (query: PurchaseOrderListQuery) => [...purchaseKeys.orders(), 'list', query] as const,
  order: (id: string) => [...purchaseKeys.orders(), 'detail', id] as const,
  receipts: () => [...purchaseKeys.all, 'receipts'] as const,
  receiptList: (query: GoodsReceiptListQuery) => [...purchaseKeys.receipts(), 'list', query] as const,
  receipt: (id: string) => [...purchaseKeys.receipts(), 'detail', id] as const,
  priceHistory: (productId: string) => [...purchaseKeys.all, 'price-history', productId] as const,
  product: (id: string) => [...purchaseKeys.all, 'product', id] as const,
  pdf: (type: PurchasePdf, id: string, version: string, supplierId = '') =>
    [...purchaseKeys.all, 'pdf', type, id, version, supplierId] as const,
};
