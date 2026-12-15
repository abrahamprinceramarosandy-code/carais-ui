import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { cn } from '@/shared/lib/cn';

export interface SectionNavLink {
  to: string;
  label: string;
}

/** Sections d'une page en pastilles (paramètres) : défilement horizontal sur mobile. */
export function SectionNav({ label, links }: { label: string; links: readonly SectionNavLink[] }) {
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // Sur mobile, la section active peut être hors de l'écran : on la fait défiler en vue
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label={label}
      className="-mx-4 mb-6 scrollbar-hidden overflow-x-auto px-4 md:mx-0 md:px-0"
    >
      <ul className="flex gap-2">
        {links.map((link) => (
          <li key={link.to} className="shrink-0">
            <NavLink
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'border-ink bg-ink font-semibold text-white'
                    : 'border-border-strong bg-surface text-text hover:border-text-disabled',
                )
              }
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
