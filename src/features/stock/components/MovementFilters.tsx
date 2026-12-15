import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import type { MovementType } from '../api/types';
import {
  CLEARED_MOVEMENT_FILTERS,
  hasMovementFilters,
  type MovementFilter,
  type MovementListState,
} from '../hooks/list-params';
import { MovementProductFilter } from './MovementProductFilter';

const TYPES: readonly MovementType[] = ['IN', 'OUT', 'ADJUSTMENT', 'INVENTORY', 'INITIAL'];

interface MovementFiltersProps {
  state: MovementListState;
  update: (patch: Partial<MovementListState>) => void;
  showClear: boolean;
  /** Page Mouvements : filtre par produit (absent dans l'onglet d'une fiche produit). */
  withProduct: boolean;
}

export function MovementFilters({ state, update, showClear, withProduct }: MovementFiltersProps) {
  const { t } = useTranslation('stock');
  const options = TYPES.map((type) => ({ value: type, label: t(`movements.types.${type}`) }));
  const hasFilters = hasMovementFilters(state);

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <div className={cn('grid gap-3', withProduct ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3')}>
        {withProduct && (
          <MovementProductFilter
            productId={state.productId}
            onChange={(productId) => {
              update({ productId });
            }}
          />
        )}
        <SelectField
          label={t('movements.filters.type')}
          placeholder={t('movements.filters.allTypes')}
          options={options}
          value={state.type}
          onChange={(event) => {
            const type: MovementFilter = TYPES.find((value) => value === event.target.value) ?? '';
            update({ type });
          }}
        />
        <TextField
          label={t('movements.filters.from')}
          type="date"
          compact
          value={state.from}
          max={state.to || undefined}
          onChange={(event) => {
            update({ from: event.target.value });
          }}
        />
        <TextField
          label={t('movements.filters.to')}
          type="date"
          compact
          value={state.to}
          min={state.from || undefined}
          onChange={(event) => {
            update({ to: event.target.value });
          }}
        />
      </div>
      {showClear && hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            update(CLEARED_MOVEMENT_FILTERS);
          }}
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('movements.filters.clear')}
        </Button>
      )}
    </div>
  );
}
