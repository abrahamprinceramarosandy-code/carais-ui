import { useTranslation } from 'react-i18next';
import { useCsvFormat } from '@/shared/hooks/useCsvFormat';
import type { CsvColumn } from '@/shared/lib/csv';
import type { StatusKey } from '@/shared/ui/status/status-map';
import type { CustomerListItem } from '../api/types';

const CREDIT_BADGE: Record<CustomerListItem['creditStatus'], StatusKey | null> = {
  NONE: null,
  OK: 'creditOk',
  NEAR: 'creditNear',
  OVER: 'creditOver',
};

/** Colonnes de l'export CSV des clients : celles du tableau, avec le retard et le plafond. */
export function useCustomerCsv(): CsvColumn<CustomerListItem>[] {
  const { t } = useTranslation('customers');
  const csv = useCsvFormat();
  return [
    { header: t('list.columns.name'), value: (customer) => customer.name },
    { header: t('export.type'), value: (customer) => t(`type.${customer.type}`) },
    { header: t('list.columns.phone'), value: (customer) => csv.phone(customer.phone) },
    { header: t('list.columns.city'), value: (customer) => customer.city },
    { header: t('list.columns.salesRep'), value: (customer) => customer.salesRep?.fullName },
    {
      header: csv.amountHeader(t('list.columns.balance')),
      value: (customer) => csv.amount(customer.balance),
    },
    {
      header: csv.amountHeader(t('export.overdue')),
      value: (customer) => csv.amount(customer.overdueAmount),
    },
    {
      header: t('export.credit'),
      value: (customer) => {
        const badge = CREDIT_BADGE[customer.creditStatus];
        return badge ? csv.status(badge) : null;
      },
    },
    {
      header: t('list.columns.status'),
      value: (customer) => csv.status(customer.isActive ? 'customerActive' : 'customerInactive'),
    },
  ];
}
