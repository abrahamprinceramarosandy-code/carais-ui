import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { formatDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { useSalesOrder } from '../api/queries';
import type { SalesOrder } from '../api/types';
import { DocumentChain } from '../components/DocumentChain';
import {
  ActivityCard,
  CustomerLink,
  DetailSkeleton,
  InfoItem,
  LinkedDocuments,
} from '../components/DocumentDetailParts';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { DocumentTotals } from '../components/DocumentTotals';
import { OrderActions } from '../components/OrderActions';
import { OrderLinesTable } from '../components/OrderLinesTable';
import { useOrderActivityLabel } from '../hooks/useActivityLabels';
import { isDocumentNotFound } from '../lib/document-errors';
import { INVOICE_BADGE } from '@/shared/ui/status/sales-status';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { DELIVERY_BADGE, ORDER_BADGE, orderInvoiceState } from '../lib/document-status';

function OrderBody({ order }: { order: SalesOrder }) {
  const { t } = useTranslation('sales');
  const user = useCurrentUser();
  const describe = useOrderActivityLabel();
  // Facture de la commande, factures annulées exclues (le magasinier ne voit pas les factures)
  const invoice = can(user.role, 'sales.view') ? order.invoice : null;
  const showVat = user.company.vatSubject || (order.vatAmount ?? 0) > 0;
  const steps = [
    ...(order.quote
      ? [
          {
            label: t('detail.chain.quote', { number: order.quote.number }),
            to: `/ventes/devis/${order.quote.id}`,
          },
        ]
      : []),
    { label: t('detail.chain.order', { number: order.number }), current: true },
    ...(invoice
      ? [
          {
            label: invoice.number
              ? t('invoices.detail.title', { number: invoice.number })
              : t('orders.detail.invoiceDraft'),
            to: `/ventes/factures/${invoice.id}`,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
              <NoBreakNumbers text={t('order.title', { number: order.number })} />
            </h1>
            <StatusBadge status={ORDER_BADGE[order.status]} />
          </div>
          {steps.length > 1 && <DocumentChain label={t('detail.chain.label')} steps={steps} />}
        </div>
        <OrderActions order={order} invoice={orderInvoiceState(order)} />
      </header>

      {order.status === 'CANCELLED' && order.cancelReason && (
        <Alert tone="info">{t('order.cancelledReason', { reason: order.cancelReason })}</Alert>
      )}
      {order.total == null && <Alert tone="info">{t('orders.detail.warehouseHint')}</Alert>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start">
        <div className="flex flex-col gap-5 xl:col-span-2">
          <Card className="p-4 md:p-6">
            <dl className="grid grid-cols-2 gap-5 md:grid-cols-3">
              <InfoItem label={t('detail.customer')}>
                <CustomerLink customer={order.customer} />
              </InfoItem>
              <InfoItem label={t('order.orderDate')}>
                <span className="tabular-nums">{formatDate(order.orderDate)}</span>
              </InfoItem>
              <InfoItem label={t('detail.salesRep')}>
                {order.salesRep?.fullName ?? t('detail.noSalesRep')}
              </InfoItem>
              {order.customerReference && (
                <InfoItem label={t('detail.customerReference')}>{order.customerReference}</InfoItem>
              )}
            </dl>
          </Card>
          <Card className="overflow-hidden">
            <h2 className="px-4 pt-4 pb-2 text-base font-semibold text-text md:px-5 md:pt-5">
              {t('detail.lines.title')}
            </h2>
            <OrderLinesTable lines={order.lines} showVat={showVat} />
          </Card>
          {order.notes && (
            <Card className="flex flex-col gap-1 p-4 md:p-6">
              <h2 className="text-sm font-semibold text-text">{t('detail.notes')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">{order.notes}</p>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-5 xl:sticky xl:top-6">
          {/* Montants absents pour le magasinier (null) : pas de récapitulatif */}
          {order.subtotal != null && (
            <DocumentTotals
              subtotal={order.subtotal}
              discountAmount={order.discountAmount ?? 0}
              discountType={order.discountType}
              discountValue={order.discountValue}
              vatAmount={order.vatAmount ?? null}
              total={order.total ?? null}
              vatApplicable={showVat}
            />
          )}
          <LinkedDocuments
            title={t('orders.detail.deliveries')}
            empty={t('orders.detail.noDeliveries')}
            documents={order.deliveryNotes.map((note) => ({
              id: note.id,
              label: note.number,
              to: `/ventes/livraisons/${note.id}`,
              date: note.deliveryDate,
              badge: DELIVERY_BADGE[note.status],
            }))}
          />
          {can(user.role, 'sales.view') && (
            <LinkedDocuments
              title={t('orders.detail.invoice')}
              empty={t('orders.detail.noInvoice')}
              documents={
                invoice
                  ? [
                      {
                        id: invoice.id,
                        label: invoice.number ?? t('orders.detail.invoiceDraft'),
                        to: `/ventes/factures/${invoice.id}`,
                        badge: INVOICE_BADGE[invoice.status],
                      },
                    ]
                  : []
              }
            />
          )}
          <ActivityCard activity={order.activity} describe={describe} />
        </div>
      </div>
    </div>
  );
}

export default function SalesOrderDetailPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const order = useSalesOrder(id);

  return (
    <>
      <PageTitle
        title={order.data ? t('order.title', { number: order.data.number }) : t('orders.list.title')}
      />
      <BackLink to="/ventes/commandes" label={t('orders.list.title')} />
      {order.isPending ? (
        <DetailSkeleton />
      ) : isDocumentNotFound(order.error) ? (
        <DocumentNotFound
          title={t('order.notFound.title')}
          description={t('order.notFound.description')}
          backLabel={t('order.notFound.back')}
          backTo="/ventes/commandes"
        />
      ) : order.isError ? (
        <ErrorState
          title={t('order.error')}
          message={getErrorMessage(order.error)}
          onRetry={() => void order.refetch()}
          retrying={order.isRefetching}
        />
      ) : (
        <OrderBody order={order.data} />
      )}
    </>
  );
}
