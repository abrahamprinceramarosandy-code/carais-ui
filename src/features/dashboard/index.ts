import type { RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

/** Accueil (/) : réservé à dashboard.view, la page renvoie le magasinier vers le stock. */
export const dashboardRoutes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/DashboardPage')) },
];
