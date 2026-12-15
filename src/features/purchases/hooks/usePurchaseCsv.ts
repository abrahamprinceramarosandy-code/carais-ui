import { useTranslation } from 'react-i18next';
import { useCsvFormat } from '@/shared/hooks/useCsvFormat';
import type { CsvColumn } from '@/shared/lib/csv';
import { PRICE_REQUEST_BADGE, PURCHASE_ORDER_BADGE, RECEIPT_BADGE } from '@/shared/ui/status/purchase-status';
import type {
  GoodsReceiptListItem,
  PriceRequestListItem,
  PurchaseOrderListItem,
  SupplierListItem,
} from '../api/types';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

/** Colonnes des exports CSV des achats : celles des tableaux, avec les précisions affichées sous chaque cellule. */
export function usePurchaseCsv() {
  const { t } = useTranslation('purchases');
  const csv = useCsvFormat();
  const { company } = useCurrentUser();

  const suppliers: CsvColumn<SupplierListItem>[] = [
    { header: t('suppliers.list.columns.name'), value: (supplier) => supplier.name },
    { header: t('export.city'), value: (supplier) => supplier.city },
    { header: t('suppliers.list.columns.phone'), value: (supplier) => csv.phone(supplier.phone) },
    { header: t('suppliers.list.columns.email'), value: (supplier) => supplier.email },
    { header: t('suppliers.list.columns.products'), value: (supplier) => supplier.productCount },
    {
      header: t('suppliers.list.columns.status'),
      value: (supplier) => csv.status(supplier.isActive ? 'customerActive' : 'customerInactive'),
    },
  ];

  const priceRequests: CsvColumn<PriceRequestListItem>[] = [
    { header: t('priceRequests.list.columns.number'), value: (request) => request.number },
    { header: t('export.date'), value: (request) => csv.date(request.createdAt) },
    { header: t('priceRequests.list.columns.products'), value: (request) => request.lineCount },
    { header: t('export.suppliers'), value: (request) => request.supplierCount },
    { header: t('export.answers'), value: (request) => request.answeredCount },
    {
      header: t('priceRequests.list.columns.deadline'),
      value: (request) => csv.date(request.responseDeadline),
    },
    {
      header: t('priceRequests.list.columns.status'),
      value: (request) => csv.status(PRICE_REQUEST_BADGE[request.status]),
    },
  ];

  const orders: CsvColumn<PurchaseOrderListItem>[] = [
    { header: t('orders.list.columns.number'), value: (order) => order.number },
    { header: t('export.date'), value: (order) => csv.date(order.orderDate) },
    { header: t('orders.list.columns.supplier'), value: (order) => order.supplier.name },
    { header: t('export.priceRequest'), value: (order) => order.priceRequest?.number },
    { header: t('orders.list.columns.expected'), value: (order) => csv.date(order.expectedDate) },
    {
      header: csv.amountHeader(t('orders.list.columns.total', { context: vatContext(company.vatSubject) })),
      value: (order) => csv.amount(order.total),
    },
    {
      header: t('orders.list.columns.status'),
      value: (order) => csv.status(PURCHASE_ORDER_BADGE[order.status]),
    },
  ];

  const receipts: CsvColumn<GoodsReceiptListItem>[] = [
    { header: t('receipts.list.columns.number'), value: (receipt) => receipt.number },
    { header: t('export.date'), value: (receipt) => csv.date(receipt.receivedDate) },
    { header: t('receipts.list.columns.supplier'), value: (receipt) => receipt.supplier.name },
    { header: t('receipts.list.columns.order'), value: (receipt) => receipt.purchaseOrder.number },
    { header: t('receipts.list.columns.products'), value: (receipt) => receipt.receivedLineCount },
    {
      header: t('receipts.list.columns.status'),
      value: (receipt) => csv.status(RECEIPT_BADGE[receipt.status]),
    },
  ];

  return { suppliers, priceRequests, orders, receipts };
}
