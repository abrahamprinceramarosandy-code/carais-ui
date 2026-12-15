import { Check, ChevronRight } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { type PickableProduct, useProductPickerOptions } from './queries';
import { QuickProductForm, QuickProductLink } from './QuickProductForm';
import { useCanQuickCreateProduct } from './useCanQuickCreateProduct';

/** Mots du module (« article » dans les ventes, « produit » dans les achats). */
export interface ProductPickerLabels {
  title: string;
  search: string;
  searchPlaceholder: string;
  none: string;
  error: string;
  /** Nom accessible du bouton d'un produit ; `stock` déjà formaté (« 12 Sac »). */
  pick: (product: PickableProduct, stock: string) => string;
}

interface ProductPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (product: PickableProduct) => void;
  labels: ProductPickerLabels;
  /** Produits déjà sur le document : signalés, pas ajoutés deux fois. */
  selectedIds?: ReadonlySet<string>;
  /** Ligne sous la référence (dernier prix d'achat…). */
  renderDetail?: (product: PickableProduct) => ReactNode;
  /** À droite, avant la flèche (prix de vente…). */
  renderAside?: (product: PickableProduct) => ReactNode;
}

type SearchProps = Omit<ProductPickerDialogProps, 'open' | 'onOpenChange'> & { onCreate?: () => void };

function ProductSearch({ onPick, onCreate, labels, selectedIds, renderDetail, renderAside }: SearchProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const products = useProductPickerOptions(q);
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
        <p className="text-sm text-danger-fg">{labels.error}</p>
        <Button variant="secondary" size="sm" onClick={() => void products.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    results = <p className="py-4 text-center text-sm text-text-secondary">{labels.none}</p>;
  } else {
    results = (
      <ul className="flex flex-col gap-1.5">
        {items.map((product) => {
          const stock = formatQuantityWithUnit(product.stockQuantity, product.unit.name);
          const already = selectedIds?.has(product.id) ?? false;
          return (
            <li key={product.id}>
              <button
                type="button"
                disabled={already}
                aria-label={labels.pick(product, stock)}
                onClick={() => {
                  onPick(product);
                }}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-surface-alt disabled:cursor-default disabled:bg-surface-alt disabled:hover:border-border"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-text">{product.name}</span>
                  <span className="text-xs text-text-secondary tabular-nums">
                    {product.reference} · {t('productPicker.stock', { stock })}
                  </span>
                  {renderDetail?.(product)}
                </span>
                {already ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-text-secondary">
                    <Check aria-hidden className="size-4" strokeWidth={2} />
                    {t('productPicker.already')}
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-2">
                    {renderAside?.(product)}
                    <ChevronRight aria-hidden className="size-4 text-text-secondary" strokeWidth={2} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        label={labels.search}
        placeholder={labels.searchPlaceholder}
        value={search}
        onChange={setSearch}
      />
      <div className="max-h-80 overflow-y-auto">{results}</div>
      {onCreate && <QuickProductLink onClick={onCreate} />}
    </div>
  );
}

/**
 * Ajout d'un produit du catalogue à un document : la fenêtre se ferme sur le produit choisi. Un produit absent se crée
 * dans la même fenêtre, puis s'ajoute comme s'il avait été choisi.
 */
export function ProductPickerDialog({
  open,
  onOpenChange,
  onPick,
  ...searchProps
}: ProductPickerDialogProps) {
  const { t } = useTranslation();
  const canCreate = useCanQuickCreateProduct();
  const [creating, setCreating] = useState(false);
  const close = (next: boolean) => {
    if (!next) setCreating(false);
    onOpenChange(next);
  };
  const pick = (product: PickableProduct) => {
    onPick(product);
    close(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={creating ? t('quickProduct.title') : searchProps.labels.title}
      description={creating ? t('quickProduct.description') : undefined}
    >
      {open &&
        (creating ? (
          <QuickProductForm
            onCreated={pick}
            onCancel={() => {
              setCreating(false);
            }}
          />
        ) : (
          <ProductSearch
            {...searchProps}
            onPick={pick}
            onCreate={
              canCreate
                ? () => {
                    setCreating(true);
                  }
                : undefined
            }
          />
        ))}
    </Modal>
  );
}
