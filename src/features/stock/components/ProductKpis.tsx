import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Card } from '@/shared/ui/Card';
import type { Product } from '../api/types';
import { STOCK_BAR_COLOR, stockLevelPercent } from '../lib/stock-level';
import type { ProductColumnsAccess } from './ProductTable';

const GRID_COLUMNS: Record<number, string> = {
  1: 'md:grid-cols-2',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 xl:grid-cols-4',
};

interface KpiProps {
  label: string;
  value: string;
  muted?: boolean;
  /** Dernière petite carte d'un nombre impair : pleine largeur sur mobile (pas de trou). */
  wide?: boolean;
}

function Kpi({ label, value, muted = false, wide = false }: KpiProps) {
  return (
    <Card className={cn('flex flex-col gap-2 p-4 md:p-5', wide && 'col-span-2 md:col-span-1')}>
      <p className="text-sm text-text-secondary">{label}</p>
      <p
        className={cn(
          'text-xl font-bold tabular-nums md:text-2xl',
          muted ? 'text-text-secondary' : 'text-text',
        )}
      >
        {value}
      </p>
    </Card>
  );
}

export function ProductKpis({ product, access }: { product: Product; access: ProductColumnsAccess }) {
  const { t } = useTranslation('stock');
  const money = useMoney();
  const unit = product.unit.name;
  // 1 carte stock + prix visibles selon le rôle (2 cartes pour le prix d'achat : prix et valeur)
  const cardCount = 1 + Number(access.canSeeSalePrice) + 2 * Number(access.canSeePurchasePrice);
  const smallCards = cardCount - 1;
  const oddSmallCards = smallCards % 2 === 1;

  return (
    <div className={cn('grid grid-cols-2 gap-3 md:gap-4', GRID_COLUMNS[cardCount] ?? 'xl:grid-cols-4')}>
      <Card className="col-span-2 flex flex-col gap-2.5 p-4 md:col-span-1 md:p-5">
        <p className="text-sm text-text-secondary">{t('detail.stock')}</p>
        <p className="text-xl font-bold text-text tabular-nums md:text-2xl">
          {formatQuantityWithUnit(product.stockQuantity, unit)}
        </p>
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-border-subtle">
          <div
            className={cn('h-full rounded-full', STOCK_BAR_COLOR[product.stockStatus])}
            style={{ width: `${stockLevelPercent(product.stockQuantity, product.alertThreshold)}%` }}
          />
        </div>
        <p className="text-xs text-text-secondary tabular-nums">
          {t('detail.threshold', { threshold: formatQuantity(product.alertThreshold), unit })}
        </p>
      </Card>
      {access.canSeeSalePrice && (
        <Kpi
          label={t('detail.salePrice')}
          value={money.format(product.salePrice)}
          wide={oddSmallCards && !access.canSeePurchasePrice}
        />
      )}
      {access.canSeePurchasePrice && (
        <Kpi label={t('detail.purchasePrice')} value={money.format(product.purchasePrice)} muted />
      )}
      {access.canSeePurchasePrice && (
        <Kpi label={t('detail.stockValue')} value={money.format(product.stockValue)} wide={oddSmallCards} />
      )}
    </div>
  );
}
