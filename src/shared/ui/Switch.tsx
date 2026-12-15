import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/shared/lib/cn';

export interface SwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'id' | 'role'> {
  label: string;
  /** Explication sous le libellé (ce que change l'interrupteur). */
  hint?: ReactNode;
}

/**
 * Interrupteur oui / non : case à cocher native (clavier, formulaire, React Hook Form) présentée en bascule,
 * annoncée « commutateur » par les lecteurs d'écran. Cible tactile ≥ 44 px (ligne entière cliquable).
 */
export function Switch({ label, hint, className, ...props }: SwitchProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cn('flex min-h-11 items-start justify-between gap-4', className)}>
      {/* L'explication décrit l'interrupteur (aria-describedby) sans faire partie de son nom */}
      <div className="flex flex-col gap-0.5 pt-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-text">
          {label}
        </label>
        {hint && (
          <span id={hintId} className="text-sm text-text-secondary">
            {hint}
          </span>
        )}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-describedby={hint ? hintId : undefined}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-text-tertiary transition-colors',
          'before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-surface before:shadow-card before:transition-transform',
          'checked:bg-ink checked:before:translate-x-5',
          'focus-visible:ring-3 focus-visible:ring-ink/25 focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
        {...props}
      />
    </div>
  );
}
