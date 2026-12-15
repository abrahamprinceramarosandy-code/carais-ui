import { Check } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Bouton bascule, état annoncé par aria-pressed. */
export function FilterChip({
  active,
  className,
  children,
  ...props
}: ComponentProps<'button'> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
        active
          ? 'border-ink bg-ink text-white'
          : 'border-border-strong bg-surface text-text hover:border-text-disabled',
        className,
      )}
      {...props}
    >
      {active && <Check aria-hidden className="size-4" strokeWidth={2} />}
      {children}
    </button>
  );
}
