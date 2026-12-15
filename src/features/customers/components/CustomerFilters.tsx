import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import type { UserRef } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { FilterChip } from '@/shared/ui/FilterChip';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import {
  CLEARED_FILTERS,
  type CustomerListState,
  DEFAULT_STATE,
  hasActiveFilters,
  type StatusFilter,
} from '../hooks/list-params';

interface CustomerFiltersProps {
  state: CustomerListState;
  update: (patch: Partial<CustomerListState>, options?: { replace?: boolean }) => void;
  salesReps: readonly UserRef[];
  /** Masqué quand l'état vide propose déjà « Effacer les filtres ». */
  showClear: boolean;
}

/** Sur mobile, les filtres détaillés sont repliés derrière le bouton « Filtres ». */
export function CustomerFilters({ state, update, salesReps, showClear }: CustomerFiltersProps) {
  const { t } = useTranslation('customers');
  const panelId = useId();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const [city, setCity] = useDebouncedField(state.city, (value) => {
    update({ city: value }, { replace: true });
  });
  const advancedCount =
    Number(state.salesRepId !== '') +
    Number(state.city !== '') +
    Number(state.status !== DEFAULT_STATE.status);
  const [expanded, setExpanded] = useState(advancedCount > 0);

  const statusOptions = [
    { value: 'active', label: t('list.filters.statusActive') },
    { value: 'inactive', label: t('list.filters.statusInactive') },
    { value: 'all', label: t('list.filters.statusAll') },
  ] satisfies { value: StatusFilter; label: string }[];

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <SearchInput
        label={t('list.searchLabel')}
        placeholder={t('list.searchPlaceholder')}
        value={search}
        onChange={setSearch}
      />
      <div role="group" aria-label={t('list.filters.label')} className="flex flex-wrap items-center gap-2">
        <FilterChip
          active={state.withBalance}
          onClick={() => {
            update({ withBalance: !state.withBalance });
          }}
        >
          {t('list.filters.withBalance')}
        </FilterChip>
        <FilterChip
          active={state.overdue}
          onClick={() => {
            update({ overdue: !state.overdue });
          }}
        >
          {t('list.filters.overdue')}
        </FilterChip>
        <FilterChip
          active={state.overLimit}
          onClick={() => {
            update({ overLimit: !state.overLimit });
          }}
        >
          {t('list.filters.overLimit')}
        </FilterChip>
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => {
            setExpanded((value) => !value);
          }}
        >
          <SlidersHorizontal aria-hidden className="size-4" strokeWidth={2} />
          {advancedCount > 0 ? t('list.filters.moreCount', { count: advancedCount }) : t('list.filters.more')}
        </Button>
      </div>
      <div
        id={panelId}
        className={cn('gap-3 md:grid md:grid-cols-2 xl:grid-cols-3', expanded ? 'grid' : 'hidden')}
      >
        <SelectField
          label={t('list.filters.salesRep')}
          placeholder={t('list.filters.allSalesReps')}
          options={salesReps.map((rep) => ({ value: rep.id, label: rep.fullName }))}
          value={state.salesRepId}
          onChange={(event) => {
            update({ salesRepId: event.target.value });
          }}
        />
        <TextField
          label={t('list.filters.city')}
          placeholder={t('list.filters.cityPlaceholder')}
          value={city}
          compact
          onChange={(event) => {
            setCity(event.target.value);
          }}
        />
        <SelectField
          label={t('list.filters.status')}
          options={statusOptions}
          value={state.status}
          onChange={(event) => {
            const status = statusOptions.find((option) => option.value === event.target.value)?.value;
            if (status) update({ status });
          }}
        />
      </div>
      {showClear && hasActiveFilters(state) && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            update(CLEARED_FILTERS);
          }}
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('list.filters.clear')}
        </Button>
      )}
    </div>
  );
}
