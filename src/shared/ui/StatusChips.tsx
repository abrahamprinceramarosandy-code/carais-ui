import { useTranslation } from 'react-i18next';
import { FilterChip } from './FilterChip';

export interface StatusChipOption<S extends string> {
  /** '' = tous les états. */
  value: S | '';
  label: string;
  /** Nombre de documents de la pastille (compteurs de l'API) ; absent pendant le premier chargement. */
  count?: number;
}

interface StatusChipsProps<S extends string> {
  /** Nom du groupe pour les lecteurs d'écran (« État »). */
  label: string;
  value: S | '';
  options: readonly StatusChipOption<S>[];
  onChange: (value: S | '') => void;
}

/**
 * Pastilles d'état d'une liste, chacune avec son nombre de documents. Sur téléphone, elles défilent sur une ligne
 * (de bord à bord du bloc de filtres) ; sur ordinateur, elles passent à la ligne.
 */
export function StatusChips<S extends string>({ label, value, options, onChange }: StatusChipsProps<S>) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
    >
      {options.map((option) => (
        <FilterChip
          key={option.value || 'all'}
          className="h-11"
          active={value === option.value}
          onClick={() => {
            onChange(option.value);
          }}
        >
          {option.count === undefined
            ? option.label
            : t('statusChips.count', { label: option.label, count: option.count })}
        </FilterChip>
      ))}
    </div>
  );
}
