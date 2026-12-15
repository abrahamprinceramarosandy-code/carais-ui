import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type {
  DeliveryNoteListItem,
  InvoiceListItem,
  PaymentListItem,
  SalesOrderListItem,
} from '../api/types';
import { DELIVERY_BADGE, invoiceBadge, ORDER_BADGE } from '../lib/document-status';

function NumberCell({ number, sub }: { number: string; sub: string }) {
  return (
    <span className="flex flex-col">
      <span className="font-semibold text-text tabular-nums">{number}</span>
      <span className="text-xs font-normal whitespace-nowrap text-text-secondary tabular-nums">{sub}</span>
    </span>
  );
}

/** Carte mobile : client en titre, numéro et date dessous, badge, montant à droite. */
function DocumentCard({
  title,
  sub,
  badge,
  amount,
}: {
  title: string;
  sub: string;
  badge: ReactNode;
  amount?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col items-start gap-1">
        <span className="max-w-full truncate font-semibold text-text">{title}</span>
        <span className="text-xs text-text-secondary tabular-nums">{sub}</span>
        {badge}
      </div>
      {amount !== undefined && (
        <span className="shrink-0 font-semibold text-text tabular-nums">{amount}</span>
      )}
    </div>
  );
}

interface TableProps<T> {
  rows: readonly T[];
  isLoading: boolean;
  /** Commercial connecté : la colonne « Commercial » n'apporte rien. */
  showSalesRep?: boolean;
}

