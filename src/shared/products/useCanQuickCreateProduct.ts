import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';

/** Création rapide réservée aux rôles qui créent des produits (administrateur, magasinier). */
export function useCanQuickCreateProduct(): boolean {
  const { role } = useCurrentUser();
  return can(role, 'stock.edit');
}
