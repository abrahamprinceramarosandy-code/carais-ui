import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { InventoryListQuery, MovementListQuery, ProductListQuery } from './types';

export const stockKeys = {
  all: QUERY_ROOTS.stock,
  products: () => [...stockKeys.all, 'products'] as const,
  productList: (query: ProductListQuery) => [...stockKeys.products(), 'list', query] as const,
  product: (id: string) => [...stockKeys.products(), 'detail', id] as const,
  summary: () => [...stockKeys.all, 'summary'] as const,
  movements: () => [...stockKeys.all, 'movements'] as const,
  movementList: (query: MovementListQuery) => [...stockKeys.movements(), query] as const,
  inventories: () => [...stockKeys.all, 'inventories'] as const,
  inventoryList: (query: InventoryListQuery) => [...stockKeys.inventories(), 'list', query] as const,
  inventory: (id: string) => [...stockKeys.inventories(), 'detail', id] as const,
  purchasePrices: (productId: string) => [...stockKeys.products(), 'purchase-prices', productId] as const,
  purchasePriceHistory: (productId: string) =>
    [...stockKeys.products(), 'purchase-price-history', productId] as const,
};