export function OrderTable({ rows, isLoading, showSalesRep = true }: TableProps<SalesOrderListItem>) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const columns: DataTableColumn<SalesOrderListItem>[] = [
    {
      id: 'number',
      header: t('orders.list.columns.number'),
      cell: (order) => (
        <NumberCell
          number={order.number}
          sub={t('orders.list.orderedOn', { date: formatDate(order.orderDate) })}
        />
      ),
    },
    {
      id: 'customer',
      header: t('orders.list.columns.customer'),
      cell: (order) => (
        <span className="flex flex-col">
          <span>{order.customer.name}</span>
          {order.quote && (
            <span className="text-xs text-text-secondary">
              {t('orders.list.fromQuote', { number: order.quote.number })}
            </span>
          )}
        </span>
      ),
    },
    ...(showSalesRep
      ? [
          {
            id: 'salesRep',
            header: t('orders.list.columns.salesRep'),
            cell: (order: SalesOrderListItem) => (
              <span className="text-text-secondary">{order.salesRep?.fullName ?? '—'}</span>
            ),
            visibleFrom: 'xl' as const,
          },
        ]
      : []),
    {
      id: 'total',
      header: t('orders.list.columns.total'),
      // null pour le magasinier : « — »
      cell: (order) => <span className="font-semibold">{money.format(order.total)}</span>,
      align: 'right',
    },
    {
      id: 'status',
      header: t('orders.list.columns.status'),
      cell: (order) => <StatusBadge status={ORDER_BADGE[order.status]} />,
    },
  ];
  return (
    <DataTable
      caption={t('orders.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(order) => order.id}
      getRowHref={(order) => `/ventes/commandes/${order.id}`}
      getRowLabel={(order) =>
        t('orders.list.rowLabel', { number: order.number, customer: order.customer.name })
      }
      isLoading={isLoading}
      renderCard={(order) => (
        <DocumentCard
          title={order.customer.name}
          sub={`${order.number} · ${formatDate(order.orderDate)}`}
          badge={<StatusBadge status={ORDER_BADGE[order.status]} />}
          amount={order.total == null ? undefined : money.format(order.total)}
        />
      )}
    />
  );
}

export function DeliveryNoteTable({ rows, isLoading }: TableProps<DeliveryNoteListItem>) {
  const { t } = useTranslation('sales');
  const columns: DataTableColumn<DeliveryNoteListItem>[] = [
    {
      id: 'number',
      header: t('deliveries.list.columns.number'),
      cell: (note) => (
        <NumberCell
          number={note.number}
          sub={t('deliveries.list.deliveryOn', { date: formatDate(note.deliveryDate) })}
        />
      ),
    },
    { id: 'customer', header: t('deliveries.list.columns.customer'), cell: (note) => note.customer.name },
    {
      id: 'order',
      header: t('deliveries.list.columns.order'),
      cell: (note) => (
        <span className="text-text-secondary tabular-nums">
          {note.salesOrder?.number ?? t('deliveries.list.noOrder')}
        </span>
      ),
    },
    {
      id: 'lines',
      header: t('deliveries.list.columns.lines'),
      cell: (note) => (
        <span className="text-text-secondary">
          {t('deliveries.list.lineCount', { count: note.lineCount })}
        </span>
      ),
      visibleFrom: 'xl',
    },
    {
      id: 'status',
      header: t('deliveries.list.columns.status'),
      cell: (note) => <StatusBadge status={DELIVERY_BADGE[note.status]} />,
    },
  ];
  return (
    <DataTable
      caption={t('deliveries.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(note) => note.id}
      getRowHref={(note) => `/ventes/livraisons/${note.id}`}
      getRowLabel={(note) =>
        t('deliveries.list.rowLabel', { number: note.number, customer: note.customer.name })
      }
      isLoading={isLoading}
      renderCard={(note) => (
        <DocumentCard
          title={note.customer.name}
          sub={`${note.number} · ${formatDate(note.deliveryDate)} · ${note.salesOrder?.number ?? t('deliveries.list.noOrder')}`}
          badge={<StatusBadge status={DELIVERY_BADGE[note.status]} />}
        />
      )}
    />
  );
}

export function InvoiceTable({ rows, isLoading, showSalesRep = true }: TableProps<InvoiceListItem>) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const number = (invoice: InvoiceListItem) => invoice.number ?? t('invoices.list.draft');
  const due = (invoice: InvoiceListItem) =>
    invoice.isOverdue && invoice.status !== 'DRAFT'
      ? t('invoices.list.overdueDays', { count: invoice.daysOverdue })
      : t('invoices.list.dueOn', { date: formatDate(invoice.dueDate) });
  const columns: DataTableColumn<InvoiceListItem>[] = [
    {
      id: 'number',
      header: t('invoices.list.columns.number'),
      cell: (invoice) => (
        <NumberCell
          number={number(invoice)}
          sub={t('invoices.list.issuedOn', { date: formatDate(invoice.issueDate) })}
        />
      ),
    },
    { id: 'customer', header: t('invoices.list.columns.customer'), cell: (invoice) => invoice.customer.name },
    ...(showSalesRep
      ? [
          {
            id: 'salesRep',
            header: t('invoices.list.columns.salesRep'),
            cell: (invoice: InvoiceListItem) => (
              <span className="text-text-secondary">{invoice.salesRep?.fullName ?? '—'}</span>
            ),
            visibleFrom: 'xl' as const,
          },
        ]
      : []),
    {
      id: 'dueDate',
      header: t('invoices.list.columns.dueDate'),
      // L'en-tête dit déjà « Échéance » : la date seule, ou le retard
      cell: (invoice) =>
        invoice.isOverdue && invoice.status !== 'DRAFT' ? (
          <span className="font-semibold whitespace-nowrap text-danger-fg">{due(invoice)}</span>
        ) : (
          <span className="text-text-secondary tabular-nums">{formatDate(invoice.dueDate)}</span>
        ),
      // Tablette : le badge « En retard » suffit, le tableau débordait avec cette colonne
      visibleFrom: 'xl',
    },
    {
      id: 'total',
      header: t('invoices.list.columns.total'),
      cell: (invoice) => <span className="font-semibold">{money.format(invoice.total)}</span>,
      align: 'right',
    },
    {
      id: 'balance',
      header: t('invoices.list.columns.balance'),
      cell: (invoice) => (
        <span className="text-text-secondary">
          {invoice.status === 'DRAFT' || invoice.status === 'CANCELLED'
            ? '—'
            : money.format(invoice.balanceDue)}
        </span>
      ),
      align: 'right',
      visibleFrom: 'xl',
    },
    {
      id: 'status',
      header: t('invoices.list.columns.status'),
      cell: (invoice) => <StatusBadge status={invoiceBadge(invoice)} />,
    },
  ];
  return (
    <DataTable
      caption={t('invoices.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(invoice) => invoice.id}
      getRowHref={(invoice) => `/ventes/factures/${invoice.id}`}
      getRowLabel={(invoice) =>
        t('invoices.list.rowLabel', { number: number(invoice), customer: invoice.customer.name })
      }
      isLoading={isLoading}
      renderCard={(invoice) => (
        <DocumentCard
          title={invoice.customer.name}
          sub={`${number(invoice)} · ${due(invoice)}`}
          badge={<StatusBadge status={invoiceBadge(invoice)} />}
          amount={money.format(invoice.total)}
        />
      )}
    />
  );
}

export function PaymentTable({ rows, isLoading }: TableProps<PaymentListItem>) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const money = useMoney();
  const invoiceNumber = (payment: PaymentListItem) => payment.invoice.number ?? '—';
  const method = (payment: PaymentListItem) =>
    payment.reference
      ? `${tc(`paymentMethods.${payment.method}`)} · ${payment.reference}`
      : tc(`paymentMethods.${payment.method}`);
  const badge = (payment: PaymentListItem) => (
    <StatusBadge status={payment.cancelledAt ? 'paymentCancelled' : 'paymentRecorded'} />
  );
  const columns: DataTableColumn<PaymentListItem>[] = [
    {
      id: 'date',
      header: t('payments.list.columns.date'),
      cell: (payment) => <span className="tabular-nums">{formatDate(payment.paymentDate)}</span>,
    },
    {
      id: 'invoice',
      header: t('payments.list.columns.invoice'),
      cell: (payment) => <span className="font-semibold tabular-nums">{invoiceNumber(payment)}</span>,
    },
    { id: 'customer', header: t('payments.list.columns.customer'), cell: (payment) => payment.customer.name },
    {
      id: 'method',
      header: t('payments.list.columns.method'),
      cell: (payment) => <span className="text-text-secondary">{method(payment)}</span>,
      visibleFrom: 'xl',
    },
    {
      id: 'amount',
      header: t('payments.list.columns.amount'),
      cell: (payment) => (
        <span className={payment.cancelledAt ? 'text-text-secondary line-through' : 'font-semibold'}>
          {money.format(payment.amount)}
        </span>
      ),
      align: 'right',
    },
    { id: 'status', header: t('payments.list.columns.status'), cell: badge },
  ];
  return (
    <DataTable
      caption={t('payments.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(payment) => payment.id}
      getRowHref={(payment) => `/ventes/factures/${payment.invoice.id}`}
      getRowLabel={(payment) =>
        t('payments.list.rowLabel', { amount: money.format(payment.amount), number: invoiceNumber(payment) })
      }
      isLoading={isLoading}
      renderCard={(payment) => (
        <DocumentCard
          title={payment.customer.name}
          sub={`${formatDate(payment.paymentDate)} · ${invoiceNumber(payment)} · ${method(payment)}`}
          badge={badge(payment)}
          amount={money.format(payment.amount)}
        />
      )}
    />
  );
}
