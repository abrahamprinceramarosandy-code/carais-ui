import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { can, canAny } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { IDLE_TIMEOUT_MINUTES, useIdleLogout } from '@/shared/auth/useIdleLogout';
import { useLogout } from '@/shared/auth/useLogout';
import { cn } from '@/shared/lib/cn';
import { MAIN_NAV, SECONDARY_NAV } from './nav-items';
import { isFormPath, QUICK_ACTIONS } from './quick-actions';
import { BottomNav } from './shell/BottomNav';
import { QuickCreate } from './shell/QuickCreate';
import { Sidebar } from './shell/Sidebar';
import { MobileHeader, Topbar } from './shell/Topbar';

export default function AppShell() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const logout = useLogout();
  const { pathname } = useLocation();

  useIdleLogout(IDLE_TIMEOUT_MINUTES, () => {
    logout.mutate('idle');
  });

  const main = MAIN_NAV.filter((item) => canAny(user.role, item.anyOf));
  const secondary = SECONDARY_NAV.filter((item) => canAny(user.role, item.anyOf));
  const all = [...main, ...secondary];
  const quickActions = QUICK_ACTIONS.filter((action) => can(user.role, action.permission));
  const showQuickCreate = quickActions.length > 0 && !isFormPath(pathname);

  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <a
        href="#contenu"
        className="sr-only z-50 rounded-control bg-surface px-4 py-3 text-sm font-semibold text-text shadow-overlay focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skipToContent')}
      </a>
      <Sidebar main={main} secondary={secondary} />
      <div className="flex flex-1 flex-col md:pl-18 xl:pl-60">
        <Topbar />
        <MobileHeader />
        <main
          id="contenu"
          // Mobile : place pour la barre basse, et pour le « + » qui ne doit pas masquer le bas de la page
          className={cn(
            'mx-auto w-full max-w-7xl flex-1 px-4 pt-6 md:px-8 md:pt-8 md:pb-10',
            showQuickCreate ? 'pb-40' : 'pb-24',
          )}
        >
          <Outlet />
        </main>
      </div>
      {showQuickCreate && <QuickCreate actions={quickActions} />}
      <BottomNav
        tabs={all.filter((item) => item.mobile === 'tab')}
        more={all.filter((item) => item.mobile === 'more')}
      />
    </div>
  );
}
