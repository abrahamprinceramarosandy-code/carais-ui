import type { RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

/** Sous /a-encaisser, protégée par collections.view (les écritures sont masquées sans collections.edit). */
export const collectionRoutes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/CollectionPage')) },
];
