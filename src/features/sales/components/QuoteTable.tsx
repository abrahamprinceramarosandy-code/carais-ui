import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { QuoteListItem } from '../api/types';
import { quoteBadge } from '../lib/quote-status';

export function QuoteTable({ quotes, isLoading }: { quotes: readonly QuoteListItem[]; isLoading: boolean }) {
  const { t } = useTranslation('sales');
  const money = useMoney();

  const columns: DataTableColumn<QuoteListItem>[] = [
    {
      id: 'number',
      header: t('list.columns.number'),
      cell: (quote) => (
        <span className="flex flex-col">
          <span className="font-semibold text-text tabular-nums">{quote.number}</span>
          <span className="text-xs font-normal text-text-secondary tabular-nums">
            {t('list.issuedOn', { date: formatDate(quote.issueDate) })}
          </span>
        </span>
      ),
    },
    { id: 'customer', header: t('list.columns.customer'), cell: (quote) => quote.customer.name },
    {
      id: 'salesRep',
      header: t('list.columns.salesRep'),
      cell: (quote) => <span className="text-text-secondary">{quote.salesRep?.fullName ?? '—'}</span>,
      visibleFrom: 'xl',
    },
    {
      id: 'validUntil',
      header: t('list.columns.validUntil'),
      cell: (quote) => (
        <span className="text-text-secondary tabular-nums">
          {quote.validUntil ? formatDate(quote.validUntil) : '—'}
        </span>
      ),
      visibleFrom: 'xl',
    },
    {
      id: 'total',
      header: t('list.columns.total'),
      cell: (quote) => <span className="font-semibold">{money.format(quote.total)}</span>,
      align: 'right',
    },
    {
      id: 'status',
      header: t('list.columns.status'),
      cell: (quote) => <StatusBadge status={quoteBadge(quote)} />,
    },
  ];

  return (
    <DataTable
      caption={t('list.caption')}
      rows={quotes}
      columns={columns}
      getRowId={(quote) => quote.id}
      getRowHref={(quote) => `/ventes/devis/${quote.id}`}
      getRowLabel={(quote) => t('list.rowLabel', { number: quote.number, customer: quote.customer.name })}
      isLoading={isLoading}
      renderCard={(quote) => (
        // Badge sous le client : « Transformé en commande » est long, le nom du client reste lisible
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col items-start gap-1">
            <span className="max-w-full truncate font-semibold text-text">{quote.customer.name}</span>
            <span className="text-xs text-text-secondary tabular-nums">
              {quote.number} · {formatDate(quote.issueDate)}
            </span>
            <StatusBadge status={quoteBadge(quote)} />
          </div>
          <span className="shrink-0 font-semibold text-text tabular-nums">{money.format(quote.total)}</span>
        </div>
      )}
    />
  );
}
