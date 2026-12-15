import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhone } from '@/shared/lib/format/phone';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRICE_REQUEST_BADGE, PURCHASE_ORDER_BADGE, RECEIPT_BADGE } from '@/shared/ui/status/purchase-status';
import type {
  GoodsReceiptListItem,
  PriceRequestListItem,
  PurchaseOrderListItem,
  SupplierListItem,
} from '../api/types';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

function NumberCell({ number, sub }: { number: string; sub: string }) {
  return (
    <span className="flex flex-col">
      <span className="font-semibold text-text tabular-nums">{number}</span>
      <span className="text-xs font-normal text-text-secondary tabular-nums">{sub}</span>
    </span>
  );
}

/** Carte mobile : titre, précisions dessous, badge, montant à droite. */
function DocumentCard({
  title,
  sub,
  badge,
  amount,
}: {
  title: string;
  sub: string;
  badge?: ReactNode;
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
}

export function PriceRequestTable({ rows, isLoading }: TableProps<PriceRequestListItem>) {
  const { t } = useTranslation('purchases');
  const deadline = (request: PriceRequestListItem) =>
    request.responseDeadline
      ? t('priceRequests.list.deadline', { date: formatDate(request.responseDeadline) })
      : t('priceRequests.list.noDeadline');
  const answers = (request: PriceRequestListItem) =>
    t('priceRequests.list.answers', { answered: request.answeredCount, total: request.supplierCount });
  const columns: DataTableColumn<PriceRequestListItem>[] = [
    {
      id: 'number',
      header: t('priceRequests.list.columns.number'),
      cell: (request) => (
        <NumberCell
          number={request.number}
          sub={t('priceRequests.list.createdOn', { date: formatDate(request.createdAt) })}
        />
      ),
    },
    {
      id: 'products',
      header: t('priceRequests.list.columns.products'),
      cell: (request) => t('priceRequests.list.lineCount', { count: request.lineCount }),
    },
    {
      id: 'answers',
      header: t('priceRequests.list.columns.answers'),
      cell: (request) => <span className="tabular-nums">{answers(request)}</span>,
    },
    {
      id: 'deadline',
      header: t('priceRequests.list.columns.deadline'),
      cell: (request) => <span className="text-text-secondary tabular-nums">{deadline(request)}</span>,
      visibleFrom: 'xl',
    },
    {
      id: 'status',
      header: t('priceRequests.list.columns.status'),
      cell: (request) => <StatusBadge status={PRICE_REQUEST_BADGE[request.status]} />,
    },
  ];
  return (
    <DataTable
      caption={t('priceRequests.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(request) => request.id}
      getRowHref={(request) => `/achats/demandes-de-prix/${request.id}`}
      getRowLabel={(request) => t('priceRequests.list.rowLabel', { number: request.number })}
      isLoading={isLoading}
      renderCard={(request) => (
        <DocumentCard
          title={request.number}
          sub={`${t('priceRequests.list.lineCount', { count: request.lineCount })} · ${t('priceRequests.list.answersShort', { answers: answers(request) })}`}
          badge={<StatusBadge status={PRICE_REQUEST_BADGE[request.status]} />}
        />
      )}
    />
  );
}

export function PurchaseOrderTable({ rows, isLoading }: TableProps<PurchaseOrderListItem>) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const { company } = useCurrentUser();
  const columns: DataTableColumn<PurchaseOrderListItem>[] = [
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
      id: 'supplier',
      header: t('orders.list.columns.supplier'),
      cell: (order) => (
        <span className="flex flex-col">
          <span>{order.supplier.name}</span>
          {order.priceRequest && (
            <span className="text-xs text-text-secondary">
              {t('orders.list.fromRequest', { number: order.priceRequest.number })}
            </span>
          )}
        </span>
      ),
    },
    {
      id: 'expected',
      header: t('orders.list.columns.expected'),
      cell: (order) => (
        <span className="text-text-secondary tabular-nums">
          {order.expectedDate ? formatDate(order.expectedDate) : t('orders.list.noDate')}
        </span>
      ),
      visibleFrom: 'xl',
    },
    {
      id: 'total',
      header: t('orders.list.columns.total', { context: vatContext(company.vatSubject) }),
      cell: (order) => <span className="font-semibold">{money.format(order.total)}</span>,
      align: 'right',
    },
    {
      id: 'status',
      header: t('orders.list.columns.status'),
      cell: (order) => <StatusBadge status={PURCHASE_ORDER_BADGE[order.status]} />,
    },
  ];
  return (
    <DataTable
      caption={t('orders.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(order) => order.id}
      getRowHref={(order) => `/achats/bons-de-commande/${order.id}`}
      getRowLabel={(order) =>
        t('orders.list.rowLabel', { number: order.number, supplier: order.supplier.name })
      }
      isLoading={isLoading}
      renderCard={(order) => (
        <DocumentCard
          title={order.supplier.name}
          sub={`${order.number} · ${formatDate(order.orderDate)}`}
          badge={<StatusBadge status={PURCHASE_ORDER_BADGE[order.status]} />}
          amount={money.format(order.total)}
        />
      )}
    />
  );
}

export function ReceiptTable({ rows, isLoading }: TableProps<GoodsReceiptListItem>) {
  const { t } = useTranslation('purchases');
  const columns: DataTableColumn<GoodsReceiptListItem>[] = [
    {
      id: 'number',
      header: t('receipts.list.columns.number'),
      cell: (receipt) => (
        <NumberCell
          number={receipt.number}
          sub={t('receipts.list.receivedOn', { date: formatDate(receipt.receivedDate) })}
        />
      ),
    },
    { id: 'supplier', header: t('receipts.list.columns.supplier'), cell: (receipt) => receipt.supplier.name },
    {
      id: 'order',
      header: t('receipts.list.columns.order'),
      cell: (receipt) => (
        <span className="text-text-secondary tabular-nums">{receipt.purchaseOrder.number}</span>
      ),
    },
    {
      id: 'products',
      header: t('receipts.list.columns.products'),
      cell: (receipt) => (
        <span className="text-text-secondary">
          {t('receipts.list.productCount', { count: receipt.receivedLineCount })}
        </span>
      ),
      visibleFrom: 'xl',
    },
    {
      id: 'status',
      header: t('receipts.list.columns.status'),
      cell: (receipt) => <StatusBadge status={RECEIPT_BADGE[receipt.status]} />,
    },
  ];
  return (
    <DataTable
      caption={t('receipts.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(receipt) => receipt.id}
      getRowHref={(receipt) => `/achats/receptions/${receipt.id}`}
      getRowLabel={(receipt) =>
        t('receipts.list.rowLabel', { number: receipt.number, supplier: receipt.supplier.name })
      }
      isLoading={isLoading}
      renderCard={(receipt) => (
        <DocumentCard
          title={receipt.supplier.name}
          sub={`${receipt.number} · ${formatDate(receipt.receivedDate)} · ${receipt.purchaseOrder.number}`}
          badge={<StatusBadge status={RECEIPT_BADGE[receipt.status]} />}
        />
      )}
    />
  );
}

export function SupplierTable({ rows, isLoading }: TableProps<SupplierListItem>) {
  const { t } = useTranslation('purchases');
  const products = (supplier: SupplierListItem) =>
    t('suppliers.list.productCount', { count: supplier.productCount });
  const columns: DataTableColumn<SupplierListItem>[] = [
    {
      id: 'name',
      header: t('suppliers.list.columns.name'),
      cell: (supplier) => (
        <span className="flex flex-col">
          <span className="font-semibold text-text">{supplier.name}</span>
          {supplier.city && <span className="text-xs text-text-secondary">{supplier.city}</span>}
        </span>
      ),
    },
    {
      id: 'phone',
      header: t('suppliers.list.columns.phone'),
      cell: (supplier) => (
        <span className="tabular-nums">{supplier.phone ? formatPhone(supplier.phone) : '—'}</span>
      ),
    },
    {
      id: 'email',
      header: t('suppliers.list.columns.email'),
      cell: (supplier) => <span className="text-text-secondary">{supplier.email ?? '—'}</span>,
      visibleFrom: 'xl',
    },
    {
      id: 'products',
      header: t('suppliers.list.columns.products'),
      cell: (supplier) => <span className="text-text-secondary">{products(supplier)}</span>,
    },
    {
      id: 'status',
      header: t('suppliers.list.columns.status'),
      cell: (supplier) => <StatusBadge status={supplier.isActive ? 'customerActive' : 'customerInactive'} />,
    },
  ];
  return (
    <DataTable
      caption={t('suppliers.list.caption')}
      rows={rows}
      columns={columns}
      getRowId={(supplier) => supplier.id}
      getRowHref={(supplier) => `/achats/fournisseurs/${supplier.id}`}
      getRowLabel={(supplier) => supplier.name}
      isLoading={isLoading}
      renderCard={(supplier) => (
        <DocumentCard
          title={supplier.name}
          sub={[supplier.city, supplier.phone ? formatPhone(supplier.phone) : null, products(supplier)]
            .filter(Boolean)
            .join(' · ')}
          badge={supplier.isActive ? undefined : <StatusBadge status="customerInactive" />}
        />
      )}
    />
  );
}
