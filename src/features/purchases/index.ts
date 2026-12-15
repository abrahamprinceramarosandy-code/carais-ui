import { createElement } from 'react';
import type { RouteObject } from 'react-router';
import { RequirePermission } from '@/shared/auth/RequirePermission';
import { lazyPage } from '@/shared/router/lazy-page';

const guard = (
  anyOf: Parameters<typeof RequirePermission>[0]['anyOf'],
  children: RouteObject[],
): RouteObject => ({
  element: createElement(RequirePermission, { anyOf }),
  children,
});

/**
 * Routes sous /achats (cahier §2.1 : administrateur et gestionnaire en écriture ; magasinier en lecture et
 * en réception ; commercial sans accès). Le backend reste seul garant des droits.
 */
export const purchaseRoutes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/PurchasesIndexRedirect')) },
  guard(
    ['purchases.view'],
    [
      { path: 'demandes-de-prix', lazy: lazyPage(() => import('./pages/PriceRequestListPage')) },
      { path: 'demandes-de-prix/:id', lazy: lazyPage(() => import('./pages/PriceRequestDetailPage')) },
      {
        path: 'demandes-de-prix/:id/comparer',
        lazy: lazyPage(() => import('./pages/PriceRequestComparisonPage')),
      },
      { path: 'bons-de-commande', lazy: lazyPage(() => import('./pages/PurchaseOrderListPage')) },
      { path: 'bons-de-commande/:id', lazy: lazyPage(() => import('./pages/PurchaseOrderDetailPage')) },
      { path: 'receptions', lazy: lazyPage(() => import('./pages/GoodsReceiptListPage')) },
      { path: 'receptions/:id', lazy: lazyPage(() => import('./pages/GoodsReceiptDetailPage')) },
      { path: 'fournisseurs', lazy: lazyPage(() => import('./pages/SupplierListPage')) },
      { path: 'fournisseurs/:id', lazy: lazyPage(() => import('./pages/SupplierDetailPage')) },
    ],
  ),
  guard(
    ['purchases.edit'],
    [
      { path: 'demandes-de-prix/nouvelle', lazy: lazyPage(() => import('./pages/PriceRequestCreatePage')) },
      { path: 'demandes-de-prix/:id/modifier', lazy: lazyPage(() => import('./pages/PriceRequestEditPage')) },
      { path: 'bons-de-commande/nouveau', lazy: lazyPage(() => import('./pages/PurchaseOrderCreatePage')) },
      {
        path: 'bons-de-commande/:id/modifier',
        lazy: lazyPage(() => import('./pages/PurchaseOrderEditPage')),
      },
      { path: 'fournisseurs/nouveau', lazy: lazyPage(() => import('./pages/SupplierCreatePage')) },
      { path: 'fournisseurs/:id/modifier', lazy: lazyPage(() => import('./pages/SupplierEditPage')) },
    ],
  ),
  guard(
    ['purchases.receive'],
    [
      {
        path: 'bons-de-commande/:id/recevoir',
        lazy: lazyPage(() => import('./pages/ReceivePurchaseOrderPage')),
      },
      { path: 'receptions/:id/modifier', lazy: lazyPage(() => import('./pages/GoodsReceiptEditPage')) },
    ],
  ),
];
