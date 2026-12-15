import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import type { SortOrder } from '@/shared/lib/url-list';
import { Button } from '@/shared/ui/Button';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { Product, ProductSort } from '../api/types';
import { STOCK_STATUS_BADGE } from '../lib/stock-level';
import { ProductPhoto } from './ProductPhoto';
import { StockLevel } from './StockLevel';

export interface ProductColumnsAccess {
  canSeeSalePrice: boolean;
  canSeePurchasePrice: boolean;
  canEdit: boolean;
}

function ProductStatus({ product }: { product: Product }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <StatusBadge status={STOCK_STATUS_BADGE[product.stockStatus]} />
      {product.isDormant && <StatusBadge status="productDormant" />}
      {!product.isActive && <StatusBadge status="productInactive" />}
    </span>
  );
}

function AdjustButton({ product, onAdjust }: { product: Product; onAdjust: (product: Product) => void }) {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  return (
    // relative z-10 : au-dessus du lien qui couvre la ligne
    <Button
      variant="secondary"
      size="sm"
      className="pointer-events-auto relative z-10"
      aria-label={t('list.adjustLabel', { name: product.name })}
      disabled={!online || !product.isActive}
      onClick={() => {
        onAdjust(product);
      }}
    >
      <SlidersHorizontal aria-hidden className="size-4" strokeWidth={2} />
      {/* Tablette (tableau) : icône seule, le nom reste annoncé par aria-label */}
      <span className="md:max-xl:hidden">{t('list.adjust')}</span>
    </Button>
  );
}

interface ProductTableProps {
  products: readonly Product[];
  isLoading: boolean;
  sort: { key: ProductSort; order: SortOrder };
  onSortChange: (key: string) => void;
  access: ProductColumnsAccess;
  onAdjust: (product: Product) => void;
}

export function ProductTable({
  products,
  isLoading,
  sort,
  onSortChange,
  access,
  onAdjust,
}: ProductTableProps) {
  const { t } = useTranslation('stock');
  const money = useMoney();

  const columns: DataTableColumn<Product>[] = [
    {
      id: 'name',
      header: t('list.columns.product'),
      sortKey: 'name',
      cell: (product) => (
        <span className="flex items-center gap-3">
          <ProductPhoto name={product.name} photoUrl={product.photoUrl} size="xs" decorative />
          <span className="flex min-w-36 flex-col gap-0.5">
            <span>{product.name}</span>
            {/* Sur tablette, la colonne Référence est masquée : la référence passe sous le nom */}
            <span className="text-xs font-normal text-text-secondary">
              <span className="xl:hidden">
                {[product.reference, product.category?.name].filter(Boolean).join(' · ')}
              </span>
              <span className="hidden xl:inline">{product.category?.name}</span>
            </span>
          </span>
        </span>
      ),
    },
    {
      id: 'reference',
      header: t('list.columns.reference'),
      sortKey: 'reference',
      visibleFrom: 'xl',
      cell: (product) => (
        <span className="whitespace-nowrap text-text-secondary tabular-nums">{product.reference}</span>
      ),
    },
    {
      id: 'stock',
      header: t('list.columns.stock'),
      sortKey: 'stockQuantity',
      cell: (product) => (
        <StockLevel
          quantity={product.stockQuantity}
          threshold={product.alertThreshold}
          unit={product.unit.name}
          status={product.stockStatus}
        />
      ),
    },
  ];
  // Colonne masquée si le rôle ne voit pas ce prix
  if (access.canSeeSalePrice) {
    columns.push({
      id: 'salePrice',
      header: t('list.columns.salePrice'),
      sortKey: 'salePrice',
      align: 'right',
      cell: (product) => <span className="whitespace-nowrap">{money.format(product.salePrice)}</span>,
    });
  }
  if (access.canSeePurchasePrice) {
    columns.push({
      id: 'purchasePrice',
      header: t('list.columns.purchasePrice'),
      sortKey: 'purchasePrice',
      align: 'right',
      // Secondaire sur tablette quand le prix de vente est affiché (visible dans la fiche)
      visibleFrom: access.canSeeSalePrice ? 'xl' : undefined,
      cell: (product) => (
        <span className="whitespace-nowrap text-text-secondary">{money.format(product.purchasePrice)}</span>
      ),
    });
  }
  columns.push({
    id: 'status',
    header: t('list.columns.status'),
    sortKey: 'stockStatus',
    cell: (product) => <ProductStatus product={product} />,
  });
  if (access.canEdit) {
    columns.push({
      id: 'action',
      header: t('list.columns.action'),
      align: 'right',
      cell: (product) => <AdjustButton product={product} onAdjust={onAdjust} />,
    });
  }

  return (
    <DataTable
      caption={t('list.caption')}
      rows={products}
      columns={columns}
      getRowId={(product) => product.id}
      getRowHref={(product) => `/stock/produits/${product.id}`}
      getRowLabel={(product) => t('list.openProduct', { name: product.name })}
      sort={sort}
      onSortChange={onSortChange}
      isLoading={isLoading}
      renderCard={(product) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ProductPhoto name={product.name} photoUrl={product.photoUrl} size="xs" decorative />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-semibold text-text">{product.name}</span>
                <span className="text-xs text-text-secondary">
                  {[product.reference, product.category?.name].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>
            {access.canSeeSalePrice && (
              <span className="shrink-0 font-semibold text-text tabular-nums">
                {money.format(product.salePrice)}
              </span>
            )}
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <ProductStatus product={product} />
              <StockLevel
                quantity={product.stockQuantity}
                threshold={product.alertThreshold}
                unit={product.unit.name}
                status={product.stockStatus}
                className="max-w-56"
              />
            </div>
            {access.canEdit && <AdjustButton product={product} onAdjust={onAdjust} />}
          </div>
        </div>
      )}
    />
  );
}
