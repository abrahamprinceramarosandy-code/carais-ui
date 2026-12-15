import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';

/** Droits du rôle sur le stock : prix visibles et écriture. */
export function useStockAccess() {
  const user = useCurrentUser();
  return {
    canEdit: can(user.role, 'stock.edit'),
    canSeeSalePrice: can(user.role, 'stock.viewSalePrice'),
    canSeePurchasePrice: can(user.role, 'stock.viewPurchasePrice'),
    vatSubject: user.company.vatSubject,
  };
}
