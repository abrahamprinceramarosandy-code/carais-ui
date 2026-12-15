import { FileQuestion, LineChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate } from '@/shared/lib/format/date';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PriceBars } from '@/shared/ui/PriceBars';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useProductPurchasePriceHistory, useProductPurchasePrices } from '../api/queries';

/** Onglet « Prix d'achat » : prix par fournisseur, dernier et plus bas, petit graphique. */
export function ProductPurchasePricesTab({ productId }: { productId: string }) {
  const { t } = useTranslation('stock');
  const money = useMoney();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const prices = useProductPurchasePrices(productId, true);
  const history = useProductPurchasePriceHistory(productId, true);

  if (prices.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (prices.isError) {
    return (
      <ErrorState
        title={t('detail.purchasePrices.error')}
        message={getErrorMessage(prices.error)}
        onRetry={() => void prices.refetch()}
        retrying={prices.isRefetching}
      />
    );
  }

  const { suppliers } = prices.data;
  const requestLink = can(role, 'purchases.edit') ? (
    <ButtonLink
      to={`/achats/demandes-de-prix/nouvelle?produit=${productId}`}
      variant="secondary"
      disabled={!online}
    >
      <FileQuestion aria-hidden className="size-4.5" strokeWidth={1.8} />
      {t('detail.purchasePrices.priceRequest')}
    </ButtonLink>
  ) : undefined;

  if (suppliers.length === 0) {
    return (
      <EmptyState
        icon={LineChart}
        title={t('detail.purchasePrices.empty.title')}
        description={t('detail.purchasePrices.empty.description')}
        action={requestLink}
      />
    );
  }

  const lowest = Math.min(...suppliers.map((supplier) => supplier.minPrice));
  // L'API renvoie les prix du plus récent au plus ancien : le graphique se lit de gauche (ancien) à droite
  const bars = [...(history.data?.items ?? [])]
    .sort((a, b) => a.priceDate.localeCompare(b.priceDate))
    .slice(-6)
    .map((price) => ({ id: price.id, label: formatDate(price.priceDate), value: price.unitPrice }));

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium text-text-secondary">
              {t('detail.purchasePrices.reference')}
            </dt>
            <dd className="text-xl font-bold text-text tabular-nums">
              {money.format(prices.data.purchasePrice)}
            </dd>
            <dd className="text-xs text-text-secondary">{t('detail.purchasePrices.referenceHint')}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium text-text-secondary">{t('detail.purchasePrices.lowest')}</dt>
            <dd className="text-xl font-bold text-text tabular-nums">{money.format(lowest)}</dd>
          </div>
        </dl>
        {requestLink}
      </div>

      {bars.length > 1 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-md font-semibold text-text">{t('detail.purchasePrices.chart')}</h3>
          <PriceBars
            caption={t('detail.purchasePrices.chartCaption')}
            bars={bars}
            format={(value) => money.format(value)}
          />
        </section>
      )}

      <section className="-mx-4 flex flex-col gap-3 md:-mx-6">
        <h3 className="px-4 text-md font-semibold text-text md:px-6">
          {t('detail.purchasePrices.suppliers')}
        </h3>
        <DataTable
          caption={t('detail.purchasePrices.caption')}
          rows={suppliers}
          getRowId={(row) => row.supplier.id}
          columns={[
            {
              id: 'supplier',
              header: t('detail.purchasePrices.columns.supplier'),
              cell: (row) => row.supplier.name,
            },
            {
              id: 'last',
              header: t('detail.purchasePrices.columns.last'),
              align: 'right',
              cell: (row) => (
                <span className="flex flex-col items-end">
                  <span className="font-semibold tabular-nums">{money.format(row.lastPrice)}</span>
                  <span className="text-xs text-text-secondary tabular-nums">
                    {t('detail.purchasePrices.lastOn', { date: formatDate(row.lastDate) })}
                  </span>
                </span>
              ),
            },
            {
              id: 'lowest',
              header: t('detail.purchasePrices.columns.lowest'),
              align: 'right',
              cell: (row) => <span className="tabular-nums">{money.format(row.minPrice)}</span>,
            },
            {
              id: 'highest',
              header: t('detail.purchasePrices.columns.highest'),
              align: 'right',
              cell: (row) => <span className="tabular-nums">{money.format(row.maxPrice)}</span>,
              visibleFrom: 'xl',
            },
            {
              id: 'count',
              header: t('detail.purchasePrices.columns.count'),
              align: 'right',
              cell: (row) => <span className="tabular-nums">{row.purchaseCount}</span>,
            },
          ]}
          renderCard={(row) => (
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-semibold text-text">{row.supplier.name}</span>
                <span className="text-xs text-text-secondary tabular-nums">
                  {t('detail.purchasePrices.columns.lowest')} {money.format(row.minPrice)} ·{' '}
                  {t('detail.purchasePrices.columns.count')} {row.purchaseCount}
                </span>
              </div>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-semibold tabular-nums">{money.format(row.lastPrice)}</span>
                <span className="text-xs text-text-secondary tabular-nums">{formatDate(row.lastDate)}</span>
              </span>
            </div>
          )}
        />
      </section>
    </div>
  );
}
