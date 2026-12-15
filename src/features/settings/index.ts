import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

/** Sous /parametres, protégées par settings.manage (administrateur). */
export const settingsRoutes: RouteObject[] = [
  { index: true, element: createElement(Navigate, { to: 'entreprise', replace: true }) },
  { path: 'entreprise', lazy: lazyPage(() => import('./pages/CompanySettingsPage')) },
  { path: 'factures', lazy: lazyPage(() => import('./pages/InvoicingSettingsPage')) },
  { path: 'equipe', lazy: lazyPage(() => import('./pages/TeamSettingsPage')) },
  { path: 'conditions-de-paiement', lazy: lazyPage(() => import('./pages/PaymentTermsSettingsPage')) },
  { path: 'categories-et-unites', lazy: lazyPage(() => import('./pages/CatalogSettingsPage')) },
  { path: 'relances', lazy: lazyPage(() => import('./pages/ReminderTemplatesSettingsPage')) },
];
