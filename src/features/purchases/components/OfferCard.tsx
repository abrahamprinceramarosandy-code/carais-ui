import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import type { ComparisonSupplier } from '../api/types';

interface OfferCardProps {
  supplier: ComparisonSupplier;
  /** Un seul produit demandé : son prix unitaire en grand. */
  unit: { price: number; unit: string } | null;
  productCount: number;
  best: boolean;
  fastest: boolean;
  /** Une seule action principale par écran : « Commander ici » en orange sur la meilleure offre. */
  primary: boolean;
  canOrder: boolean;
  disabled: boolean;
  onOrder: () => void;
}

/** Offre d'un fournisseur : prix, total, délai, conditions, « Commander ici ». */
export function OfferCard({
  supplier,
  unit,
  productCount,
  best,
  fastest,
  primary,
  canOrder,
  disabled,
  onOrder,
}: OfferCardProps) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  return (
    <Card className={cn('flex flex-col gap-4 p-5', best && 'border-brand ring-1 ring-brand')}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-md font-semibold text-text">{supplier.name}</h3>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {best && (
            <span className="rounded-pill bg-brand px-2 py-0.5 text-xs font-semibold text-white">
              {t('comparison.bestPrice')}
            </span>
          )}
          {fastest && (
            <span className="rounded-pill bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-fg">
              {t('comparison.fastest')}
            </span>
          )}
        </div>
      </div>
      {unit && (
        <p className="flex items-baseline gap-1.5">
          <span className="text-title font-bold text-text tabular-nums">{money.format(unit.price)}</span>
          <span className="text-sm text-text-secondary">{t('comparison.perUnit', { unit: unit.unit })}</span>
        </p>
      )}
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-text-secondary">{t('comparison.total')}</dt>
          <dd className="font-semibold text-text tabular-nums">{money.format(supplier.total)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-text-secondary">{t('comparison.delivery')}</dt>
          <dd className="text-text">
            {supplier.deliveryDays != null
              ? t('comparison.deliveryDays', { count: supplier.deliveryDays })
              : t('comparison.deliveryUnknown')}
          </dd>
        </div>
        {supplier.conditions && (
          <div className="flex justify-between gap-3">
            <dt className="text-text-secondary">{t('comparison.conditions')}</dt>
            <dd className="text-right text-text">{supplier.conditions}</dd>
          </div>
        )}
      </dl>
      {!supplier.complete && (
        <p className="rounded-control bg-warning-bg px-3 py-2 text-sm text-warning-fg">
          {t('comparison.partial', { count: supplier.quotedLines, total: productCount })}
        </p>
      )}
      {canOrder && (
        <Button
          variant={primary ? 'primary' : 'secondary'}
          className="mt-auto"
          aria-label={t('comparison.orderHereLabel', { name: supplier.name })}
          disabled={disabled}
          onClick={onOrder}
        >
          {t('comparison.orderHere')}
        </Button>
      )}
    </Card>
  );
}
