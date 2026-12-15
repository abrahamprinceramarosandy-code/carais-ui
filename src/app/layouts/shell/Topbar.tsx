import { AlertsBell } from '@/features/alerts';
import { GlobalSearch } from '@/features/search';
import { useCurrentUser } from '@/shared/auth/session';
import { Logo } from '@/shared/ui/Logo';
import { UserMenu } from './UserMenu';

/** Ordinateur et tablette : recherche globale, cloche, menu du compte (entreprise et rôle). */
export function Topbar() {
  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center gap-4 border-b border-border bg-surface px-6 md:flex">
      <div className="min-w-0 flex-1">
        <GlobalSearch variant="field" />
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <AlertsBell />
        <UserMenu />
      </div>
    </header>
  );
}

/** Téléphone : logo, entreprise, loupe, cloche, menu du compte. */
export function MobileHeader() {
  const user = useCurrentUser();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-surface pr-2 pl-4 md:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo variant="symbol" className="h-7" />
        <span className="truncate text-sm font-semibold text-text">{user.company.name}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <GlobalSearch variant="icon" />
        <AlertsBell />
        <UserMenu />
      </div>
    </header>
  );
}
