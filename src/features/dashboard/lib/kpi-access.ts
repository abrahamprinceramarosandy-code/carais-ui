import { can } from '@/shared/auth/permissions';
import type { Role } from '@/shared/auth/types';
import type { Dashboard } from '../api/types';
import type { KpiAccess } from './kpi-cards';

/**
 * Cartes que la personne peut afficher : sections renvoyées par l'API pour son rôle (null sinon) et droits du cahier.
 * Le CA TTC n'est proposé que s'il diffère du CA (entreprise assujettie, ou ventes qui portent de la TVA).
 */
export function kpiAccess(data: Dashboard, role: Role, vatSubject: boolean): KpiAccess {
  const { sales, margin, stock, purchases } = data;
  return {
    sales: sales != null,
    margin: margin != null && can(role, 'margins.view'),
    stock: stock != null,
    stockValue: stock != null && can(role, 'stock.viewPurchasePrice'),
    purchases: purchases != null && can(role, 'purchases.view'),
    revenueWithTax: sales != null && (vatSubject || sales.revenueWithTax !== sales.revenue),
  };
}
