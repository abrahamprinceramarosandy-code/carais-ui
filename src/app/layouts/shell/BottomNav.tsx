import * as Dialog from '@radix-ui/react-dialog';
import { Ellipsis, LogOut, UserRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { useLogout } from '@/shared/auth/useLogout';
import { cn } from '@/shared/lib/cn';
import type { NavItem } from '../nav-items';

const TAB =
  'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors';

function MoreSheet({ items }: { items: readonly NavItem[] }) {
  const { t } = useTranslation();
  const logout = useLogout();
  const row =
    'flex h-12 w-full items-center gap-3 rounded-control px-3 text-md text-text transition-colors hover:bg-surface-alt';

  return (
    <Dialog.Root>
      <Dialog.Trigger className={cn(TAB, 'text-text-secondary')}>
        <Ellipsis aria-hidden className="size-5" strokeWidth={1.8} />
        {t('nav.more')}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink-deep/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 rounded-t-card bg-surface px-3 pt-3 pb-safe shadow-overlay"
        >
          <div className="flex items-center justify-between px-3 pb-2">
            <Dialog.Title className="text-base font-semibold text-text">{t('nav.moreTitle')}</Dialog.Title>
            <Dialog.Close
              aria-label={t('actions.close')}
              className="flex size-11 items-center justify-center rounded-control text-text-secondary hover:bg-surface-alt"
            >
              <X aria-hidden className="size-5" strokeWidth={1.8} />
            </Dialog.Close>
          </div>
          <nav className="flex flex-col gap-0.5 pb-3">
            {items.map(({ to, labelKey, icon: Icon }) => (
              <Dialog.Close key={to} asChild>
                <Link to={to} className={row}>
                  <Icon aria-hidden className="size-5 text-text-secondary" strokeWidth={1.8} />
                  {t(labelKey)}
                </Link>
              </Dialog.Close>
            ))}
            <Dialog.Close asChild>
              <Link to="/profil" className={row}>
                <UserRound aria-hidden className="size-5 text-text-secondary" strokeWidth={1.8} />
                {t('nav.profile')}
              </Link>
            </Dialog.Close>
            <div className="my-1 h-px bg-border-subtle" />
            <button
              type="button"
              className={row}
              disabled={logout.isPending}
              onClick={() => {
                logout.mutate('logout');
              }}
            >
              <LogOut aria-hidden className="size-5 text-text-secondary" strokeWidth={1.8} />
              {t('actions.logout')}
            </button>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function BottomNav({ tabs, more }: { tabs: readonly NavItem[]; more: readonly NavItem[] }) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface pb-safe md:hidden"
    >
      <div className="flex h-16 w-full">
        {tabs.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => cn(TAB, isActive ? 'text-brand' : 'text-text-secondary')}
          >
            <Icon aria-hidden className="size-5" strokeWidth={1.8} />
            <span className="max-w-full truncate px-1">{t(labelKey)}</span>
          </NavLink>
        ))}
        <MoreSheet items={more} />
      </div>
    </nav>
  );
}
