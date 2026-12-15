import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { formatPercent } from '@/shared/lib/format/percent';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { ActivityTimeline } from '@/shared/ui/ActivityTimeline';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { DataTable } from '@/shared/ui/DataTable';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PURCHASE_ORDER_BADGE, RECEIPT_BADGE } from '@/shared/ui/status/purchase-status';
import { TextLink } from '@/shared/ui/TextLink';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { usePurchaseOrder } from '../api/queries';
import type { PurchaseOrderDetail, PurchaseOrderLine } from '../api/types';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { PurchaseOrderActions } from '../components/PurchaseOrderActions';
import { usePurchaseActivity } from '../hooks/usePurchaseActivity';
import { isPurchaseOrderStatus } from '../lib/purchase-status';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b border-border-subtle px-4 py-3 text-md font-semibold text-text md:px-6">
        {title}
      </h2>
      {children}
    </Card>
  );
}

function OrderLines({ order }: { order: PurchaseOrderDetail }) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const { company } = useCurrentUser();
  // Sans TVA : « Prix unitaire », « Sous-total », « Total », sans HT ni TTC (comme les PDF de l'API)
  const context = vatContext(company.vatSubject || order.vatAmount > 0);
  const qty = (line: PurchaseOrderLine, value: number) => {
    const unit = line.product?.unit ?? line.unitLabel;
    return unit ? formatQuantityWithUnit(value, unit) : formatQuantity(value);
  };
  // Une ligne libre (transport, frais) n'est jamais reçue en stock : ni reçu ni reste
  const stockQty = (line: PurchaseOrderLine, value: number) => (line.product ? qty(line, value) : '—');
  const hasVat = order.lines.some((line) => line.vatRate !== 0);
  const discountLabel = (line: PurchaseOrderLine) => {
    if (!line.discountType || !line.discountValue) return null;
    const value =
      line.discountType === 'PERCENT' ? formatPercent(line.discountValue) : money.format(line.discountValue);
    return t('orders.detail.discountValue', { value });
  };
  return (
    <>
      <DataTable
        caption={t('orders.detail.linesCaption', { number: order.number })}
        rows={order.lines}
        getRowId={(line) => line.id}
        columns={[
          {
            id: 'product',
            header: t('orders.detail.columns.product'),
            cell: (line) => (
              <span className="flex flex-col">
                <span className="font-semibold text-text">{line.description}</span>
                <span className="text-xs text-text-secondary tabular-nums">
                  {line.product ? line.product.reference : t('orders.detail.freeLine')}
                </span>
              </span>
            ),
          },
          {
            id: 'quantity',
            header: t('orders.detail.columns.quantity'),
            align: 'right',
            className: 'whitespace-nowrap',
            cell: (line) => <span className="tabular-nums">{qty(line, line.quantity)}</span>,
          },
          {
            id: 'received',
            header: t('orders.detail.columns.received'),
            align: 'right',
            className: 'whitespace-nowrap',
            cell: (line) => <span className="tabular-nums">{stockQty(line, line.receivedQuantity)}</span>,
          },
          {
            id: 'remaining',
            header: t('orders.detail.columns.remaining'),
            align: 'right',
            className: 'whitespace-nowrap',
            cell: (line) => <span className="tabular-nums">{stockQty(line, line.remainingQuantity)}</span>,
          },
          {
            id: 'unitPrice',
            header: t('orders.detail.columns.unitPrice', { context }),
            align: 'right',
            // Remise et TVA sous le prix (une colonne de plus faisait déborder le tableau)
            cell: (line) => (
              <span className="flex flex-col tabular-nums">
                <span>{money.format(line.unitPrice)}</span>
                {discountLabel(line) && (
                  <span className="text-xs text-text-secondary">{discountLabel(line)}</span>
                )}
                {hasVat && (
                  <span className="text-xs text-text-secondary">
                    {t('orders.detail.vatRate', { rate: formatPercent(line.vatRate) })}
                  </span>
                )}
              </span>
            ),
            visibleFrom: 'xl',
          },
          {
            id: 'total',
            header: t('orders.detail.columns.total', { context }),
            align: 'right',
            cell: (line) => (
              <span className="font-semibold tabular-nums">{money.format(line.lineSubtotal)}</span>
            ),
          },
        ]}
        renderCard={(line) => (
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold text-text">{line.description}</span>
              <span className="text-xs text-text-secondary tabular-nums">
                {[`${qty(line, line.quantity)} × ${money.format(line.unitPrice)}`, discountLabel(line)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <span className="text-xs text-text-secondary tabular-nums">
                {line.product
                  ? `${t('orders.detail.columns.received')} ${qty(line, line.receivedQuantity)} · ${t('orders.detail.columns.remaining')} ${qty(line, line.remainingQuantity)}`
                  : t('orders.detail.freeLine')}
              </span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">{money.format(line.lineSubtotal)}</span>
          </div>
        )}
      />
      <dl className="flex flex-col gap-1.5 border-t border-border-subtle px-4 py-4 text-sm md:ml-auto md:max-w-sm md:px-6">
        <div className="flex justify-between gap-6">
          <dt className="text-text-secondary">
            {order.discountAmount > 0
              ? t('orders.detail.linesSubtotal', { context })
              : t('orders.detail.subtotal', { context })}
          </dt>
          <dd className="tabular-nums">{money.format(order.subtotal)}</dd>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between gap-6">
            <dt className="text-text-secondary">
              {order.discountType === 'PERCENT' && order.discountValue != null
                ? t('orders.detail.discountPercent', { value: formatPercent(order.discountValue) })
                : t('orders.detail.discount')}
            </dt>
            <dd className="tabular-nums">
              {t('orders.detail.discountAmount', { amount: money.format(order.discountAmount) })}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-6">
          <dt className="text-text-secondary">{t('orders.detail.vat')}</dt>
          <dd className="tabular-nums">{money.format(order.vatAmount)}</dd>
        </div>
        <div className="flex justify-between gap-6 text-md font-bold">
          <dt>{t('orders.detail.total', { context })}</dt>
          <dd className="tabular-nums">{money.format(order.total)}</dd>
        </div>
      </dl>
    </>
  );
}

function OrderDetail({ order }: { order: PurchaseOrderDetail }) {
  const { t } = useTranslation('purchases');
  const describe = usePurchaseActivity((status) =>
    isPurchaseOrderStatus(status) ? t(`orders.list.statuses.${status}`) : status,
  );
  const meta = [
    t('orders.detail.orderedOn', { date: formatDate(order.orderDate) }),
    order.expectedDate ? t('orders.detail.expected', { date: formatDate(order.expectedDate) }) : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-4 md:p-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              <NoBreakNumbers text={t('orders.detail.title', { number: order.number })} />
            </h1>
            <StatusBadge status={PURCHASE_ORDER_BADGE[order.status]} />
          </div>
          <p className="text-md font-semibold text-text">
            <TextLink to={`/achats/fournisseurs/${order.supplier.id}`}>{order.supplier.name}</TextLink>
          </p>
          <p className="text-sm text-text-secondary tabular-nums">{meta.join(' · ')}</p>
          {order.priceRequest && (
            <p className="text-sm text-text-secondary">
              <Link to={`/achats/demandes-de-prix/${order.priceRequest.id}`} className="hover:underline">
                {t('orders.detail.fromRequest', { number: order.priceRequest.number })}
              </Link>
            </p>
          )}
        </div>
        <PurchaseOrderActions order={order} />
      </Card>

      {order.status === 'DRAFT' && <Alert tone="info">{t('orders.actions.sendHint')}</Alert>}
      {order.cancelReason && (
        <Alert tone="danger">{t('orders.detail.cancelReason', { reason: order.cancelReason })}</Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="flex flex-col gap-4 xl:col-span-3">
          <Section title={t('orders.detail.lines')}>
            <OrderLines order={order} />
          </Section>
          {order.notes && (
            <Section title={t('orders.detail.notes')}>
              <p className="px-4 py-3 text-sm whitespace-pre-line text-text md:px-6">{order.notes}</p>
            </Section>
          )}
        </div>
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Section title={t('orders.detail.receipts')}>
            {order.goodsReceipts.length === 0 ? (
              <p className="px-4 py-3 text-sm text-text-secondary md:px-6">{t('orders.detail.noReceipts')}</p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {order.goodsReceipts.map((receipt) => (
                  <li key={receipt.id}>
                    <Link
                      to={`/achats/receptions/${receipt.id}`}
                      className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 transition-colors hover:bg-surface-alt md:px-6"
                    >
                      <span className="flex flex-col">
                        <span className="font-semibold text-text tabular-nums">{receipt.number}</span>
                        <span className="text-xs text-text-secondary tabular-nums">
                          {t('orders.detail.receiptOn', { date: formatDate(receipt.receivedDate) })}
                        </span>
                      </span>
                      <StatusBadge status={RECEIPT_BADGE[receipt.status]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={t('orders.detail.activity')}>
            <div className="p-4 md:p-6">
              <ActivityTimeline activity={order.activity} describe={describe} />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

export default function PurchaseOrderDetailPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const order = usePurchaseOrder(id);

  if (order.error instanceof ApiError && order.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('orders.detail.notFound')}
        backTo="/achats/bons-de-commande"
        backLabel={t('orders.detail.back')}
      />
    );
  }

  return (
    <>
      <PageTitle
        title={order.data ? t('orders.detail.title', { number: order.data.number }) : t('orders.list.title')}
      />
      <BackLink to="/achats/bons-de-commande" label={t('orders.detail.back')} />
      {order.isPending ? (
        <div aria-busy className="flex flex-col gap-4">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-72 w-full rounded-card" />
        </div>
      ) : order.isError ? (
        <ErrorState
          title={t('orders.detail.error')}
          message={getErrorMessage(order.error)}
          onRetry={() => void order.refetch()}
          retrying={order.isRefetching}
        />
      ) : (
        <OrderDetail order={order.data} />
      )}
    </>
  );
}
