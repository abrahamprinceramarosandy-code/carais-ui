import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui/Logo';
import type { NavItem } from '../nav-items';

function SidebarLink({ item }: { item: NavItem }) {
  const { t } = useTranslation();
  const { icon: Icon } = item;
  const label = t(item.labelKey);
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      title={label}
      className={({ isActive }) =>
        cn(
          'flex h-11 items-center gap-3 rounded-item px-3 text-sm font-medium transition-colors md:justify-center xl:justify-start',
          isActive ? 'bg-ink-soft text-sand-light' : 'text-ink-muted hover:bg-ink-soft hover:text-white',
        )
      }
    >
      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
      <span className="md:sr-only xl:not-sr-only">{label}</span>
    </NavLink>
  );
}

/** Complète à partir de xl, icônes seules sur tablette. */
export function Sidebar({ main, secondary }: { main: readonly NavItem[]; secondary: readonly NavItem[] }) {
  const { t } = useTranslation();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden flex-col bg-ink md:flex md:w-18 xl:w-60">
      <div className="flex h-16 shrink-0 items-center justify-center px-4 xl:justify-start xl:px-5">
        <Logo variant="white" className="hidden h-8 xl:block" />
        <Logo variant="symbolWhite" className="h-8 xl:hidden" />
      </div>
      <nav aria-label={t('nav.main')} className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        {main.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
      </nav>
      {secondary.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-white/10 px-3 py-3">
          {secondary.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
        </div>
      )}
    </aside>
  );
}
