import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { UNPAID_INVOICE_STATUSES } from '@/shared/ui/status/sales-status';
import { useInvoices } from '../api/queries';
import type { InvoiceListItem } from '../api/types';
import { invoiceBadge } from '../lib/document-status';

/** Une page de 40 factures ouvertes (autant qu'avant, quand émises et payées en partie étaient lues séparément). */
const PICK_SIZE = 40;

/** Plus en retard d'abord, puis échéance la plus proche. */
function byUrgency(a: InvoiceListItem, b: InvoiceListItem): number {
  if (a.daysOverdue !== b.daysOverdue) return b.daysOverdue - a.daysOverdue;
  return a.dueDate.localeCompare(b.dueDate);
}

/** « Encaisser » depuis le bouton « + » : choisir la facture que le client règle (émise ou payée en partie). */
export default function PaymentPickerPage() {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const invoices = useInvoices({
    page: 1,
    pageSize: PICK_SIZE,
    status: [...UNPAID_INVOICE_STATUSES],
    ...(q ? { q } : {}),
  });
  const items = [...(invoices.data?.items ?? [])].sort(byUrgency);

  let results;
  if (invoices.isPending) {
    results = (
      <div aria-busy className="flex flex-col gap-2 p-4">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-16 w-full rounded-control" />
        ))}
      </div>
    );
  } else if (invoices.isError && !invoices.data) {
    results = (
      <ErrorState
        title={t('invoices.list.error')}
        message={getErrorMessage(invoices.error)}
        onRetry={() => void invoices.refetch()}
        retrying={invoices.isRefetching}
      />
    );
  } else if (items.length === 0) {
    results = <p className="p-4 text-sm text-text-secondary md:p-5">{t('payments.pick.empty')}</p>;
  } else {
    results = (
      <ul className="divide-y divide-border-subtle">
        {items.map((invoice) => (
          <li key={invoice.id}>
            <Link
              to={`/ventes/factures/${invoice.id}/encaisser`}
              aria-label={t('payments.pick.pick', {
                number: invoice.number ?? '',
                customer: invoice.customer.name,
              })}
              className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-surface-alt md:px-5"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-semibold text-text">{invoice.customer.name}</span>
                <span className="text-sm text-text-secondary tabular-nums">
                  {invoice.number} ·{' '}
                  {invoice.isOverdue
                    ? t('invoices.list.overdueDays', { count: invoice.daysOverdue })
                    : t('invoices.list.dueOn', { date: formatDate(invoice.dueDate) })}
                </span>
                <StatusBadge status={invoiceBadge(invoice)} />
              </span>
              <span className="flex shrink-0 items-center gap-2 font-semibold text-text tabular-nums">
                {money.format(invoice.balanceDue)}
                <ChevronRight aria-hidden className="size-4.5 text-text-tertiary" strokeWidth={2} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <PageTitle title={t('payments.pick.title')} />
      <PageHeader title={t('payments.pick.title')} description={t('payments.pick.description')} />
      <Card className="overflow-hidden">
        <div className="border-b border-border-subtle p-4 md:p-5">
          <SearchInput
            label={t('payments.pick.search')}
            placeholder={t('invoices.list.searchPlaceholder')}
            value={search}
            onChange={setSearch}
          />
        </div>
        {results}
      </Card>
    </>
  );
}
