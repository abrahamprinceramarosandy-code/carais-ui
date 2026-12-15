import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { useProducts } from '../api/queries';
import type { Product } from '../api/types';
import { STOCK_STATUS_BADGE } from '../lib/stock-level';

const RESULT_COUNT = 8;

/**
 * Recherche sur le nom, la référence ou le code-barres. `activeOnly` (défaut) : produits actifs seulement ; un filtre
 * (mouvements) propose aussi les produits désactivés, qui gardent leur historique.
 */
export function ProductPicker({
  onPick,
  activeOnly = true,
}: {
  onPick: (product: Product) => void;
  activeOnly?: boolean;
}) {
  const { t } = useTranslation('stock');
  const { t: tc } = useTranslation();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const products = useProducts({
    page: 1,
    pageSize: RESULT_COUNT,
    sort: 'name',
    order: 'asc',
    ...(activeOnly ? { isActive: true } : {}),
    ...(q ? { q } : {}),
  });
  const items = products.data?.items ?? [];

  let results;
  if (products.isPending) {
    results = (
      <div aria-busy className="flex flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-14 w-full rounded-control" />
        ))}
      </div>
    );
  } else if (products.isError && !products.data) {
    results = (
      <div className="flex flex-col items-start gap-3 py-2">
        <p className="text-sm text-danger-fg">{t('adjust.productsError')}</p>
        <Button variant="secondary" size="sm" onClick={() => void products.refetch()}>
          {tc('actions.retry')}
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    results = (
      <p className="py-4 text-center text-sm text-text-secondary">
        {t(activeOnly ? 'adjust.noProducts' : 'movements.filters.noProducts')}
      </p>
    );
  } else {
    results = (
      <ul className="flex flex-col gap-1.5">
        {items.map((product) => (
          <li key={product.id}>
            <button
              type="button"
              aria-label={t('adjust.pickOption', {
                name: product.name,
                reference: product.reference,
                quantity: formatQuantity(product.stockQuantity),
                unit: product.unit.name,
              })}
              onClick={() => {
                onPick(product);
              }}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-surface-alt"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-text">{product.name}</span>
                <span className="text-xs text-text-secondary tabular-nums">
                  {product.reference} · {formatQuantityWithUnit(product.stockQuantity, product.unit.name)}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <StatusBadge status={STOCK_STATUS_BADGE[product.stockStatus]} />
                <ChevronRight aria-hidden className="size-4 text-text-secondary" strokeWidth={2} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        label={t('adjust.searchLabel')}
        placeholder={t('adjust.searchPlaceholder')}
        value={search}
        onChange={setSearch}
      />
      <div className="max-h-80 overflow-y-auto">{results}</div>
    </div>
  );
}
