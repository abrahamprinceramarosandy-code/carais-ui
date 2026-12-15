import type { components, paths } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type QuoteStatus = Schemas['QuoteStatus'];
export type QuoteListItem = Schemas['QuoteListItemDto'];
export type Quote = Schemas['QuoteDetailDto'];
export type QuoteLine = Schemas['DocumentLineDto'];
export type DocumentActivity = Schemas['ActivityDto'];
export type CreateQuoteInput = Schemas['CreateQuoteDto'];
export type UpdateQuoteInput = Schemas['UpdateQuoteDto'];
export type DocumentLineInput = Schemas['DocumentLineInputDto'];
export type DiscountType = Schemas['DiscountType'];
export type QuoteListQuery = NonNullable<paths['/api/v1/quotes']['get']['parameters']['query']>;
/** Nombre de devis par statut (et `all`), selon les autres filtres de la liste. */
export type QuoteListCounts =
  paths['/api/v1/quotes']['get']['responses'][200]['content']['application/json']['counts'];

export type SalesOrder = Schemas['SalesOrderDetailDto'];
export type SalesOrderLine = Schemas['SalesOrderLineDto'];
export type SalesOrderStatus = Schemas['SalesOrderStatus'];
export type SalesOrderListItem = Schemas['SalesOrderListItemDto'];
export type CreateSalesOrderInput = Schemas['CreateSalesOrderDto'];
export type UpdateSalesOrderInput = Schemas['UpdateSalesOrderDto'];
export type SalesOrderListQuery = NonNullable<paths['/api/v1/sales-orders']['get']['parameters']['query']>;

export type DeliveryNote = Schemas['DeliveryNoteDetailDto'];
export type DeliveryNoteLine = Schemas['DeliveryNoteLineDto'];
export type DeliveryNoteStatus = Schemas['DeliveryNoteStatus'];
export type DeliveryNoteListItem = Schemas['DeliveryNoteListItemDto'];
export type CreateDeliveryNoteInput = Schemas['CreateDeliveryNoteDto'];
export type UpdateDeliveryNoteInput = Schemas['UpdateDeliveryNoteDto'];
export type DeliveryNoteListQuery = NonNullable<
  paths['/api/v1/delivery-notes']['get']['parameters']['query']
>;

export type Invoice = Schemas['InvoiceDetailDto'];
export type InvoiceStatus = Schemas['InvoiceStatus'];
export type InvoiceListItem = Schemas['InvoiceListRowDto'];
export type InvoiceListTotals = Schemas['InvoiceListTotalsDto'];
export type InvoiceListCounts = Schemas['InvoiceStatusCountsDto'];
export type CreateInvoiceInput = Schemas['CreateInvoiceDto'];
export type UpdateInvoiceInput = Schemas['UpdateInvoiceDto'];
export type InvoiceListQuery = NonNullable<paths['/api/v1/invoices']['get']['parameters']['query']>;

export type Payment = Schemas['InvoicePaymentDto'];
export type PaymentListItem = Schemas['PaymentListItemDto'];
export type PaymentMethod = Schemas['PaymentMethod'];
export type CreatePaymentInput = Schemas['CreatePaymentDto'];
export type PaymentListQuery = NonNullable<paths['/api/v1/payments']['get']['parameters']['query']>;

/** Client proposé dans le sélecteur de l'éditeur (liste paginée de GET /customers). */
export type CustomerOption = Schemas['CustomerListItemDto'];
export type CreateCustomerInput = Schemas['CreateCustomerDto'];
export type CustomerType = Schemas['CustomerType'];
export type CustomerDetail = Schemas['CustomerDetailDto'];
/** Produit proposé dans le sélecteur de lignes (prix de vente, stock, unité, TVA). */
export type ProductOption = Schemas['ProductDto'];
