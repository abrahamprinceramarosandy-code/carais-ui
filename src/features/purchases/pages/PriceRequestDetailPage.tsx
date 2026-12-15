import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { ActivityTimeline } from '@/shared/ui/ActivityTimeline';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRICE_REQUEST_BADGE, PURCHASE_ORDER_BADGE } from '@/shared/ui/status/purchase-status';
import { notify } from '@/shared/ui/toast';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { useDeclineOffer } from '../api/mutations';
import { usePriceRequest } from '../api/queries';
import type { PriceRequestDetail, PriceRequestSupplier } from '../api/types';
import { OfferDialog } from '../components/OfferDialog';
import { PriceRequestActions } from '../components/PriceRequestActions';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { RequestSupplierRow } from '../components/RequestSupplierRow';
import { usePurchaseActivity } from '../hooks/usePurchaseActivity';
import { isPriceRequestStatus, priceRequestActions } from '../lib/purchase-status';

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

function RequestDetail({ request }: { request: PriceRequestDetail }) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const decline = useDeclineOffer(request.id);
  const describe = usePurchaseActivity((status) =>
    isPriceRequestStatus(status) ? t(`priceRequests.list.statuses.${status}`) : status,
  );
  const [offer, setOffer] = useState<PriceRequestSupplier | null>(null);
  const [declining, setDeclining] = useState<PriceRequestSupplier | null>(null);
  const { role } = useCurrentUser();
  const canEdit = can(role, 'purchases.edit');
  const allowed = priceRequestActions(request, canEdit);
  const canSend = canEdit && (request.status === 'DRAFT' || request.status === 'SENT');

  const meta = [
    request.createdBy
      ? t('priceRequests.detail.createdBy', { date: formatDate(request.createdAt), user: request.createdBy })
      : t('priceRequests.detail.createdOn', { date: formatDate(request.createdAt) }),
    request.responseDeadline
      ? t('priceRequests.detail.deadline', { date: formatDate(request.responseDeadline) })
      : null,
    t('priceRequests.detail.answers', { count: request.answeredCount, total: request.supplierCount }),
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-4 md:p-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              <NoBreakNumbers text={t('priceRequests.detail.title', { number: request.number })} />
            </h1>
            <StatusBadge status={PRICE_REQUEST_BADGE[request.status]} />
          </div>
          <p className="text-sm text-text-secondary tabular-nums">{meta.join(' · ')}</p>
        </div>
        <PriceRequestActions request={request} />
      </Card>

      {request.status === 'DRAFT' && <Alert tone="info">{t('priceRequests.actions.sendHint')}</Alert>}
      {request.cancelReason && (
        <Alert tone="danger">
          {t('priceRequests.detail.cancelReason', { reason: request.cancelReason })}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="flex flex-col gap-4 xl:col-span-3">
          <Section title={t('priceRequests.detail.suppliers')}>
            <ul className="divide-y divide-border-subtle">
              {request.suppliers.map((entry) => (
                <RequestSupplierRow
                  key={entry.supplier.id}
                  request={request}
                  entry={entry}
                  canSend={canSend}
                  canRecord={allowed.recordOffers}
                  onRecord={() => {
                    setOffer(entry);
                  }}
                  onDecline={() => {
                    decline.reset();
                    setDeclining(entry);
                  }}
                />
              ))}
            </ul>
          </Section>
          {request.purchaseOrders.length > 0 && (
            <Section title={t('priceRequests.detail.orders')}>
              <ul className="divide-y divide-border-subtle">
                {request.purchaseOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      to={`/achats/bons-de-commande/${order.id}`}
                      className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 transition-colors hover:bg-surface-alt md:px-6"
                    >
                      <span className="flex flex-col">
                        <span className="font-semibold text-text tabular-nums">{order.number}</span>
                        <span className="text-sm text-text-secondary">{order.supplier.name}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {money.format(order.total)}
                        </span>
                        <StatusBadge status={PURCHASE_ORDER_BADGE[order.status]} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Section title={t('priceRequests.detail.products')}>
            <ul className="divide-y divide-border-subtle">
              {request.lines.map((line) => (
                <li key={line.id} className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold text-text">{line.product.name}</span>
                    <span className="text-xs text-text-secondary tabular-nums">{line.product.reference}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatQuantityWithUnit(line.quantity, line.product.unit)}
                  </span>
                </li>
              ))}
            </ul>
            {request.notes && (
              <div className="flex flex-col gap-1 border-t border-border-subtle px-4 py-3 text-sm md:px-6">
                <span className="font-semibold text-text">{t('priceRequests.detail.notes')}</span>
                <p className="whitespace-pre-line text-text-secondary">{request.notes}</p>
              </div>
            )}
          </Section>
          <Section title={t('priceRequests.detail.activity')}>
            <div className="p-4 md:p-6">
              <ActivityTimeline activity={request.activity} describe={describe} />
            </div>
          </Section>
        </div>
      </div>

      <OfferDialog
        requestId={request.id}
        lines={request.lines}
        offer={offer}
        onClose={() => {
          setOffer(null);
        }}
      />
      <ConfirmDialog
        open={declining !== null}
        onOpenChange={(open) => {
          if (!open) setDeclining(null);
        }}
        title={t('priceRequests.supplier.declineTitle', { name: declining?.supplier.name ?? '' })}
        message={t('priceRequests.supplier.declineMessage')}
        confirmLabel={t('priceRequests.supplier.declineConfirm')}
        optionalReason
        pending={decline.isPending}
        error={decline.error ? getErrorMessage(decline.error) : null}
        onConfirm={(reason) => {
          if (!declining) return;
          const name = declining.supplier.name;
          decline.mutate(
            { supplierId: declining.supplier.id, reason: reason.trim() === '' ? null : reason.trim() },
            {
              onSuccess: () => {
                notify.success(t('priceRequests.supplier.declined', { name }));
                setDeclining(null);
              },
            },
          );
        }}
      />
    </div>
  );
}

export default function PriceRequestDetailPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const request = usePriceRequest(id);

  if (request.error instanceof ApiError && request.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('priceRequests.detail.notFound')}
        backTo="/achats/demandes-de-prix"
        backLabel={t('priceRequests.detail.back')}
      />
    );
  }

  return (
    <>
      <PageTitle
        title={
          request.data
            ? t('priceRequests.detail.title', { number: request.data.number })
            : t('priceRequests.list.title')
        }
      />
      <BackLink to="/achats/demandes-de-prix" label={t('priceRequests.detail.back')} />
      {request.isPending ? (
        <div aria-busy className="flex flex-col gap-4">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-72 w-full rounded-card" />
        </div>
      ) : request.isError ? (
        <ErrorState
          title={t('priceRequests.detail.error')}
          message={getErrorMessage(request.error)}
          onRetry={() => void request.refetch()}
          retrying={request.isRefetching}
        />
      ) : (
        <RequestDetail request={request.data} />
      )}
    </>
  );
}
