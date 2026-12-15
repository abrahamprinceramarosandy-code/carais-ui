import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useCollectionSummary } from '../api/queries';
import type { AgingBucket } from '../api/types';

/** Teinte par tranche : du plus récent (clair) au plus ancien (sombre), comme la maquette 04. */
const SEGMENT_CLASS: Record<'notDue' | AgingBucket['bucket'], string> = {
  notDue: 'bg-info-bg',
  '1-30': 'bg-warning',
  '31-60': 'bg-brand-logo',
  '61-90': 'bg-brand-dark',
  '90+': 'bg-danger-fg',
};

/** Total dû, en retard, promesses du jour, et barre d'ancienneté (montants de l'API). */
export function CollectionSummaryCard() {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const summary = useCollectionSummary();

  if (summary.isPending) {
    return (
      <Card aria-busy className="flex flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-14 w-full max-w-lg" />
        <Skeleton className="h-3 w-full" />
      </Card>
    );
  }
  if (summary.isError) {
    return (
      <Card>
        <ErrorState
          title={t('summary.error')}
          message={getErrorMessage(summary.error)}
          onRetry={() => void summary.refetch()}
          retrying={summary.isRefetching}
        />
      </Card>
    );
  }

  const data = summary.data;
  // « Pas encore dû » : reste dû des factures non échues (total dû moins ce qui est en retard)
  const segments = [
    { key: 'notDue' as const, label: t('summary.notDue'), amount: data.totalDue - data.overdueAmount },
    ...data.aging.map((bucket) => ({
      key: bucket.bucket,
      label: t(`summary.buckets.${bucket.bucket}`),
      amount: bucket.amount,
    })),
  ];
  const total = segments.reduce((sum, segment) => sum + segment.amount, 0);

  return (
    <Card className="flex flex-col gap-4 p-4 md:p-6" aria-label={t('summary.label')}>
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-text-secondary">{t('summary.totalDue')}</dt>
          <dd className="text-2xl font-bold text-text tabular-nums md:text-title">
            {money.format(data.totalDue)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-text-secondary">{t('summary.overdue')}</dt>
          <dd className="text-2xl font-bold text-danger-fg tabular-nums md:text-title">
            {money.format(data.overdueAmount)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-text-secondary">{t('summary.promisesToday')}</dt>
          <dd className="text-2xl font-bold text-text tabular-nums md:text-title">
            {money.format(data.promisesDueToday.amount)}
          </dd>
        </div>
      </dl>
      {total > 0 && (
        <div className="flex flex-col gap-2">
          <p className="sr-only">{t('summary.aging')}</p>
          {/* Barre décorative : les montants sont lus dans la légende */}
          <div aria-hidden className="flex h-3 w-full gap-0.5 overflow-hidden rounded-pill">
            {segments
              .filter((segment) => segment.amount > 0)
              .map((segment) => (
                <span
                  key={segment.key}
                  className={cn('h-full min-w-1', SEGMENT_CLASS[segment.key])}
                  style={{ flexGrow: segment.amount }}
                />
              ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-secondary">
            {segments.map((segment) => (
              <li key={segment.key} className="flex items-center gap-1.5 tabular-nums">
                <span aria-hidden className={cn('size-2.5 rounded-sm', SEGMENT_CLASS[segment.key])} />
                {t('summary.legend', { label: segment.label, amount: money.format(segment.amount) })}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.brokenPromises.count > 0 && (
        <p className="text-sm font-semibold text-danger-fg">
          {t('summary.brokenPromises', { count: data.brokenPromises.count })}
        </p>
      )}
    </Card>
  );
}
