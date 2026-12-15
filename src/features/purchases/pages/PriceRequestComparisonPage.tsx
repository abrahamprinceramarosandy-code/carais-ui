import { Scale } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { BackLink } from '@/shared/ui/BackLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { OFFER_BADGE } from '@/shared/ui/status/purchase-status';
import { notify } from '@/shared/ui/toast';
import { useOrderFromPriceRequest } from '../api/mutations';
import { usePriceRequest, usePriceRequestComparison } from '../api/queries';
import type { PriceRequestComparison, PriceRequestDetail } from '../api/types';
import { ComparisonByProduct } from '../components/ComparisonByProduct';
import { OfferCard } from '../components/OfferCard';
import { LastPaidPrice, PriceHistoryCard } from '../components/ProductPriceHistory';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { rankOffers } from '../lib/comparison';

type Order = { mode: 'supplier'; supplierId: string; name: string } | { mode: 'best_per_line' };

function Comparison({
  request,
  comparison,
}: {
  request: PriceRequestDetail;
  comparison: PriceRequestComparison;
}) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const order = useOrderFromPriceRequest(request.id);
  const [pending, setPending] = useState<Order | null>(null);
  const { role } = useCurrentUser();
  const canOrder = can(role, 'purchases.edit') && (request.status === 'SENT' || request.status === 'CLOSED');
  const single = comparison.lines.length === 1 ? comparison.lines[0] : undefined;
  const { answered, ranked, others, bestId } = rankOffers(comparison);
  const splitsOrder = comparison.bestPerLine.allocations.length > 1;

  const run = (choice: Order) => {
    order.mutate(
      choice.mode === 'supplier'
        ? { mode: 'supplier', supplierId: choice.supplierId }
        : { mode: 'best_per_line' },
      {
        onSuccess: (result) => {
          const numbers = result.purchaseOrders.map((created) => created.number).join(', ');
          notify.success(t('comparison.ordered', { count: result.purchaseOrders.length, numbers }));
          if (result.skippedLineIds.length > 0) {
            notify.error(t('comparison.skipped', { count: result.skippedLineIds.length }));
          }
          setPending(null);
          const [first] = result.purchaseOrders;
          if (result.purchaseOrders.length === 1 && first)
            void navigate(`/achats/bons-de-commande/${first.id}`);
          else void navigate(`/achats/demandes-de-prix/${request.id}`);
        },
      },
    );
  };

  const title = single
    ? `${single.product.name} · ${formatQuantityWithUnit(single.quantity, single.product.unit)}`
    : t('comparison.title');

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">{title}</h1>
          <span className="rounded-pill bg-success-bg px-2 py-0.5 text-xs font-semibold text-success-fg">
            {t('comparison.subtitle', { count: request.answeredCount, total: request.supplierCount })}
          </span>
        </div>
        <p className="text-md text-text-secondary">
          {t('priceRequests.detail.title', { number: request.number })}
          {single && <LastPaidPrice productId={single.product.id} />}
        </p>
      </header>

      {answered.length === 0 ? (
        <EmptyState icon={Scale} title={t('comparison.empty')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ranked.map((supplier) => {
            const offer = single?.offers.find((item) => item.supplierId === supplier.supplierId);
            return (
              <OfferCard
                key={supplier.supplierId}
                supplier={supplier}
                unit={single && offer ? { price: offer.unitPrice, unit: single.product.unit } : null}
                productCount={comparison.lines.length}
                best={supplier.supplierId === bestId}
                fastest={supplier.supplierId === comparison.fastest?.supplierId}
                primary={supplier.supplierId === bestId && !splitsOrder}
                canOrder={canOrder}
                disabled={!online || order.isPending}
                onOrder={() => {
                  order.reset();
                  setPending({ mode: 'supplier', supplierId: supplier.supplierId, name: supplier.name });
                }}
              />
            );
          })}
        </div>
      )}

      {others.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {others.map((supplier) => (
            <li
              key={supplier.supplierId}
              className="flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-2 text-sm"
            >
              <span className="font-semibold text-text">{supplier.name}</span>
              <StatusBadge status={OFFER_BADGE[supplier.status]} />
            </li>
          ))}
        </ul>
      )}

      {!single && answered.length > 0 && (
        <ComparisonByProduct
          comparison={comparison}
          suppliers={answered}
          canOrder={canOrder}
          disabled={!online || order.isPending}
          onOrderBestPerLine={() => {
            order.reset();
            setPending({ mode: 'best_per_line' });
          }}
        />
      )}

      {single && (
        <PriceHistoryCard
          productId={single.product.id}
          product={single.product.name}
          offer={single.offers.find((item) => item.supplierId === bestId)?.unitPrice ?? null}
        />
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={
          pending?.mode === 'supplier'
            ? t('comparison.confirmSupplier.title', { name: pending.name })
            : t('comparison.confirmBest.title')
        }
        message={
          pending?.mode === 'supplier'
            ? t('comparison.confirmSupplier.message')
            : t('comparison.confirmBest.message')
        }
        confirmLabel={
          pending?.mode === 'supplier'
            ? t('comparison.confirmSupplier.confirm')
            : t('comparison.confirmBest.confirm')
        }
        pending={order.isPending}
        error={order.error ? getErrorMessage(order.error) : null}
        onConfirm={() => {
          if (pending) run(pending);
        }}
      />
    </div>
  );
}

/** Comparatif des réponses. */
export default function PriceRequestComparisonPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const request = usePriceRequest(id);
  const comparison = usePriceRequestComparison(id, request.isSuccess);
  const detailHref = `/achats/demandes-de-prix/${id}`;

  if (request.error instanceof ApiError && request.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('priceRequests.detail.notFound')}
        backTo="/achats/demandes-de-prix"
        backLabel={t('priceRequests.detail.back')}
      />
    );
  }
  const failed = request.isError ? request : comparison.isError ? comparison : null;

  return (
    <>
      <PageTitle title={t('comparison.title')} />
      <BackLink to={detailHref} label={request.data?.number ?? t('priceRequests.detail.back')} />
      {failed ? (
        <ErrorState
          title={t('comparison.error')}
          message={getErrorMessage(failed.error)}
          onRetry={() => void failed.refetch()}
          retrying={failed.isRefetching}
        />
      ) : request.data && comparison.data ? (
        <Comparison request={request.data} comparison={comparison.data} />
      ) : (
        <div aria-busy className="flex flex-col gap-4">
          <Skeleton className="h-12 w-2/3" />
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-64 rounded-card" />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
