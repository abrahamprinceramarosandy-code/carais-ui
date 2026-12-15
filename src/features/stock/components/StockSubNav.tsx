import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { cn } from '@/shared/lib/cn';

const LINKS = [
  { to: '/stock', labelKey: 'nav.products', end: true },
  { to: '/stock/mouvements', labelKey: 'nav.movements', end: false },
  { to: '/stock/inventaires', labelKey: 'nav.inventories', end: false },
] as const;

export function StockSubNav() {
  const { t } = useTranslation('stock');
  return (
    <nav
      aria-label={t('nav.label')}
      className="mb-5 scrollbar-hidden flex gap-1 overflow-x-auto border-b border-border"
    >
      {LINKS.map(({ to, labelKey, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'inline-flex h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors',
              isActive
                ? 'border-brand font-semibold text-text'
                : 'border-transparent text-text-secondary hover:text-text',
            )
          }
        >
          {t(labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
