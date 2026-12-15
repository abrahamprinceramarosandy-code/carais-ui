import type { RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

/** Accessibles à tous les rôles qui voient le stock. */
export const stockReadRoutes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/ProductListPage')) },
  { path: 'produits/:id', lazy: lazyPage(() => import('./pages/ProductDetailPage')) },
  { path: 'mouvements', lazy: lazyPage(() => import('./pages/MovementListPage')) },
  { path: 'inventaires', lazy: lazyPage(() => import('./pages/InventoryListPage')) },
  { path: 'inventaires/:id', lazy: lazyPage(() => import('./pages/InventoryDetailPage')) },
];

/** Protégées par stock.edit. */
export const stockWriteRoutes: RouteObject[] = [
  { path: 'produits/nouveau', lazy: lazyPage(() => import('./pages/ProductCreatePage')) },
  { path: 'produits/:id/modifier', lazy: lazyPage(() => import('./pages/ProductEditPage')) },
];
