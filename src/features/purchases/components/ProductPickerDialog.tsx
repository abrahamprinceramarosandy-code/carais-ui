import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { ProductPickerDialog as SharedProductPicker } from '@/shared/products/ProductPickerDialog';
import type { ProductOption } from '../api/types';

interface ProductPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: ReadonlySet<string>;
  onPick: (product: ProductOption) => void;
}

/** Ajout d'un produit à un document d'achat : dernier prix d'achat affiché, produit déjà présent signalé. */
export function ProductPickerDialog({ open, onOpenChange, selectedIds, onPick }: ProductPickerDialogProps) {
  const { t } = useTranslation('purchases');
  const money = useMoney();

  return (
    <SharedProductPicker
      open={open}
      onOpenChange={onOpenChange}
      onPick={onPick}
      selectedIds={selectedIds}
      labels={{
        title: t('products.pickerTitle'),
        search: t('products.search'),
        searchPlaceholder: t('products.searchPlaceholder'),
        none: t('products.none'),
        error: t('products.error'),
        pick: (product, stock) => t('products.pick', { name: product.name, stock }),
      }}
      renderDetail={(product) =>
        product.purchasePrice != null && (
          <span className="text-xs text-text-secondary tabular-nums">
            {t('products.lastPrice', { price: money.format(product.purchasePrice) })}
          </span>
        )
      }
    />
  );
}
