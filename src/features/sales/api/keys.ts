import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type {
  DeliveryNoteListQuery,
  InvoiceListQuery,
  PaymentListQuery,
  QuoteListQuery,
  SalesOrderListQuery,
} from './types';

/** Type de document dont on garde le PDF en cache (version = updatedAt : un document modifié a un autre PDF). */
export type PdfDocument = 'quote' | 'salesOrder' | 'deliveryNote' | 'invoice';

export const salesKeys = {
  all: QUERY_ROOTS.sales,
  quotes: () => [...salesKeys.all, 'quotes'] as const,
  quoteLists: () => [...salesKeys.quotes(), 'list'] as const,
  quoteList: (query: QuoteListQuery) => [...salesKeys.quoteLists(), query] as const,
  quote: (id: string) => [...salesKeys.quotes(), 'detail', id] as const,
  orders: () => [...salesKeys.all, 'orders'] as const,
  orderLists: () => [...salesKeys.orders(), 'list'] as const,
  orderList: (query: SalesOrderListQuery) => [...salesKeys.orderLists(), query] as const,
  order: (id: string) => [...salesKeys.orders(), 'detail', id] as const,
  deliveryNotes: () => [...salesKeys.all, 'delivery-notes'] as const,
  deliveryNoteLists: () => [...salesKeys.deliveryNotes(), 'list'] as const,
  deliveryNoteList: (query: DeliveryNoteListQuery) => [...salesKeys.deliveryNoteLists(), query] as const,
  deliveryNote: (id: string) => [...salesKeys.deliveryNotes(), 'detail', id] as const,
  invoices: () => [...salesKeys.all, 'invoices'] as const,
  invoiceLists: () => [...salesKeys.invoices(), 'list'] as const,
  invoiceList: (query: InvoiceListQuery) => [...salesKeys.invoiceLists(), query] as const,
  invoice: (id: string) => [...salesKeys.invoices(), 'detail', id] as const,
  payments: () => [...salesKeys.all, 'payments'] as const,
  paymentList: (query: PaymentListQuery) => [...salesKeys.payments(), 'list', query] as const,
  pdf: (type: PdfDocument, id: string, version: string) =>
    [...salesKeys.all, 'pdf', type, id, version] as const,
  customerOptionLists: () => [...salesKeys.all, 'customer-options'] as const,
  customerOptions: (q: string) => [...salesKeys.customerOptionLists(), q] as const,
  customer: (id: string) => [...salesKeys.all, 'customer', id] as const,
  product: (id: string) => [...salesKeys.all, 'product', id] as const,
  /** Taux de TVA par défaut de l'entreprise (aperçu des lignes sans taux). */
};
