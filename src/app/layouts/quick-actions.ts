import { FilePlus2, HandCoins, type LucideIcon, ReceiptText, UserPlus } from 'lucide-react';
import type { Permission } from '@/shared/auth/permissions';

export interface QuickAction {
  to: string;
  labelKey: 'quickCreate.quote' | 'quickCreate.invoice' | 'quickCreate.customer' | 'quickCreate.payment';
  icon: LucideIcon;
  permission: Permission;
}

/** Bouton « + » mobile : nouveau devis, nouvelle facture, nouveau client, encaisser. */
export const QUICK_ACTIONS: readonly QuickAction[] = [
  { to: '/ventes/devis/nouveau', labelKey: 'quickCreate.quote', icon: FilePlus2, permission: 'sales.edit' },
  {
    to: '/ventes/factures/nouvelle',
    labelKey: 'quickCreate.invoice',
    icon: ReceiptText,
    permission: 'sales.edit',
  },
  { to: '/clients/nouveau', labelKey: 'quickCreate.customer', icon: UserPlus, permission: 'customers.edit' },
  { to: '/ventes/encaisser', labelKey: 'quickCreate.payment', icon: HandCoins, permission: 'payments.edit' },
];

/** Pas de « + » sur un formulaire : il masquerait ses boutons et ferait quitter la saisie. */
export function isFormPath(pathname: string): boolean {
  return /\/(nouveau|nouvelle|modifier|livrer|encaisser|recevoir|comparer)$/.test(pathname);
}
