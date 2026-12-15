import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { ProductPickerDialog as SharedProductPicker } from '@/shared/products/ProductPickerDialog';
import type { ProductOption } from '../api/types';

interface ProductPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (product: ProductOption) => void;
}

/** Ajout d'un article à un devis, une commande ou une facture : prix de vente affiché, ajouté en fin de liste. */
export function ProductPickerDialog({ open, onOpenChange, onPick }: ProductPickerDialogProps) {
  const { t } = useTranslation('sales');
  const money = useMoney();

  return (
    <SharedProductPicker
      open={open}
      onOpenChange={onOpenChange}
      onPick={onPick}
      labels={{
        title: t('editor.lines.productTitle'),
        search: t('editor.lines.productSearch'),
        searchPlaceholder: t('editor.lines.productSearchPlaceholder'),
        none: t('editor.lines.noProducts'),
        error: t('editor.lines.productsError'),
        pick: (product, stock) =>
          t('editor.lines.pickProduct', {
            name: product.name,
            price: money.format(product.salePrice),
            stock,
          }),
      }}
      renderAside={(product) => (
        <span className="text-sm font-semibold text-text tabular-nums">
          {money.format(product.salePrice)}
        </span>
      )}
    />
  );
}
