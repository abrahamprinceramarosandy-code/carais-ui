import { cn } from '@/shared/lib/cn';

export interface ChoiceCardOption<T extends string> {
  value: T;
  title: string;
  description?: string;
}

interface ChoiceCardsProps<T extends string> {
  legend: string;
  name: string;
  value: T;
  options: readonly ChoiceCardOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Légende visible (par défaut) ou réservée aux lecteurs d'écran. */
  hideLegend?: boolean;
}

/** Boutons radio natifs présentés en cartes (titre + explication), un choix parmi quelques-uns. */
export function ChoiceCards<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  disabled = false,
  hideLegend = false,
}: ChoiceCardsProps<T>) {
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className={cn('mb-1.5 text-sm font-semibold text-text', hideLegend && 'sr-only')}>
        {legend}
      </legend>
      <div className="grid gap-3 md:grid-cols-2">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-not-allowed',
                checked
                  ? 'border-brand bg-brand-tint'
                  : 'border-border-strong bg-surface hover:border-text-disabled',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => {
                  onChange(option.value);
                }}
                className="mt-0.5 size-4.5 shrink-0 cursor-pointer accent-brand"
              />
              <span className="flex flex-col gap-1">
                <span className="text-md font-semibold text-text">{option.title}</span>
                {option.description && (
                  <span className="text-sm text-text-secondary">{option.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
