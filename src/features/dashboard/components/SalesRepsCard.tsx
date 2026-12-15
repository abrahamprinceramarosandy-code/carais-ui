import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { useSalesReps } from '../api/queries';
import type { DateRange } from '../lib/period';
import { RankingCard } from './RankingCard';

/** Ventes de la période par commercial (administrateur et gestionnaire), avec encaissé et reste dû. */
export function SalesRepsCard({ range }: { range: DateRange }) {
  const { t } = useTranslation('dashboard');
  const money = useMoney();
  const reps = useSalesReps(range, true);
  return (
    <RankingCard
      title={t('reps.title')}
      rows={reps.data?.map((row) => ({
        id: row.salesRep?.id ?? 'none',
        name: row.salesRep?.name ?? t('reps.none'),
        to: row.salesRep
          ? `/ventes/factures?commercial=${row.salesRep.id}&du=${range.from}&au=${range.to}`
          : '',
        value: money.format(row.revenue),
        detail: t('reps.detail', {
          collected: money.format(row.collected),
          outstanding: money.format(row.outstanding),
        }),
      }))}
      isPending={reps.isPending}
      isError={reps.isError}
      isPlaceholder={reps.isPlaceholderData}
      errorMessage={t('reps.error')}
      onRetry={() => void reps.refetch()}
    />
  );
}
