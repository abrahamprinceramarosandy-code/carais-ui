import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import {
  type SupplierListState,
  type SupplierSort,
  type SupplierStatusFilter,
  supplierListCodec,
} from '../hooks/purchase-list-params';

interface SupplierFiltersProps {
  state: SupplierListState;
  update: (patch: Partial<SupplierListState>, options?: { replace?: boolean }) => void;
  showClear: boolean;
}

/** Recherche (300 ms), statut, ville et tri. Sur mobile, repliés derrière « Filtres ». */
export function SupplierFilters({ state, update, showClear }: SupplierFiltersProps) {
  const { t } = useTranslation('purchases');
  const panelId = useId();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const [city, setCity] = useDebouncedField(state.city, (value) => {
    update({ city: value }, { replace: true });
  });
  const advancedCount = Number(state.status !== 'active') + Number(state.city !== '');
  const [expanded, setExpanded] = useState(advancedCount > 0);

  const statusOptions = [
    { value: 'active', label: t('suppliers.list.filters.statusActive') },
    { value: 'inactive', label: t('suppliers.list.filters.statusInactive') },
    { value: 'all', label: t('suppliers.list.filters.statusAll') },
  ] satisfies { value: SupplierStatusFilter; label: string }[];
  const sortOptions = [
    { value: 'name', label: t('suppliers.list.filters.sortName') },
    { value: 'city', label: t('suppliers.list.filters.sortCity') },
    { value: 'createdAt', label: t('suppliers.list.filters.sortRecent') },
  ] satisfies { value: SupplierSort; label: string }[];

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <div className="flex items-center gap-2">
        <SearchInput
          label={t('suppliers.list.search')}
          placeholder={t('suppliers.list.searchPlaceholder')}
          value={search}
          onChange={setSearch}
          className="flex-1"
        />
        <Button
          variant="ghost"
          className="md:hidden"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => {
            setExpanded((value) => !value);
          }}
        >
          <SlidersHorizontal aria-hidden className="size-4" strokeWidth={2} />
          {advancedCount > 0
            ? t('lists.filters.moreCount', { count: advancedCount })
            : t('lists.filters.more')}
        </Button>
      </div>
      <div
        id={panelId}
        role="group"
        aria-label={t('lists.filters.label')}
        className={cn('gap-3 md:grid md:grid-cols-3', expanded ? 'grid' : 'hidden')}
      >
        <SelectField
          label={t('suppliers.list.filters.status')}
          options={statusOptions}
          value={state.status}
          onChange={(event) => {
            const status = statusOptions.find((option) => option.value === event.target.value)?.value;
            if (status) update({ status });
          }}
        />
        <TextField
          label={t('suppliers.list.filters.city')}
          placeholder={t('suppliers.list.filters.cityPlaceholder')}
          value={city}
          compact
          onChange={(event) => {
            setCity(event.target.value);
          }}
        />
        <SelectField
          label={t('suppliers.list.filters.sort')}
          options={sortOptions}
          value={state.sort}
          onChange={(event) => {
            const sort = sortOptions.find((option) => option.value === event.target.value)?.value;
            if (sort) update({ sort });
          }}
        />
      </div>
      {showClear && supplierListCodec.hasFilters(state) && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            update({ q: '', city: '', status: 'active' });
          }}
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('lists.filters.clear')}
        </Button>
      )}
    </div>
  );
}
