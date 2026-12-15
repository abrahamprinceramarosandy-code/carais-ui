import { useTranslation } from 'react-i18next';
import { useCsvFormat } from '@/shared/hooks/useCsvFormat';
import type { CsvColumn } from '@/shared/lib/csv';
import { formatTime } from '@/shared/lib/format/date';
import type { Product, StockMovement } from '../api/types';
import { MOVEMENT_TYPE_BADGE } from '../lib/movement';
import { STOCK_STATUS_BADGE } from '../lib/stock-level';
import { useStockAccess } from './useStockAccess';

/** Colonnes des exports CSV du stock ; les prix suivent les droits du rôle, comme le tableau. */
export function useStockCsv() {
  const { t } = useTranslation('stock');
  const csv = useCsvFormat();
  const access = useStockAccess();

  const productState = (product: Product) =>
    [
      csv.status(STOCK_STATUS_BADGE[product.stockStatus]),
      product.isDormant ? csv.status('productDormant') : null,
      product.isActive ? null : csv.status('productInactive'),
    ]
      .filter(Boolean)
      .join(', ');

  const products: CsvColumn<Product>[] = [
    { header: t('list.columns.product'), value: (product) => product.name },
    { header: t('list.columns.reference'), value: (product) => product.reference },
    { header: t('form.category'), value: (product) => product.category?.name },
    { header: t('list.columns.stock'), value: (product) => product.stockQuantity },
    { header: t('form.unit'), value: (product) => product.unit.name },
    { header: t('form.alertThreshold'), value: (product) => product.alertThreshold },
    ...(access.canSeeSalePrice
      ? [
          {
            header: csv.amountHeader(t('list.columns.salePrice')),
            value: (p: Product) => csv.amount(p.salePrice),
          },
        ]
      : []),
    ...(access.canSeePurchasePrice
      ? [
          {
            header: csv.amountHeader(t('list.columns.purchasePrice')),
            value: (p: Product) => csv.amount(p.purchasePrice),
          },
        ]
      : []),
    { header: t('list.columns.status'), value: productState },
  ];

  const movements: CsvColumn<StockMovement>[] = [
    { header: t('movements.columns.date'), value: (movement) => csv.date(movement.createdAt) },
    { header: t('export.time'), value: (movement) => formatTime(movement.createdAt) },
    { header: t('movements.columns.product'), value: (movement) => movement.product.name },
    { header: t('list.columns.reference'), value: (movement) => movement.product.reference },
    {
      header: t('movements.columns.type'),
      value: (movement) => csv.status(MOVEMENT_TYPE_BADGE[movement.type]),
    },
    { header: t('movements.columns.quantity'), value: (movement) => movement.quantity },
    { header: t('form.unit'), value: (movement) => movement.product.unit },
    { header: t('movements.columns.balance'), value: (movement) => movement.balanceAfter },
    { header: t('export.reason'), value: (movement) => movement.reason },
    {
      header: t('export.document'),
      value: (movement) =>
        movement.document
          ? t(`movements.documents.${movement.document.type}`, { number: movement.document.number })
          : null,
    },
    { header: t('movements.columns.user'), value: (movement) => movement.createdBy },
  ];

  return { products, movements };
}
