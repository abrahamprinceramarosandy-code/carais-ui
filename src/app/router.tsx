import { createBrowserRouter } from 'react-router';
import { accountRoutes, guestRoutes, publicAuthRoutes } from '@/features/auth';
import { collectionRoutes } from '@/features/collections';
import { customerReadRoutes, customerWriteRoutes } from '@/features/customers';
import { dashboardRoutes } from '@/features/dashboard';
import { purchaseRoutes } from '@/features/purchases';
import { salesRoutes } from '@/features/sales';
import { settingsRoutes } from '@/features/settings';
import { stockReadRoutes, stockWriteRoutes } from '@/features/stock';
import { GuestOnly } from '@/shared/auth/GuestOnly';
import { RequireAuth } from '@/shared/auth/RequireAuth';
import { RequirePermission } from '@/shared/auth/RequirePermission';
import { loadAppNamespaces } from '@/shared/i18n';
import { lazyPage } from '@/shared/router/lazy-page';
import { FullPageLoader } from '@/shared/ui/FullPageLoader';
import { RootLayout } from './layouts/RootLayout';
import { RouteErrorPage } from './pages/RouteErrorPage';

const authLayout = lazyPage(() => import('./layouts/AuthLayout'));
const appShellPage = lazyPage(() => import('./layouts/AppShell'));
// Coquille + textes des modules, en parallèle de l'écran demandé (React Router charge les routes en même temps)
const appShell: typeof appShellPage = async () => {
  const [route] = await Promise.all([appShellPage(), loadAppNamespaces()]);
  return route;
};

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      {
        element: <GuestOnly />,
        children: [{ lazy: authLayout, children: guestRoutes }],
      },
      { lazy: authLayout, children: publicAuthRoutes },
      {
        element: <RequireAuth />,
        children: [
          {
            lazy: appShell,
            // Erreur d'une page (fichier non chargé hors connexion…) : affichée dans la coquille, menus conservés
            children: [
              {
                errorElement: <RouteErrorPage />,
                children: [
                  ...dashboardRoutes,
                  {
                    path: 'ventes',
                    // Le magasinier y voit les commandes à livrer et les bons de livraison
                    element: (
                      <RequirePermission anyOf={['sales.view', 'orders.view', 'deliveryNotes.view']} />
                    ),
                    children: salesRoutes,
                  },
                  {
                    path: 'a-encaisser',
                    element: <RequirePermission anyOf={['collections.view']} />,
                    children: collectionRoutes,
                  },
                  {
                    path: 'clients',
                    element: <RequirePermission anyOf={['customers.view']} />,
                    children: [
                      ...customerReadRoutes,
                      {
                        element: <RequirePermission anyOf={['customers.edit']} />,
                        children: customerWriteRoutes,
                      },
                    ],
                  },
                  {
                    path: 'stock',
                    element: <RequirePermission anyOf={['stock.view']} />,
                    children: [
                      ...stockReadRoutes,
                      { element: <RequirePermission anyOf={['stock.edit']} />, children: stockWriteRoutes },
                    ],
                  },
                  {
                    path: 'achats',
                    element: <RequirePermission anyOf={['purchases.view']} />,
                    children: purchaseRoutes,
                  },
                  {
                    path: 'parametres',
                    element: <RequirePermission anyOf={['settings.manage']} />,
                    children: settingsRoutes,
                  },
                  ...accountRoutes,
                  {
                    path: '*',
                    lazy: lazyPage(() => import('./pages/NotFoundPage')),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);
