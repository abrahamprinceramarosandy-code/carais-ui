import { CircleCheck, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhone } from '@/shared/lib/format/phone';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Pagination } from '@/shared/ui/Pagination';
import { useCollectionCustomers } from '../api/queries';
import type { CollectionCustomer, OpenInvoice } from '../api/types';
import {
  type CollectionListState,
  DEFAULT_COLLECTION_STATE,
  hasCollectionFilters,
  isInvoiceTab,
  toCollectionQuery,
} from '../hooks/collection-list-params';
import { actionLabelKey } from '../lib/collection-labels';
import { CollectionListFilters } from './CollectionListFilters';
import { DaysChip } from './DaysChip';
import { OverdueInvoiceList } from './OverdueInvoiceList';

interface CollectionCustomerListProps {
  state: CollectionListState;
  update: (patch: Partial<CollectionListState>, options?: { replace?: boolean }) => void;
  clientHref: (customerId: string) => string;
  invoiceHref: (invoice: OpenInvoice) => string;
  /** Panneau du client ouvert à côté : liste plus étroite. */
  compact: boolean;
}

/** Dernière action, ou promesse en attente (la maquette affiche « Promesse pour aujourd'hui »). */
function ActionCell({ row }: { row: CollectionCustomer }) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  return (
    <span className="flex flex-col gap-0.5 text-sm">
      {row.pendingPromise ? (
        <span className="font-semibold text-warning-fg">
          {t('list.promise', {
            amount: money.format(row.pendingPromise.amount),
            date: formatDate(row.pendingPromise.promisedDate),
          })}
        </span>
      ) : (
        <span className="text-text-secondary">
          {row.lastAction
            ? t('list.lastAction', {
                action: t(actionLabelKey(row.lastAction)),
                date: formatDate(row.lastAction.date),
              })
            : t('list.noAction')}
        </span>
      )}
      {row.nextActionDate && (
        <span className="text-xs text-text-secondary">
          {t('list.nextAction', { date: formatDate(row.nextActionDate) })}
        </span>
      )}
      {row.brokenPromiseCount > 0 && (
        <span className="text-xs font-semibold text-danger-fg">
          {t('list.brokenPromises', { count: row.brokenPromiseCount })}
        </span>
      )}
    </span>
  );
}

/**
 * Liste « À relancer » : factures en retard (défaut), clients en retard ou tous les clients qui doivent. Un clic
 * ouvre le recouvrement du client (panneau de droite).
 */
export function CollectionCustomerList({
  state,
  update,
  clientHref,
  invoiceHref,
  compact,
}: CollectionCustomerListProps) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const byInvoice = isInvoiceTab(state.tab);
  // La vue « factures » ne lit pas les clients (requête désactivée)
  const customers = useCollectionCustomers(toCollectionQuery(state), !byInvoice);
  const items = customers.data?.items ?? [];
  const filtered = hasCollectionFilters(state);
  const clear = () => {
    update({ ...DEFAULT_COLLECTION_STATE, tab: state.tab });
  };

  const columns: DataTableColumn<CollectionCustomer>[] = [
    {
      id: 'customer',
      header: t('list.columns.customer'),
      cell: (row) => (
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-text">{row.customer.name}</span>
          <span className="text-xs font-normal text-text-secondary tabular-nums">
            {formatPhone(row.customer.phone)}
            {row.overdueInvoiceCount > 0 && ` · ${t('list.invoices', { count: row.overdueInvoiceCount })}`}
          </span>
        </span>
      ),
    },
    { id: 'days', header: t('list.columns.days'), cell: (row) => <DaysChip days={row.daysOverdue} /> },
    {
      id: 'balance',
      header: t('list.columns.balance'),
      align: 'right',
      cell: (row) => (
        <span className="flex flex-col items-end gap-0.5">
          <span className="font-semibold text-text tabular-nums">{money.format(row.balance)}</span>
          {row.overdueAmount > 0 && row.overdueAmount < row.balance && (
            <span className="text-xs text-danger-fg tabular-nums">
              {t('list.overdueOf', { amount: money.format(row.overdueAmount) })}
            </span>
          )}
        </span>
      ),
    },
    { id: 'lastAction', header: t('list.columns.lastAction'), cell: (row) => <ActionCell row={row} /> },
  ];

  let body;
  if (byInvoice) {
    body = (
      <OverdueInvoiceList
        state={state}
        update={update}
        clear={clear}
        invoiceHref={invoiceHref}
        compact={compact}
      />
    );
  } else if (customers.isError && !customers.data) {
    body = (
      <ErrorState
        title={t('list.error')}
        message={getErrorMessage(customers.error)}
        onRetry={() => void customers.refetch()}
        retrying={customers.isRefetching}
      />
    );
  } else if (!customers.isPending && items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={SearchX}
        title={t('list.noResults.title')}
        description={t('list.noResults.description')}
        action={
          <Button variant="secondary" onClick={clear}>
            {t('list.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={CircleCheck}
        title={state.tab === 'overdue' ? t('list.empty.title') : t('list.emptyAll.title')}
        description={state.tab === 'overdue' ? t('list.empty.description') : t('list.emptyAll.description')}
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', customers.isPlaceholderData && 'opacity-60')}>
        <DataTable
          caption={t('list.caption')}
          rows={items}
          columns={columns}
          getRowId={(row) => row.customer.id}
          getRowHref={(row) => clientHref(row.customer.id)}
          getRowLabel={(row) => t('list.rowLabel', { name: row.customer.name })}
          isLoading={customers.isPending}
          renderCard={(row) => (
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col items-start gap-1">
                <span className="max-w-full truncate font-semibold text-text">{row.customer.name}</span>
                <DaysChip days={row.daysOverdue} />
                <ActionCell row={row} />
              </div>
              <span className="shrink-0 font-semibold text-text tabular-nums">
                {money.format(row.balance)}
              </span>
            </div>
          )}
        />
        {customers.data && (
          <Pagination
            page={customers.data.page}
            pageSize={customers.data.pageSize || LIST_PAGE_SIZE}
            total={customers.data.total}
            onPageChange={(page) => {
              update({ page, client: state.client });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CollectionListFilters
        state={state}
        update={update}
        clear={clear}
        showClear={filtered && (byInvoice || items.length > 0)}
      />
      {body}
    </Card>
  );
}
