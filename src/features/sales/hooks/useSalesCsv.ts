import { useTranslation } from 'react-i18next';
import { useCsvFormat } from '@/shared/hooks/useCsvFormat';
import type { CsvColumn } from '@/shared/lib/csv';
import type {
  DeliveryNoteListItem,
  InvoiceListItem,
  PaymentListItem,
  QuoteListItem,
  SalesOrderListItem,
} from '../api/types';
import { DELIVERY_BADGE, invoiceBadge, ORDER_BADGE } from '../lib/document-status';
import { quoteBadge } from '../lib/quote-status';

/** Colonnes des exports CSV des ventes : celles des tableaux, avec les précisions affichées sous chaque cellule. */
export function useSalesCsv() {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const csv = useCsvFormat();

  const quotes: CsvColumn<QuoteListItem>[] = [
    { header: t('list.columns.number'), value: (quote) => quote.number },
    { header: t('export.date'), value: (quote) => csv.date(quote.issueDate) },
    { header: t('list.columns.customer'), value: (quote) => quote.customer.name },
    { header: t('list.columns.salesRep'), value: (quote) => quote.salesRep?.fullName },
    { header: t('list.columns.validUntil'), value: (quote) => csv.date(quote.validUntil) },
    { header: csv.amountHeader(t('list.columns.total')), value: (quote) => csv.amount(quote.total) },
    { header: t('list.columns.status'), value: (quote) => csv.status(quoteBadge(quote)) },
  ];

  const orders = (showSalesRep: boolean): CsvColumn<SalesOrderListItem>[] => [
    { header: t('orders.list.columns.number'), value: (order) => order.number },
    { header: t('export.date'), value: (order) => csv.date(order.orderDate) },
    { header: t('orders.list.columns.customer'), value: (order) => order.customer.name },
    { header: t('export.quote'), value: (order) => order.quote?.number },
    ...(showSalesRep
      ? [
          {
            header: t('orders.list.columns.salesRep'),
            value: (order: SalesOrderListItem) => order.salesRep?.fullName,
          },
        ]
      : []),
    { header: csv.amountHeader(t('orders.list.columns.total')), value: (order) => csv.amount(order.total) },
    { header: t('orders.list.columns.status'), value: (order) => csv.status(ORDER_BADGE[order.status]) },
  ];

  const deliveryNotes: CsvColumn<DeliveryNoteListItem>[] = [
    { header: t('deliveries.list.columns.number'), value: (note) => note.number },
    { header: t('export.date'), value: (note) => csv.date(note.deliveryDate) },
    { header: t('deliveries.list.columns.customer'), value: (note) => note.customer.name },
    { header: t('deliveries.list.columns.order'), value: (note) => note.salesOrder?.number },
    { header: t('deliveries.list.columns.lines'), value: (note) => note.lineCount },
    { header: t('deliveries.list.columns.status'), value: (note) => csv.status(DELIVERY_BADGE[note.status]) },
  ];

  const invoices = (showSalesRep: boolean): CsvColumn<InvoiceListItem>[] => [
    {
      header: t('invoices.list.columns.number'),
      value: (invoice) => invoice.number ?? t('invoices.list.draft'),
    },
    { header: t('export.date'), value: (invoice) => csv.date(invoice.issueDate) },
    { header: t('invoices.list.columns.customer'), value: (invoice) => invoice.customer.name },
    ...(showSalesRep
      ? [
          {
            header: t('invoices.list.columns.salesRep'),
            value: (invoice: InvoiceListItem) => invoice.salesRep?.fullName,
          },
        ]
      : []),
    { header: t('invoices.list.columns.dueDate'), value: (invoice) => csv.date(invoice.dueDate) },
    {
      header: t('export.daysOverdue'),
      value: (invoice) => (invoice.isOverdue && invoice.status !== 'DRAFT' ? invoice.daysOverdue : null),
    },
    {
      header: csv.amountHeader(t('invoices.list.columns.total')),
      value: (invoice) => csv.amount(invoice.total),
    },
    {
      header: csv.amountHeader(t('invoices.list.columns.balance')),
      value: (invoice) =>
        invoice.status === 'DRAFT' || invoice.status === 'CANCELLED' ? null : csv.amount(invoice.balanceDue),
    },
    { header: t('invoices.list.columns.status'), value: (invoice) => csv.status(invoiceBadge(invoice)) },
  ];

  const payments: CsvColumn<PaymentListItem>[] = [
    { header: t('payments.list.columns.date'), value: (payment) => csv.date(payment.paymentDate) },
    { header: t('payments.list.columns.invoice'), value: (payment) => payment.invoice.number },
    { header: t('payments.list.columns.customer'), value: (payment) => payment.customer.name },
    {
      header: t('payments.list.columns.method'),
      value: (payment) => tc(`paymentMethods.${payment.method}`),
    },
    { header: t('export.reference'), value: (payment) => payment.reference },
    {
      header: csv.amountHeader(t('payments.list.columns.amount')),
      value: (payment) => csv.amount(payment.amount),
    },
    {
      header: t('payments.list.columns.status'),
      value: (payment) => csv.status(payment.cancelledAt ? 'paymentCancelled' : 'paymentRecorded'),
    },
  ];

  return { quotes, orders, deliveryNotes, invoices, payments };
}
