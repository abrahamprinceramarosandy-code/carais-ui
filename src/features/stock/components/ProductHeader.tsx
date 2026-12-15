import { Pencil, Power, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { Product } from '../api/types';
import { STOCK_STATUS_BADGE } from '../lib/stock-level';
import { ProductPhoto } from './ProductPhoto';

interface ProductHeaderProps {
  product: Product;
  canEdit: boolean;
  onAdjust: () => void;
  onToggleActive: () => void;
  toggling: boolean;
}

export function ProductHeader({ product, canEdit, onAdjust, onToggleActive, toggling }: ProductHeaderProps) {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  const meta = [t('detail.reference', { reference: product.reference }), product.category?.name]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card className="flex flex-col gap-5 p-4 md:p-6 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {/* Vignette seulement s'il y a une photo : elle se gère dans l'onglet Informations */}
        {product.photoUrl && <ProductPhoto name={product.name} photoUrl={product.photoUrl} size="sm" />}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">{product.name}</h1>
            <StatusBadge status={STOCK_STATUS_BADGE[product.stockStatus]} />
            {product.isDormant && <StatusBadge status="productDormant" />}
            {!product.isActive && <StatusBadge status="productInactive" />}
          </div>
          <p className="text-sm text-text-secondary tabular-nums">{meta}</p>
        </div>
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={onAdjust} disabled={!online || !product.isActive}>
            <SlidersHorizontal aria-hidden className="size-4.5" strokeWidth={2} />
            {t('detail.adjust')}
          </Button>
          <ButtonLink to={`/stock/produits/${product.id}/modifier`} variant="secondary" disabled={!online}>
            <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('detail.edit')}
          </ButtonLink>
          <Button variant="ghost" onClick={onToggleActive} loading={toggling} disabled={!online}>
            {!toggling && <Power aria-hidden className="size-4.5" strokeWidth={1.8} />}
            {product.isActive ? t('detail.deactivate') : t('detail.reactivate')}
          </Button>
        </div>
      )}
    </Card>
  );
}
