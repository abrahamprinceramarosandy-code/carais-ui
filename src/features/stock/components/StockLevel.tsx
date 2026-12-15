import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatQuantity } from '@/shared/lib/format/quantity';
import type { StockStatus } from '../api/types';
import { STOCK_BAR_COLOR, stockLevelPercent } from '../lib/stock-level';

interface StockLevelProps {
  quantity: number;
  threshold: number;
  unit: string;
  status: StockStatus;
  className?: string;
}

/** « 8 Sac / alerte à 40 » et jauge. */
export function StockLevel({ quantity, threshold, unit, status, className }: StockLevelProps) {
  const { t } = useTranslation('stock');
  return (
    <div className={cn('flex min-w-32 flex-col gap-1.5', className)}>
      <p className="text-sm text-text-secondary">
        <span className="font-semibold text-text tabular-nums">
          {t('list.stockLine', { quantity: formatQuantity(quantity), unit })}
        </span>
        {threshold > 0 && (
          <>
            {' '}
            {/* Bloc insécable : si la place manque, « / alerte à 24 » passe entier à la ligne */}
            <span className="whitespace-nowrap tabular-nums">
              / {t('list.threshold', { threshold: formatQuantity(threshold) })}
            </span>
          </>
        )}
      </p>
      <div aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
        <div
          className={cn('h-full rounded-full', STOCK_BAR_COLOR[status])}
          style={{ width: `${stockLevelPercent(quantity, threshold)}%` }}
        />
      </div>
    </div>
  );
}
