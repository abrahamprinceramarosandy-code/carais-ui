import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { useDebouncedField } from '@/shared/hooks/useDebouncedField';
import { cn } from '@/shared/lib/cn';
import { useSalesReps } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { FilterChip } from '@/shared/ui/FilterChip';
import { SearchInput } from '@/shared/ui/SearchInput';
import { SelectField } from '@/shared/ui/SelectField';
import { useCollectionSummary, useInvoiceCounts } from '../api/queries';
import {
  AGING_FILTERS,
  type CollectionListState,
  type CollectionTab,
  CUSTOMER_TABS,
  DEFAULT_COLLECTION_STATE,
  INVOICE_TABS,
  isInvoiceTab,
  SORTS,
} from '../hooks/collection-list-params';

interface CollectionListFiltersProps {
  state: CollectionListState;
  update: (patch: Partial<CollectionListState>, options?: { replace?: boolean }) => void;
  clear: () => void;
  /** « Effacer les filtres » : seulement quand un filtre est actif et que la liste n'est pas vide. */
  showClear: boolean;
}

/**
 * Vues en pastilles (factures en retard, à venir, impayées ; clients en retard, tous), recherche et filtres
 * repliables sur téléphone.
 */
export function CollectionListFilters({ state, update, clear, showClear }: CollectionListFiltersProps) {
  const { t } = useTranslation('collections');
  const { t: tc } = useTranslation();
  const { role } = useCurrentUser();
  const panelId = useId();
  const showSalesRep = role === 'ADMIN' || role === 'MANAGER';
  const salesReps = useSalesReps(showSalesRep);
  const summary = useCollectionSummary();
  const counts = useInvoiceCounts({
    ...(state.q ? { q: state.q } : {}),
    ...(state.salesRepId ? { salesRepId: state.salesRepId } : {}),
  }).data;
  const byInvoice = isInvoiceTab(state.tab);
  // La tranche de retard ne s'applique qu'aux factures en retard et aux clients
  const withAging = !byInvoice || state.tab === 'invoices';
  const [search, setSearch] = useDebouncedField(state.q, (q) => {
    update({ q }, { replace: true });
  });
  const advanced = Number(withAging && state.aging !== '') + Number(state.salesRepId !== '');

  const tabCount: Partial<Record<CollectionTab, number>> = {
    invoices: counts?.overdue,
    upcoming: counts?.upcoming,
    unpaid: counts ? counts.ISSUED + counts.PARTIALLY_PAID : undefined,
    overdue: summary.data?.overdueCustomerCount,
  };
  const chip = (tab: CollectionTab) => {
    const count = tabCount[tab];
    return (
      <FilterChip
        key={tab}
        className="h-11"
        active={state.tab === tab}
        onClick={() => {
          // Pas de tranche de retard sur les factures à venir ou toutes les impayées
          update(tab === 'upcoming' || tab === 'unpaid' ? { tab, aging: '' } : { tab });
        }}
      >
        {count === undefined
          ? t(`list.tabs.${tab}`)
          : tc('statusChips.count', { label: t(`list.tabs.${tab}`), count })}
      </FilterChip>
    );
  };
  const [expanded, setExpanded] = useState(advanced > 0);

  return (
    <div className="@container flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
      <h2 className="text-base font-semibold text-text">{t('list.title')}</h2>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div
          role="group"
          aria-label={t('list.tabs.invoiceGroup')}
          className="flex flex-wrap items-center gap-2"
        >
          <span aria-hidden className="text-sm font-medium text-text-secondary">
            {t('list.tabs.invoiceGroup')}
          </span>
          {INVOICE_TABS.map(chip)}
        </div>
        <div
          role="group"
          aria-label={t('list.tabs.customerGroup')}
          className="flex flex-wrap items-center gap-2"
        >
          {CUSTOMER_TABS.map(chip)}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SearchInput
          label={byInvoice ? t('list.searchInvoice') : t('list.search')}
          placeholder={byInvoice ? t('list.searchInvoicePlaceholder') : t('list.searchPlaceholder')}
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
          {advanced > 0 ? t('list.moreCount', { count: advanced }) : t('list.more')}
        </Button>
      </div>
      <div
        id={panelId}
        className={cn(
          'gap-3 md:grid',
          // Trois filtres côte à côte seulement si la carte est large (le panneau du client la réduit)
          showSalesRep && !byInvoice ? 'md:grid-cols-2 @3xl:grid-cols-3' : 'md:grid-cols-2',
          expanded ? 'grid' : 'hidden',
        )}
      >
        {withAging && (
          <SelectField
            label={t('list.aging')}
            placeholder={t('list.agingAll')}
            options={AGING_FILTERS.filter((value) => value !== '').map((value) => ({
              value,
              // Factures : tranche exacte ; clients : retard minimum (l'API n'a pas de maximum par client)
              label: byInvoice ? t(`list.agingRanges.${value}`) : t(`list.agingOptions.${value}`),
            }))}
            value={state.aging}
            onChange={(event) => {
              update({ aging: AGING_FILTERS.find((value) => value === event.target.value) ?? '' });
            }}
          />
        )}
        {showSalesRep && (
          <SelectField
            label={t('list.salesRep')}
            placeholder={t('list.allSalesReps')}
            options={(salesReps.data ?? []).map((rep) => ({ value: rep.id, label: rep.fullName }))}
            value={state.salesRepId}
            onChange={(event) => {
              update({ salesRepId: event.target.value });
            }}
          />
        )}
        {!byInvoice && (
          <SelectField
            label={t('list.sort')}
            options={SORTS.map((value) => ({ value, label: t(`list.sorts.${value}`) }))}
            value={state.sort}
            onChange={(event) => {
              const sort =
                SORTS.find((value) => value === event.target.value) ?? DEFAULT_COLLECTION_STATE.sort;
              // Montants et retards : du plus grand au plus petit ; nom et dates : ordre croissant
              const ascending = sort === 'name' || sort === 'nextActionDate';
              update({ sort, order: ascending ? 'asc' : 'desc' });
            }}
          />
        )}
      </div>
      {showClear && (
        <Button variant="ghost" size="sm" className="self-start" onClick={clear}>
          <X aria-hidden className="size-4" strokeWidth={2} />
          {t('list.clear')}
        </Button>
      )}
    </div>
  );
}
