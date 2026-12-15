import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

/** Jours de retard : orange jusqu'à 30 jours, rouge au-delà. */
export function DaysChip({ days }: { days: number }) {
  const { t } = useTranslation('collections');
  if (days <= 0) return <span className="text-sm text-text-secondary">{t('list.notOverdue')}</span>;
  return (
    <span
      className={cn(
        'inline-flex rounded-pill px-2 py-0.5 text-sm font-semibold whitespace-nowrap tabular-nums',
        days > 30 ? 'bg-danger-bg text-danger-fg' : 'bg-warning-bg text-warning-fg',
      )}
    >
      {t('list.daysOverdue', { count: days })}
    </span>
  );
}
