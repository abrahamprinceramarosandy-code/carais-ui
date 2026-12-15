import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCurrentUser } from '@/shared/auth/session';
import { useLogout } from '@/shared/auth/useLogout';
import { UserAvatar } from '@/shared/ui/UserAvatar';

const ITEM =
  'flex h-11 cursor-pointer items-center gap-2.5 rounded-item px-3 text-sm text-text outline-none select-none data-highlighted:bg-surface-alt data-disabled:cursor-not-allowed data-disabled:opacity-60';

export function UserMenu() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const logout = useLogout();
  const subtitle = t('account.companyRole', { company: user.company.name, role: t(`roles.${user.role}`) });

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t('nav.userMenu')}
        className="flex min-h-11 items-center gap-3 rounded-control px-1.5 text-left transition-colors hover:bg-surface-alt md:px-2"
      >
        <UserAvatar fullName={user.fullName} />
        <span className="hidden min-w-0 flex-col md:flex">
          <span className="truncate text-sm font-semibold text-text">{user.fullName}</span>
          <span className="truncate text-xs text-text-secondary">{subtitle}</span>
        </span>
        <ChevronDown aria-hidden className="hidden size-4 text-text-secondary md:block" strokeWidth={2} />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-60 rounded-card border border-border bg-surface p-1.5 shadow-overlay"
        >
          <div className="flex flex-col gap-0.5 px-3 pt-2 pb-2.5">
            <span className="text-sm font-semibold text-text">{user.fullName}</span>
            <span className="text-xs text-text-secondary">{subtitle}</span>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border-subtle" />
          <DropdownMenu.Item asChild className={ITEM}>
            <Link to="/profil">
              <UserRound aria-hidden className="size-4.5 text-text-secondary" strokeWidth={1.8} />
              {t('nav.profile')}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={ITEM}
            disabled={logout.isPending}
            onSelect={() => {
              logout.mutate('logout');
            }}
          >
            <LogOut aria-hidden className="size-4.5 text-text-secondary" strokeWidth={1.8} />
            {t('actions.logout')}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
