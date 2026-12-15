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
import type { DocumentListState } from '../hooks/document-list-params';

/** Période (2 champs), plus le commercial et le menu des modes de paiement quand ils sont affichés. */
const GRID_COLUMNS = ['md:grid-cols-2', 'md:grid-cols-3', 'md:grid-cols-2 xl:grid-cols-4'] as const;

interface DocumentFiltersProps<S extends string> {
  state: DocumentListState<S>;
  update: (patch: Partial<DocumentListState<S>>, options?: { replace?: boolean }) => void;
  searchLabel: string;
  searchPlaceholder: string;
  /** Filtre d'état (ou de mode de paiement) : valeurs, libellés et nombre de documents (compteurs de l'API). */
  statusLabel: string;
  allStatusesLabel: string;
  statusOptions: readonly { value: S; label: string; count?: number }[];
  /** Nombre de documents de tous les états (pastille « Tous »). */
  allCount?: number;
  /** Pastilles toujours visibles (états) ou menu dans les filtres repliables (modes de paiement). */
  statusControl?: 'chips' | 'select';
  /** Absent : pas de filtre par commercial (commercial connecté, BL, paiements). */
  salesReps?: readonly UserRef[];
  /** Masqué quand l'état vide propose déjà « Effacer les filtres ». */
  showClear: boolean;
  hasFilters: boolean;
  onClear: () => void;
}

/** Recherche (300 ms), état, commercial et période. Sur mobile, les filtres sont repliés derrière « Filtres ». */
export function DocumentFilters<S extends string>({
  state,
  update,
  searchLabel,
  searchPlaceholder,
  statusLabel,
  allStatusesLabel,
  statusOptions,
  allCount,
  statusControl = 'chips',
  salesReps,
  showClear,
  hasFilters,
  onClear,
}: DocumentFiltersProps<S>) {
  const { t } = useTranslation('sales');
  const panelId = useId();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const chips = statusControl === 'chips';
  const advancedCount =
    Number(!chips && state.status !== '') +
    Number(state.salesRepId !== '') +
    Number(state.from !== '') +
    Number(state.to !== '');
  const [expanded, setExpanded] = useState(advancedCount > 0);

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <div className="flex items-center gap-2">
        <SearchInput
          label={searchLabel}
          placeholder={searchPlaceholder}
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
      {chips && (
        <StatusChips
          label={statusLabel}
          value={state.status}
          options={[{ value: '', label: t('lists.filters.all'), count: allCount }, ...statusOptions]}
          onChange={(status) => {
            update({ status });
          }}
        />
      )}
      <div
        id={panelId}
        role="group"
        aria-label={t('lists.filters.label')}
        className={cn(
          'gap-3 md:grid',
          GRID_COLUMNS[Number(!chips) + Number(Boolean(salesReps))],
          expanded ? 'grid' : 'hidden',
        )}
      >
        {!chips && (
          <SelectField
            label={statusLabel}
            placeholder={allStatusesLabel}
            options={statusOptions}
            value={state.status}
            onChange={(event) => {
              update({
                status: statusOptions.find((option) => option.value === event.target.value)?.value ?? '',
              });
            }}
          />
        )}
        {salesReps && (
          <SelectField
            label={t('lists.filters.salesRep')}
            placeholder={t('lists.filters.allSalesReps')}
            options={salesReps.map((rep) => ({ value: rep.id, label: rep.fullName }))}
            value={state.salesRepId}
            onChange={(event) => {
              update({ salesRepId: event.target.value });
            }}
          />
        )}
        <TextField
          label={t('lists.filters.from')}
          type="date"
          compact
          value={state.from}
          max={state.to || undefined}
          onChange={(event) => {
            update({ from: event.target.value });
          }}
        />
        <TextField
          label={t('lists.filters.to')}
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
        <Button variant="ghost" size="sm" className="self-start" onClick={onClear}>
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('lists.filters.clear')}
        </Button>
      )}
    </div>
  );
}
