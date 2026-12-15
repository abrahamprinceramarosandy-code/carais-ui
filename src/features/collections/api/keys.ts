import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { CollectionCustomerQuery, OverdueInvoiceQuery } from './types';

export const collectionKeys = {
  all: QUERY_ROOTS.collections,
  summary: () => [...collectionKeys.all, 'summary'] as const,
  agenda: (date: string) => [...collectionKeys.all, 'agenda', date] as const,
  customerLists: () => [...collectionKeys.all, 'customers'] as const,
  customerList: (query: CollectionCustomerQuery) => [...collectionKeys.customerLists(), query] as const,
  overdueInvoices: (query: OverdueInvoiceQuery) =>
    [...collectionKeys.all, 'overdue-invoices', query] as const,
  invoiceCounts: (query: OverdueInvoiceQuery) => [...collectionKeys.all, 'invoice-counts', query] as const,
  customer: (id: string) => [...collectionKeys.all, 'customer', id] as const,
  openInvoices: (customerId: string) => [...collectionKeys.customer(customerId), 'invoices'] as const,
  actions: (customerId: string, page: number) =>
    [...collectionKeys.customer(customerId), 'actions', page] as const,
  promises: (customerId: string) => [...collectionKeys.customer(customerId), 'promises'] as const,
  reminder: (invoiceId: string, templateId: string) =>
    [...collectionKeys.all, 'reminder', invoiceId, templateId] as const,
};
