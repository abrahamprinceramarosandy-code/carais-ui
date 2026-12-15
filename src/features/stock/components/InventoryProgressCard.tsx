import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/Card';

interface InventoryProgressCardProps {
  counted: number;
  total: number;
  remaining: number;
}

/** Lignes comptées sur le total, avec barre de progression. */
export function InventoryProgressCard({ counted, total, remaining }: InventoryProgressCardProps) {
  const { t } = useTranslation('stock');
  const percent = total > 0 ? Math.round((counted * 100) / total) : 0;
  return (
    <Card className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-text tabular-nums">
          {t('inventory.detail.progress', { count: counted, total })}
        </p>
        <p className="shrink-0 text-sm text-text-secondary tabular-nums">
          {remaining > 0
            ? t('inventory.detail.remaining', { count: remaining })
            : t('inventory.detail.complete')}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={counted}
        aria-label={t('inventory.detail.progress', { count: counted, total })}
        className="h-2 overflow-hidden rounded-full bg-border-subtle"
      >
        <div className="h-full rounded-full bg-ink transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </Card>
  );
}
