import type { Role } from './types';

export const ROLES = ['ADMIN', 'SALES', 'WAREHOUSE', 'MANAGER'] as const satisfies readonly Role[];

export const PERMISSIONS = [
  'dashboard.view',
  'customers.view',
  'customers.edit',
  'customers.assignSalesRep',
  'sales.view',
  'sales.edit',
  'orders.view',
  'deliveryNotes.view',
  'deliveryNotes.edit',
  'payments.edit',
  'payments.cancel',
  'invoices.cancel',
  'stock.view',
  'stock.edit',
  'stock.viewPurchasePrice',
  'stock.viewSalePrice',
  'inventory.validate',
  'purchases.view',
  'purchases.edit',
  'purchases.receive',
  'collections.view',
  'collections.edit',
  'margins.view',
  'settings.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Matrice des droits (cahier §2.1). Le front ne fait que masquer :
 * c'est le backend qui applique les droits.
 */
const MATRIX: Record<Permission, readonly Role[]> = {
  'dashboard.view': ['ADMIN', 'SALES', 'MANAGER'],
  'customers.view': ['ADMIN', 'SALES', 'MANAGER'],
  'customers.edit': ['ADMIN', 'SALES'],
  // Confier un client à un commercial : le commercial voit ce champ en lecture seule (retour du testeur, 24/11)
  'customers.assignSalesRep': ['ADMIN'],
  'sales.view': ['ADMIN', 'SALES', 'MANAGER'],
  'sales.edit': ['ADMIN', 'SALES', 'MANAGER'],
  // Le magasinier lit les commandes pour préparer les livraisons (montants masqués par l'API)
  'orders.view': ['ADMIN', 'SALES', 'WAREHOUSE', 'MANAGER'],
  'deliveryNotes.view': ['ADMIN', 'SALES', 'WAREHOUSE', 'MANAGER'],
  'deliveryNotes.edit': ['ADMIN', 'WAREHOUSE'],
  // Encaisser : aussi le commercial, sur le terrain (bouton « + »)
  'payments.edit': ['ADMIN', 'SALES', 'MANAGER'],
  // Annuler un paiement : administrateur seulement (retour du testeur, 24/11 ; l'API l'accepte aussi du gestionnaire)
  'payments.cancel': ['ADMIN'],
  // Annuler une facture validée : administrateur seulement (règle de l'API)
  'invoices.cancel': ['ADMIN'],
  'stock.view': ['ADMIN', 'SALES', 'WAREHOUSE', 'MANAGER'],
  'stock.edit': ['ADMIN', 'WAREHOUSE'],
  'stock.viewPurchasePrice': ['ADMIN', 'WAREHOUSE', 'MANAGER'],
  // Le magasinier ne voit pas les montants de vente
  'stock.viewSalePrice': ['ADMIN', 'SALES', 'MANAGER'],
  // Inventaire : le magasinier compte, l'administrateur valide
  'inventory.validate': ['ADMIN'],
  'purchases.view': ['ADMIN', 'WAREHOUSE', 'MANAGER'],
  'purchases.edit': ['ADMIN', 'MANAGER'],
  'purchases.receive': ['ADMIN', 'WAREHOUSE', 'MANAGER'],
  'collections.view': ['ADMIN', 'SALES', 'MANAGER'],
  'collections.edit': ['ADMIN', 'MANAGER'],
  // Marges (formulaire produit, dashboard) : administrateur seulement
  'margins.view': ['ADMIN'],
  'settings.manage': ['ADMIN'],
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return role != null && MATRIX[permission].includes(role);
}

export function canAny(role: Role | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}
