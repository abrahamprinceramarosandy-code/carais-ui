import { Navigate } from 'react-router';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';

/** /achats : demandes de prix, ou bons de commande à réceptionner pour le magasinier. */
export default function PurchasesIndexRedirect() {
  const { role } = useCurrentUser();
  return (
    <Navigate
      to={can(role, 'purchases.edit') ? '/achats/demandes-de-prix' : '/achats/bons-de-commande'}
      replace
    />
  );
}
