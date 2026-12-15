import type { RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

export const customerReadRoutes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/CustomerListPage')) },
  { path: ':id', lazy: lazyPage(() => import('./pages/CustomerDetailPage')) },
];

/** Protégées par customers.edit. */
export const customerWriteRoutes: RouteObject[] = [
  { path: 'nouveau', lazy: lazyPage(() => import('./pages/CustomerCreatePage')) },
  { path: ':id/modifier', lazy: lazyPage(() => import('./pages/CustomerEditPage')) },
];
