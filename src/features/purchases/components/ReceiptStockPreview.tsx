import { useTranslation } from 'react-i18next';
import { formatQuantity } from '@/shared/lib/format/quantity';
import { addQuantities } from '@/shared/lib/quantity-input';
import type { ReceiptLineChoice } from '../schemas/receipt-schema';

interface ReceiptStockPreviewProps {
  choices: readonly ReceiptLineChoice[];
  /** Quantité reçue de chaque ligne, null tant que la saisie est invalide. */
  received: readonly (number | null | undefined)[];
  /** Stock actuel par produit (absent tant qu'il n'est pas chargé). */
  stock: ReadonlyMap<string, number>;
}

/** Ce qui entre en stock à la validation : « +20 → 48 » par produit reçu. */
export function ReceiptStockPreview({ choices, received, stock }: ReceiptStockPreviewProps) {
  const { t } = useTranslation('purchases');
  if (received.every((value) => (value ?? 0) <= 0)) {
    return <p className="text-sm text-text-secondary">{t('receipts.form.nothing')}</p>;
  }
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {choices.map((choice, index) => {
        const value = received[index] ?? 0;
        if (value <= 0) return null;
        const before = stock.get(choice.productId);
        return (
          <li key={choice.purchaseOrderLineId} className="flex justify-between gap-3">
            <span className="text-text">{choice.name}</span>
            <span className="shrink-0 font-semibold text-success-fg tabular-nums">
              {before === undefined
                ? `+${formatQuantity(value)}`
                : t('receipts.form.stockLine', {
                    received: formatQuantity(value),
                    after: formatQuantity(addQuantities(before, value)),
                  })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
