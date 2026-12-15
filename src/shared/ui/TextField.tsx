import { CircleAlert } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/shared/lib/cn';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string;
  error?: string;
  /**
   * En erreur sans message sous le champ : le message est affiché ailleurs (ligne d'un tableau, champ étroit) et
   * relié par `aria-describedby`.
   */
  invalid?: boolean;
  hint?: ReactNode;
  /** Élément placé à droite dans le champ (bouton afficher le mot de passe…). */
  endAdornment?: ReactNode;
  /** Lien placé à droite du libellé (ex. « Mot de passe oublié ? »). */
  labelAside?: ReactNode;
  /** 44 px au lieu de 48 px : aligné sur les listes déroulantes (barres de filtres). */
  compact?: boolean;
  /** Grand format (64 px, texte 24 px) : montant clé d'un écran, comme « Montant reçu ». */
  large?: boolean;
  /** Libellé réservé aux lecteurs d'écran (champ dans une ligne de tableau déjà titrée). */
  hideLabel?: boolean;
  inputClassName?: string;
}

export function TextField({
  label,
  error,
  invalid = false,
  hint,
  endAdornment,
  labelAside,
  compact = false,
  large = false,
  hideLabel = false,
  className,
  inputClassName,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const hasError = Boolean(error) || invalid;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className={cn('flex items-center justify-between gap-3', hideLabel && 'sr-only')}>
        <label htmlFor={id} className="text-sm font-semibold text-text">
          {label}
        </label>
        {labelAside}
      </div>
      {/* Bordure portée par le conteneur : le suffixe se place à côté du texte, sans le chevaucher. */}
      <div
        className={cn(
          'flex w-full items-center rounded-control border bg-surface transition-colors focus-within:ring-3 has-disabled:cursor-not-allowed has-disabled:bg-surface-alt has-read-only:bg-surface-alt',
          large ? 'h-16' : compact ? 'h-11' : 'h-12',
          hasError
            ? 'border-danger focus-within:ring-danger/15'
            : 'border-border-strong focus-within:border-ink focus-within:ring-ink/12 hover:border-text-disabled',
        )}
      >
        <input
          id={id}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-full w-full min-w-0 flex-1 rounded-control bg-transparent px-3.5 text-text placeholder:text-text-disabled focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:text-text-disabled',
            large ? 'px-4 text-2xl font-bold' : 'text-md',
            endAdornment ? 'pr-2' : undefined,
            inputClassName,
          )}
          {...inputProps}
        />
        {endAdornment && <div className="flex h-full shrink-0 items-center pr-0.5">{endAdornment}</div>}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-text-secondary">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-danger-fg">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}
