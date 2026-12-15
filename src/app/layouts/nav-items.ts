import {
  HandCoins,
  House,
  type LucideIcon,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
} from 'lucide-react';
import type { Permission } from '@/shared/auth/permissions';

export type NavLabelKey =
  | 'nav.home'
  | 'nav.sales'
  | 'nav.collections'
  | 'nav.customers'
  | 'nav.stock'
  | 'nav.purchases'
  | 'nav.settings'
  | 'nav.profile';

export interface NavItem {
  to: string;
  labelKey: NavLabelKey;
  icon: LucideIcon;
  /** Visible si le rôle a au moins une de ces permissions. */
  anyOf: readonly Permission[];
  /** Mobile : onglet de la barre basse, ou entrée du panneau « Plus ». */
  mobile: 'tab' | 'more';
}

export const MAIN_NAV: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: House, anyOf: ['dashboard.view'], mobile: 'tab' },
  {
    to: '/ventes',
    labelKey: 'nav.sales',
    icon: ReceiptText,
    // Magasinier : commandes à livrer et bons de livraison
    anyOf: ['sales.view', 'deliveryNotes.view'],
    mobile: 'tab',
  },
  {
    to: '/a-encaisser',
    labelKey: 'nav.collections',
    icon: HandCoins,
    anyOf: ['collections.view'],
    mobile: 'more',
  },
  { to: '/clients', labelKey: 'nav.customers', icon: Users, anyOf: ['customers.view'], mobile: 'tab' },
  { to: '/stock', labelKey: 'nav.stock', icon: Package, anyOf: ['stock.view'], mobile: 'tab' },
  { to: '/achats', labelKey: 'nav.purchases', icon: ShoppingCart, anyOf: ['purchases.view'], mobile: 'more' },
];

export const SECONDARY_NAV: readonly NavItem[] = [
  { to: '/parametres', labelKey: 'nav.settings', icon: Settings, anyOf: ['settings.manage'], mobile: 'more' },
];
