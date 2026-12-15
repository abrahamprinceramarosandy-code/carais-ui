import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusChips } from '@/shared/ui/StatusChips';
import { TextField } from '@/shared/ui/TextField';
import { useSupplierOptions } from '../api/queries';
import type { PurchaseListState } from '../hooks/purchase-list-params';

interface PurchaseFiltersProps<S extends string> {
  state: PurchaseListState<S>;
  update: (patch: Partial<PurchaseListState<S>>, options?: { replace?: boolean }) => void;
  searchLabel: string;
  searchPlaceholder: string;
  /** États, avec leur nombre de documents quand l'API le donne (bons de commande). */
  statusOptions: readonly { value: S; label: string; count?: number }[];
  /** Nombre de documents de tous les états (pastille « Tous »). */
  allCount?: number;
  /** Période sur la date du document (bons de commande, réceptions). */
  withPeriod: boolean;
  /** Masqué quand l'état vide propose déjà « Effacer les filtres ». */
  showClear: boolean;
  hasFilters: boolean;
  onClear: () => void;
}

/** Recherche (300 ms), état, fournisseur et période. Sur mobile, les filtres sont repliés derrière « Filtres ». */
export function PurchaseFilters<S extends string>({
  state,
  update,
  searchLabel,
  searchPlaceholder,
  statusOptions,
  allCount,
  withPeriod,
  showClear,
  hasFilters,
  onClear,
}: PurchaseFiltersProps<S>) {
  const { t } = useTranslation('purchases');
  const panelId = useId();
  const suppliers = useSupplierOptions();
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const advancedCount = Number(state.supplierId !== '') + Number(state.from !== '') + Number(state.to !== '');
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
      <StatusChips
        label={t('lists.filters.status')}
        value={state.status}
        options={[{ value: '', label: t('lists.filters.all'), count: allCount }, ...statusOptions]}
        onChange={(status) => {
          update({ status });
        }}
      />
      <div
        id={panelId}
        role="group"
        aria-label={t('lists.filters.label')}
        className={cn(
          'gap-3 md:grid',
          withPeriod ? 'md:grid-cols-3' : 'md:grid-cols-2',
          expanded ? 'grid' : 'hidden',
        )}
      >
        <SelectField
          label={t('lists.filters.supplier')}
          placeholder={t('lists.filters.allSuppliers')}
          options={(suppliers.data?.items ?? []).map((supplier) => ({
            value: supplier.id,
            label: supplier.name,
          }))}
          value={state.supplierId}
          onChange={(event) => {
            update({ supplierId: event.target.value });
          }}
        />
        {withPeriod && (
          <>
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
          </>
        )}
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
