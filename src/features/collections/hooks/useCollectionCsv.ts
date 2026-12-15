import { useTranslation } from 'react-i18next';
import { useCsvFormat } from '@/shared/hooks/useCsvFormat';
import type { CsvColumn } from '@/shared/lib/csv';
import type { CollectionCustomer, OpenInvoice } from '../api/types';
import { actionLabelKey } from '../lib/collection-labels';

/** Colonnes des exports CSV de « À encaisser » : factures en retard, ou clients selon la vue choisie. */
export function useCollectionCsv(showSalesRep: boolean) {
  const { t } = useTranslation('collections');
  const csv = useCsvFormat();

  const invoices: CsvColumn<OpenInvoice>[] = [
    { header: t('list.columns.customer'), value: (row) => row.customer.name },
    { header: t('export.invoice'), value: (row) => row.number },
    { header: t('export.dueDate'), value: (row) => csv.date(row.dueDate) },
    { header: t('export.daysOverdue'), value: (row) => row.daysOverdue },
    { header: csv.amountHeader(t('list.columns.balance')), value: (row) => csv.amount(row.balanceDue) },
    {
      header: t('list.columns.lastAction'),
      value: (row) => (row.collection.lastAction ? t(actionLabelKey(row.collection.lastAction)) : null),
    },
    { header: t('export.lastActionDate'), value: (row) => csv.date(row.collection.lastAction?.date) },
    { header: t('export.reminders'), value: (row) => row.collection.reminderCount },
    { header: t('export.nextAction'), value: (row) => csv.date(row.collection.nextActionDate) },
    ...(showSalesRep
      ? [{ header: t('list.columns.salesRep'), value: (row: OpenInvoice) => row.salesRep?.fullName }]
      : []),
  ];

  const customers: CsvColumn<CollectionCustomer>[] = [
    { header: t('list.columns.customer'), value: (row) => row.customer.name },
    { header: t('export.overdueInvoices'), value: (row) => row.overdueInvoiceCount },
    { header: t('export.daysOverdue'), value: (row) => row.daysOverdue },
    { header: csv.amountHeader(t('export.balance')), value: (row) => csv.amount(row.balance) },
    { header: csv.amountHeader(t('export.overdueAmount')), value: (row) => csv.amount(row.overdueAmount) },
    {
      header: t('list.columns.lastAction'),
      value: (row) => (row.lastAction ? t(actionLabelKey(row.lastAction)) : null),
    },
    { header: t('export.lastActionDate'), value: (row) => csv.date(row.lastAction?.date) },
    { header: t('export.nextAction'), value: (row) => csv.date(row.nextActionDate) },
    ...(showSalesRep
      ? [{ header: t('list.columns.salesRep'), value: (row: CollectionCustomer) => row.salesRep?.name }]
      : []),
  ];

  return { invoices, customers };
}
