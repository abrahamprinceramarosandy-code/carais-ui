import { Navigate } from 'react-router';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';

/** /ventes : liste des devis, ou des livraisons pour le magasinier (seul onglet utile à son rôle). */
export default function SalesIndexRedirect() {
  const { role } = useCurrentUser();
  return <Navigate to={can(role, 'sales.view') ? '/ventes/devis' : '/ventes/livraisons'} replace />;
}
