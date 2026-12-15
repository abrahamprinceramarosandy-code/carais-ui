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
 * Routes sous /ventes. Le magasinier n'y voit que les commandes (pour livrer) et les livraisons ;
 * les écritures sont protégées par leur propre permission. Le backend reste seul garant des droits.
 */
export const salesRoutes: RouteObject[] = [
  {
    index: true,
    lazy: lazyPage(() => import('./pages/SalesIndexRedirect')),
  },
  guard(
    ['sales.view'],
    [
      { path: 'devis', lazy: lazyPage(() => import('./pages/QuoteListPage')) },
      { path: 'devis/:id', lazy: lazyPage(() => import('./pages/QuoteDetailPage')) },
      { path: 'factures', lazy: lazyPage(() => import('./pages/InvoiceListPage')) },
      { path: 'factures/:id', lazy: lazyPage(() => import('./pages/InvoiceDetailPage')) },
      { path: 'paiements', lazy: lazyPage(() => import('./pages/PaymentListPage')) },
    ],
  ),
  guard(
    ['orders.view'],
    [
      { path: 'commandes', lazy: lazyPage(() => import('./pages/OrderListPage')) },
      { path: 'commandes/:id', lazy: lazyPage(() => import('./pages/SalesOrderDetailPage')) },
    ],
  ),
  guard(
    ['deliveryNotes.view'],
    [
      { path: 'livraisons', lazy: lazyPage(() => import('./pages/DeliveryNoteListPage')) },
      { path: 'livraisons/:id', lazy: lazyPage(() => import('./pages/DeliveryNoteDetailPage')) },
    ],
  ),
  guard(
    ['sales.edit'],
    [
      { path: 'devis/nouveau', lazy: lazyPage(() => import('./pages/QuoteCreatePage')) },
      { path: 'devis/:id/modifier', lazy: lazyPage(() => import('./pages/QuoteEditPage')) },
      {
        path: 'commandes/nouvelle',
        lazy: lazyPage(() =>
          import('./pages/DocumentCreatePage').then((m) => ({ default: m.OrderCreatePage })),
        ),
      },
      {
        path: 'commandes/:id/modifier',
        lazy: lazyPage(() => import('./pages/DocumentEditPage').then((m) => ({ default: m.OrderEditPage }))),
      },
      {
        path: 'factures/nouvelle',
        lazy: lazyPage(() =>
          import('./pages/DocumentCreatePage').then((m) => ({ default: m.InvoiceCreatePage })),
        ),
      },
      {
        path: 'factures/:id/modifier',
        lazy: lazyPage(() =>
          import('./pages/DocumentEditPage').then((m) => ({ default: m.InvoiceEditPage })),
        ),
      },
    ],
  ),
  guard(
    ['deliveryNotes.edit'],
    [
      { path: 'commandes/:id/livrer', lazy: lazyPage(() => import('./pages/DeliverOrderPage')) },
      { path: 'livraisons/:id/modifier', lazy: lazyPage(() => import('./pages/DeliveryNoteEditPage')) },
    ],
  ),
  guard(
    ['payments.edit'],
    [
      { path: 'encaisser', lazy: lazyPage(() => import('./pages/PaymentPickerPage')) },
      { path: 'factures/:id/encaisser', lazy: lazyPage(() => import('./pages/RecordPaymentPage')) },
    ],
  ),
];
