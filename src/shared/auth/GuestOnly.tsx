import { Navigate, Outlet, useSearchParams } from 'react-router';
import { homePathFor, safeRedirect } from './redirect';
import { useSession } from './session';

/**
 * Pages de connexion : un utilisateur déjà connecté part vers la page demandée,
 * sinon vers son accueil. Le formulaire s'affiche sans attendre la vérification
 * de session (serveur parfois lent à démarrer).
 */
export function GuestOnly() {
  const { data } = useSession();
  const [params] = useSearchParams();

  if (data?.user) {
    const target = safeRedirect(params.get('redirect')) ?? homePathFor(data.user.role);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
