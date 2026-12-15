import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FullPageLoader } from '@/shared/ui/FullPageLoader';
import { LOGGED_OUT_EVERYWHERE_PATH, LOGIN_PATH, loginPathWithRedirect } from './redirect';
import { useSession } from './session';

/** Sans session, renvoie vers /connexion en gardant la page demandée. */
export function RequireAuth() {
  const { t } = useTranslation();
  const getErrorMessage = useErrorMessage();
  const location = useLocation();
  const session = useSession();

  if (session.isPending) return <FullPageLoader />;

  if (session.isError) {
    return (
      <div className="flex flex-1 items-center justify-center bg-canvas">
        <ErrorState
          title={t('sessionError.title')}
          message={getErrorMessage(session.error)}
          onRetry={() => void session.refetch()}
          retrying={session.isRefetching}
        />
      </div>
    );
  }

  const { data } = session;
  if (!data.user) {
    // Déconnexion volontaire : pas de retour à la page quittée
    const target =
      data.reason === 'logout'
        ? LOGIN_PATH
        : data.reason === 'logoutAll'
          ? LOGGED_OUT_EVERYWHERE_PATH
          : loginPathWithRedirect(`${location.pathname}${location.search}`, data.reason ?? undefined);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
