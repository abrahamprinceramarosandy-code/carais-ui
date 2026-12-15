import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatPhone, phoneHref } from '@/shared/lib/format/phone';
import type { SortOrder } from '@/shared/lib/url-list';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { CustomerListItem, CustomerSort } from '../api/types';

function BalanceCell({ customer, align }: { customer: CustomerListItem; align: 'right' | 'left' }) {
  const { t } = useTranslation('customers');
  const money = useMoney();
  return (
    <div className={cn('flex flex-col gap-0.5', align === 'right' ? 'items-end' : 'items-start')}>
      <span className="font-semibold text-text tabular-nums">{money.format(customer.balance)}</span>
      {customer.overdueAmount > 0 ? (
        <span className="text-xs font-medium text-danger-fg tabular-nums">
          {t('list.overdueAmount', { amount: money.format(customer.overdueAmount) })}
        </span>
      ) : customer.balance === 0 ? (
        <span className="text-xs text-text-secondary">{t('list.nothingDue')}</span>
      ) : null}
      {customer.creditStatus === 'OVER' && <StatusBadge status="creditOver" />}
    </div>
  );
}

function CustomerCard({ customer }: { customer: CustomerListItem }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-text">{customer.name}</span>
          {!customer.isActive && <StatusBadge status="customerInactive" />}
        </span>
        {/* Le téléphone reste cliquable par-dessus le lien de la carte */}
        <a
          href={phoneHref(customer.phone)}
          className="pointer-events-auto -my-2 inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-text-secondary hover:text-text"
        >
          <Phone aria-hidden className="size-4" strokeWidth={1.8} />
          <span className="tabular-nums">{formatPhone(customer.phone)}</span>
        </a>
        {customer.city && <span className="text-xs text-text-secondary">{customer.city}</span>}
      </div>
      <BalanceCell customer={customer} align="right" />
    </div>
  );
}

interface CustomerTableProps {
  customers: readonly CustomerListItem[];
  isLoading: boolean;
  sort: { key: CustomerSort; order: SortOrder };
  onSortChange: (key: string) => void;
}

export function CustomerTable({ customers, isLoading, sort, onSortChange }: CustomerTableProps) {
  const { t } = useTranslation('customers');

  const columns: DataTableColumn<CustomerListItem>[] = [
    {
      id: 'name',
      header: t('list.columns.name'),
      sortKey: 'name',
      cell: (customer) => (
        <span className="flex flex-col gap-0.5">
          <span>{customer.name}</span>
          <span className="text-xs font-normal text-text-secondary">{t(`type.${customer.type}`)}</span>
        </span>
      ),
    },
    {
      id: 'phone',
      header: t('list.columns.phone'),
      sortKey: 'phone',
      cell: (customer) => (
        <span className="whitespace-nowrap tabular-nums">{formatPhone(customer.phone)}</span>
      ),
    },
    {
      id: 'city',
      header: t('list.columns.city'),
      sortKey: 'city',
      cell: (customer) => customer.city ?? <span className="text-text-secondary">—</span>,
      // Tablette : colonnes secondaires masquées, le tableau débordait
      visibleFrom: 'xl',
    },
    {
      id: 'salesRep',
      header: t('list.columns.salesRep'),
      sortKey: 'salesRep',
      cell: (customer) => customer.salesRep?.fullName ?? <span className="text-text-secondary">—</span>,
      visibleFrom: 'xl',
    },
    {
      id: 'balance',
      header: t('list.columns.balance'),
      sortKey: 'balance',
      align: 'right',
      cell: (customer) => <BalanceCell customer={customer} align="right" />,
    },
    {
      id: 'status',
      header: t('list.columns.status'),
      sortKey: 'status',
      cell: (customer) => <StatusBadge status={customer.isActive ? 'customerActive' : 'customerInactive'} />,
    },
  ];

  return (
    <DataTable
      caption={t('list.caption')}
      rows={customers}
      columns={columns}
      getRowId={(customer) => customer.id}
      getRowHref={(customer) => `/clients/${customer.id}`}
      getRowLabel={(customer) => t('list.openCustomer', { name: customer.name })}
      renderCard={(customer) => <CustomerCard customer={customer} />}
      sort={sort}
      onSortChange={onSortChange}
      isLoading={isLoading}
    />
  );
}
