import { Package, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { useProductCategories } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Pagination } from '@/shared/ui/Pagination';
import { fetchProducts, useProductSummary, useProducts } from '../api/queries';
import type { Product } from '../api/types';
import { type AdjustableProduct, AdjustStockDialog } from '../components/AdjustStockDialog';
import { ProductFilters } from '../components/ProductFilters';
import { ProductTable } from '../components/ProductTable';
import { StockSubNav } from '../components/StockSubNav';
import {
  CLEARED_PRODUCT_FILTERS,
  hasProductFilters,
  isProductSort,
  parseProductParams,
  serializeProductParams,
  toProductQuery,
} from '../hooks/list-params';
import { useStockAccess } from '../hooks/useStockAccess';
import { useStockCsv } from '../hooks/useStockCsv';
import { useUrlListState } from '@/shared/hooks/useUrlListState';

const codec = { parse: parseProductParams, serialize: serializeProductParams };

const toAdjustable = (product: Product): AdjustableProduct => ({
  id: product.id,
  name: product.name,
  unit: product.unit.name,
  allowDecimals: product.unit.allowDecimals,
  stockQuantity: product.stockQuantity,
});

export default function ProductListPage() {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const { state, update } = useUrlListState(codec);
  const query = toProductQuery(state);
  const products = useProducts(query);
  const csv = useStockCsv();
  const summary = useProductSummary();
  const categories = useProductCategories();
  const [adjusting, setAdjusting] = useState<AdjustableProduct | null>(null);

  const access = useStockAccess();

  const items = products.data?.items ?? [];
  const filtered = hasProductFilters(state);
  const showEmptyResults = !products.isPending && !products.isError && items.length === 0 && filtered;

  const description = summary.data ? (
    [
      t('list.summary', { count: summary.data.productCount }),
      summary.data.stockValue != null
        ? t('list.stockValue', { value: money.format(summary.data.stockValue) })
        : null,
    ]
      .filter(Boolean)
      .join(' · ')
  ) : summary.isPending ? (
    // Place réservée : évite que la page se décale quand le résumé arrive
    <Skeleton className="h-5 w-64 max-w-full" />
  ) : undefined;

  const onSortChange = (key: string) => {
    if (!isProductSort(key)) return;
    const order = state.sort === key && state.order === 'asc' ? 'desc' : 'asc';
    update({ sort: key, order });
  };

  let body;
  if (products.isError && !products.data) {
    body = (
      <ErrorState
        title={t('list.error')}
        message={getErrorMessage(products.error)}
        onRetry={() => void products.refetch()}
        retrying={products.isRefetching}
      />
    );
  } else if (!products.isPending && items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={SearchX}
        title={t('list.noResults.title')}
        description={t('list.noResults.description')}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              update(CLEARED_PRODUCT_FILTERS);
            }}
          >
            {t('list.filters.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={Package}
        title={t('list.empty.title')}
        description={t('list.empty.description')}
        action={
          access.canEdit ? (
            <ButtonLink to="/stock/produits/nouveau" variant="secondary" disabled={!online}>
              {t('list.empty.action')}
            </ButtonLink>
          ) : undefined
        }
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', products.isPlaceholderData && 'opacity-60')}>
        <ProductTable
          products={items}
          isLoading={products.isPending}
          sort={{ key: state.sort, order: state.order }}
          onSortChange={onSortChange}
          access={access}
          onAdjust={(product) => {
            setAdjusting(toAdjustable(product));
          }}
        />
        {products.data && (
          <Pagination
            page={products.data.page}
            pageSize={products.data.pageSize || LIST_PAGE_SIZE}
            total={products.data.total}
            onPageChange={(page) => {
              update({ page });
              window.scrollTo({ top: 0 });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <PageTitle title={t('list.title')} />
      <PageHeader
        title={t('list.title')}
        description={description}
        actions={
          <>
            <ExportCsvButton
              fileName="produits"
              columns={csv.products}
              fetchPage={(page, pageSize) => fetchProducts({ ...query, page, pageSize })}
              disabled={!products.data?.total}
            />
            {access.canEdit && (
              <ButtonLink to="/stock/produits/nouveau" disabled={!online}>
                <Plus aria-hidden className="size-4.5" strokeWidth={2} />
                {t('list.new')}
              </ButtonLink>
            )}
          </>
        }
      />
      <StockSubNav />
      <Card className="overflow-hidden">
        <ProductFilters
          state={state}
          update={update}
          categories={categories.data ?? []}
          summary={summary.data}
          showClear={!showEmptyResults}
        />
        {body}
      </Card>
      <p className="mt-4 text-sm text-text-secondary">{t('list.footnote')}</p>
      <AdjustStockDialog
        open={adjusting !== null}
        product={adjusting}
        onOpenChange={(open) => {
          if (!open) setAdjusting(null);
        }}
      />
    </>
  );
}
