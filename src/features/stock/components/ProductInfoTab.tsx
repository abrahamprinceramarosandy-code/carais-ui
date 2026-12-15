import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format/date';
import type { Product } from '../api/types';
import { ProductPhoto } from './ProductPhoto';
import { ProductPhotoField } from './ProductPhotoField';

function Item({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1', wide && 'md:col-span-2')}>
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="text-md text-text">{children}</dd>
    </div>
  );
}

interface ProductInfoTabProps {
  product: Product;
  vatSubject: boolean;
  /** Peut changer la photo (sinon elle est seulement affichée). */
  canEdit: boolean;
}

export function ProductInfoTab({ product, vatSubject, canEdit }: ProductInfoTabProps) {
  const { t } = useTranslation('stock');
  const empty = <span className="text-text-secondary">{t('detail.info.empty')}</span>;
  const text = (value: string | null | undefined) => (value != null && value !== '' ? value : empty);

  return (
    <div className="flex flex-col">
      <section
        aria-label={t('detail.photo.title')}
        className="flex flex-col gap-2 border-b border-border-subtle p-4 md:p-6"
      >
        <h2 className="text-xs font-medium text-text-secondary">{t('detail.photo.title')}</h2>
        {canEdit ? (
          <ProductPhotoField product={product} />
        ) : product.photoUrl ? (
          <ProductPhoto name={product.name} photoUrl={product.photoUrl} />
        ) : (
          <p className="text-md text-text-secondary">{t('detail.photo.none')}</p>
        )}
      </section>
      <dl className="grid gap-x-8 gap-y-5 p-4 md:grid-cols-2 md:p-6">
        <Item label={t('detail.info.reference')}>
          <span className="tabular-nums">{product.reference}</span>
        </Item>
        <Item label={t('detail.info.barcode')}>{text(product.barcode)}</Item>
        <Item label={t('detail.info.category')}>{text(product.category?.name)}</Item>
        <Item label={t('detail.info.unit')}>
          {product.unit.name}
          <span className="block text-sm text-text-secondary">
            {product.unit.allowDecimals ? t('detail.info.unitDecimals') : t('detail.info.unitIntegers')}
          </span>
        </Item>
        {/* Dormant : en stock et sans vente depuis le délai réglé dans les paramètres (30, 60 ou 90 jours) */}
        <Item label={t('detail.info.lastSale')}>
          {product.lastSaleDate ? formatDate(product.lastSaleDate) : t('detail.info.neverSold')}
          {product.isDormant && (
            <span className="block text-sm text-warning-fg">{t('detail.info.dormantHint')}</span>
          )}
        </Item>
        {vatSubject && (
          <Item label={t('detail.info.vatRate')}>
            {product.vatRate == null
              ? t('detail.info.vatDefault')
              : t('detail.info.vatValue', { rate: String(product.vatRate).replace('.', ',') })}
          </Item>
        )}
        <Item label={t('detail.info.createdAt')}>{formatDate(product.createdAt)}</Item>
        <Item label={t('detail.info.description')} wide>
          {product.description ? <span className="whitespace-pre-line">{product.description}</span> : empty}
        </Item>
      </dl>
    </div>
  );
}
