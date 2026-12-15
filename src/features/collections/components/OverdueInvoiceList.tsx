import { CircleCheck, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format/date';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Pagination } from '@/shared/ui/Pagination';
import { useOverdueInvoices } from '../api/queries';
import type { OpenInvoice } from '../api/types';
import {
  type CollectionListState,
  hasCollectionFilters,
  INVOICE_TABS,
  toInvoiceQuery,
} from '../hooks/collection-list-params';
import { actionLabelKey } from '../lib/collection-labels';
import { DaysChip } from './DaysChip';

interface OverdueInvoiceListProps {
  state: CollectionListState;
  update: (patch: Partial<CollectionListState>) => void;
  clear: () => void;
  /** Panneau du client, la facture choisie d'avance pour la relance. */
  invoiceHref: (invoice: OpenInvoice) => string;
  /** Liste rétrécie par le panneau du client : sans commercial ni bouton (la ligne ouvre déjà la relance). */
  compact: boolean;
}

/** Suivi de la facture : dernière action, nombre de relances, prochaine action prévue. */
function FollowUpCell({ invoice }: { invoice: OpenInvoice }) {
  const { t } = useTranslation('collections');
  const { lastAction, reminderCount, nextActionDate } = invoice.collection;
  return (
    <span className="flex flex-col gap-0.5 text-sm">
      <span className="text-text-secondary">
        {lastAction
          ? t('list.lastAction', { action: t(actionLabelKey(lastAction)), date: formatDate(lastAction.date) })
          : t('list.noAction')}
        {reminderCount > 1 && ` · ${t('list.reminders', { count: reminderCount })}`}
      </span>
      {nextActionDate && (
        <span className="text-xs text-text-secondary">
          {t('list.nextAction', { date: formatDate(nextActionDate) })}
        </span>
      )}
    </span>
  );
}

/** « F-0198 · échue le 19/08/2026 » ou, pas encore échue, « F-0231 · à payer avant le 20/10/2026 ». */
function dueLabelKey(invoice: OpenInvoice) {
  return invoice.isOverdue ? 'list.invoiceDue' : 'list.invoiceUpcoming';
}

/**
 * Factures impayées (en retard, à venir ou toutes) : client, numéro, échéance, retard, reste dû, suivi. Un clic ouvre
 * le recouvrement du client avec la facture choisie pour la relance.
 */
export function OverdueInvoiceList({ state, update, clear, invoiceHref, compact }: OverdueInvoiceListProps) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const canRemind = can(role, 'collections.edit') && !compact;
  const showSalesRep = (role === 'ADMIN' || role === 'MANAGER') && !compact;
  const invoices = useOverdueInvoices(toInvoiceQuery(state));
  const view = INVOICE_TABS.find((tab) => tab === state.tab) ?? 'invoices';
  const items = invoices.data?.items ?? [];

  const columns: DataTableColumn<OpenInvoice>[] = [
    {
      id: 'invoice',
      header: t('list.columns.customer'),
      cell: (row) => (
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-text">{row.customer.name}</span>
          <span className="text-xs font-normal text-text-secondary tabular-nums">
            {t(dueLabelKey(row), { number: row.number ?? '', date: formatDate(row.dueDate) })}
          </span>
        </span>
      ),
    },
    { id: 'days', header: t('list.columns.days'), cell: (row) => <DaysChip days={row.daysOverdue} /> },
    {
      id: 'balance',
      header: t('list.columns.balance'),
      align: 'right',
      cell: (row) => <span className="font-semibold text-text">{money.format(row.balanceDue)}</span>,
    },
    { id: 'followUp', header: t('list.columns.lastAction'), cell: (row) => <FollowUpCell invoice={row} /> },
    ...(showSalesRep
      ? [
          {
            id: 'salesRep',
            header: t('list.columns.salesRep'),
            visibleFrom: 'xl',
            cell: (row) => <span className="text-text-secondary">{row.salesRep?.fullName ?? '—'}</span>,
          } satisfies DataTableColumn<OpenInvoice>,
        ]
      : []),
    ...(canRemind
      ? [
          {
            id: 'action',
            header: t('list.columns.action'),
            align: 'right',
            cell: (row) => (
              // Au-dessus du lien de la ligne
              <ButtonLink
                to={invoiceHref(row)}
                variant="secondary"
                size="sm"
                className="relative z-10"
                aria-label={t('list.remindInvoice', { number: row.number ?? '', name: row.customer.name })}
              >
                {t('list.remind')}
              </ButtonLink>
            ),
          } satisfies DataTableColumn<OpenInvoice>,
        ]
      : []),
  ];

  if (invoices.isError && !invoices.data) {
    return (
      <ErrorState
        title={t('list.invoiceError')}
        message={getErrorMessage(invoices.error)}
        onRetry={() => void invoices.refetch()}
        retrying={invoices.isRefetching}
      />
    );
  }
  if (!invoices.isPending && items.length === 0) {
    return hasCollectionFilters(state) ? (
      <EmptyState
        icon={SearchX}
        title={t('list.noInvoiceResults')}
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
        title={t(`list.emptyInvoices.${view}`)}
        description={t(`list.emptyInvoicesDescription.${view}`)}
      />
    );
  }
  return (
    <div className={cn('transition-opacity', invoices.isPlaceholderData && 'opacity-60')}>
      <DataTable
        caption={t(`list.invoiceCaptions.${view}`)}
        rows={items}
        columns={columns}
        getRowId={(row) => row.id}
        getRowHref={invoiceHref}
        getRowLabel={(row) =>
          t('list.invoiceRowLabel', { number: row.number ?? '', name: row.customer.name })
        }
        isLoading={invoices.isPending}
        renderCard={(row) => (
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col items-start gap-1">
              <span className="max-w-full truncate font-semibold text-text">{row.customer.name}</span>
              <span className="text-xs text-text-secondary tabular-nums">
                {t(dueLabelKey(row), { number: row.number ?? '', date: formatDate(row.dueDate) })}
              </span>
              <DaysChip days={row.daysOverdue} />
              <FollowUpCell invoice={row} />
            </div>
            <span className="shrink-0 font-semibold text-text tabular-nums">
              {money.format(row.balanceDue)}
            </span>
          </div>
        )}
      />
      {invoices.data && (
        <Pagination
          page={invoices.data.page}
          pageSize={invoices.data.pageSize || LIST_PAGE_SIZE}
          total={invoices.data.total}
          onPageChange={(page) => {
            update({ page, client: state.client, invoice: state.invoice });
          }}
        />
      )}
    </div>
  );
}
