import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import type { ReferenceItem } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { FilterChip } from '@/shared/ui/FilterChip';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import type { ProductSummary } from '../api/types';
import {
  CLEARED_PRODUCT_FILTERS,
  DEFAULT_PRODUCT_STATE,
  hasProductFilters,
  type ProductListState,
  type StatusFilter,
  type StockFilter,
} from '../hooks/list-params';

interface ProductFiltersProps {
  state: ProductListState;
  update: (patch: Partial<ProductListState>, options?: { replace?: boolean }) => void;
  categories: readonly ReferenceItem[];
  summary: ProductSummary | undefined;
  showClear: boolean;
}

export function ProductFilters({ state, update, categories, summary, showClear }: ProductFiltersProps) {
  const { t } = useTranslation('stock');
  const panelId = useId();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const advancedCount =
    Number(state.categoryId !== '') + Number(state.status !== DEFAULT_PRODUCT_STATE.status);
  const [expanded, setExpanded] = useState(advancedCount > 0);

  // Les compteurs portent sur tous les produits actifs : on ne les affiche que sans recherche
  // ni catégorie, sinon ils ne correspondraient pas à la liste.
  const counts = state.q === '' && state.categoryId === '' && state.status === 'active' ? summary : undefined;
  const chips: { value: StockFilter; label: string }[] = [
    {
      value: 'all',
      label: counts ? t('list.filters.all', { count: counts.productCount }) : t('list.filters.allPlain'),
    },
    {
      value: 'TO_ORDER',
      label: counts
        ? t('list.filters.toOrder', { count: counts.lowCount + counts.outCount })
        : t('list.filters.toOrderPlain'),
    },
    {
      value: 'OUT',
      label: counts ? t('list.filters.out', { count: counts.outCount }) : t('list.filters.outPlain'),
    },
    {
      value: 'DORMANT',
      label: counts
        ? t('list.filters.dormant', { count: counts.dormantCount })
        : t('list.filters.dormantPlain'),
    },
  ];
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
        {chips.map((chip) => (
          <FilterChip
            key={chip.value}
            active={state.stock === chip.value}
            onClick={() => {
              update({ stock: chip.value });
            }}
          >
            {chip.label}
          </FilterChip>
        ))}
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
          label={t('list.filters.category')}
          placeholder={t('list.filters.allCategories')}
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
          value={state.categoryId}
          onChange={(event) => {
            update({ categoryId: event.target.value });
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
      {showClear && hasProductFilters(state) && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            update(CLEARED_PRODUCT_FILTERS);
          }}
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('list.filters.clear')}
        </Button>
      )}
    </div>
  );
}
