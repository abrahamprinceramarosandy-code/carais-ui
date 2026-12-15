import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import type { UserRef } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusChips } from '@/shared/ui/StatusChips';
import { TextField } from '@/shared/ui/TextField';
import type { QuoteListCounts } from '../api/types';
import {
  DEFAULT_QUOTE_STATE,
  hasQuoteFilters,
  type QuoteListState,
  STATUS_FILTERS,
} from '../hooks/quote-list-params';

interface QuoteFiltersProps {
  state: QuoteListState;
  update: (patch: Partial<QuoteListState>, options?: { replace?: boolean }) => void;
  salesReps: readonly UserRef[];
  /** Le commercial ne voit que ses devis : pas de filtre par commercial. */
  showSalesRep: boolean;
  /** Masqué quand l'état vide propose déjà « Effacer les filtres ». */
  showClear: boolean;
  /** Nombre de devis par état, selon les autres filtres (absent pendant le premier chargement). */
  counts: QuoteListCounts | undefined;
}

/** Sur mobile, les filtres détaillés sont repliés derrière le bouton « Filtres ». */
export function QuoteFilters({
  state,
  update,
  salesReps,
  showSalesRep,
  showClear,
  counts,
}: QuoteFiltersProps) {
  const { t } = useTranslation('sales');
  const panelId = useId();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const advancedCount = Number(state.salesRepId !== '') + Number(state.from !== '') + Number(state.to !== '');
  const [expanded, setExpanded] = useState(advancedCount > 0);

  const statusOptions = STATUS_FILTERS.map((value) => ({
    value,
    label: value === '' ? t('list.filters.all') : t(`list.filters.statuses.${value}`),
    count: counts?.[value === '' ? 'all' : value],
  }));

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <div className="flex items-center gap-2">
        <SearchInput
          label={t('list.filters.search')}
          placeholder={t('list.filters.searchPlaceholder')}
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
          {advancedCount > 0 ? t('list.filters.moreCount', { count: advancedCount }) : t('list.filters.more')}
        </Button>
      </div>
      <StatusChips
        label={t('list.filters.status')}
        value={state.status}
        options={statusOptions}
        onChange={(status) => {
          update({ status });
        }}
      />
      <div
        id={panelId}
        role="group"
        aria-label={t('list.filters.label')}
        className={cn(
          'gap-3 md:grid',
          showSalesRep ? 'md:grid-cols-3' : 'md:grid-cols-2',
          expanded ? 'grid' : 'hidden',
        )}
      >
        {showSalesRep && (
          <SelectField
            label={t('list.filters.salesRep')}
            placeholder={t('list.filters.allSalesReps')}
            options={salesReps.map((rep) => ({ value: rep.id, label: rep.fullName }))}
            value={state.salesRepId}
            onChange={(event) => {
              update({ salesRepId: event.target.value });
            }}
          />
        )}
        <TextField
          label={t('list.filters.from')}
          type="date"
          compact
          value={state.from}
          max={state.to || undefined}
          onChange={(event) => {
            update({ from: event.target.value });
          }}
        />
        <TextField
          label={t('list.filters.to')}
          type="date"
          compact
          value={state.to}
          min={state.from || undefined}
          onChange={(event) => {
            update({ to: event.target.value });
          }}
        />
      </div>
      {showClear && hasQuoteFilters(state) && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            update(DEFAULT_QUOTE_STATE);
          }}
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('list.filters.clear')}
        </Button>
      )}
    </div>
  );
}
