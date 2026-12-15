import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { UNPAID_INVOICE_STATUSES } from '@/shared/ui/status/sales-status';
import { collectionKeys } from './keys';
import type { CollectionCustomerQuery, OpenInvoice, OverdueInvoiceQuery } from './types';

/** Total dû, en retard, ancienneté, promesses (calculés par l'API). */
export function useCollectionSummary() {
  return useQuery({
    queryKey: collectionKeys.summary(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/collection/summary', { signal })),
  });
}

/** Ce qui est à faire jusqu'à `date` : rappels prévus, promesses attendues ou non tenues. */
export function useCollectionAgenda(date: string) {
  return useQuery({
    queryKey: collectionKeys.agenda(date),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/collection/agenda', { params: { query: { date, page: 1, pageSize: 20 } }, signal }),
      ),
  });
}

/** Une page de liste : utilisée par les écrans et par l'export CSV (toutes les pages). */
export const fetchCollectionCustomers = (query: CollectionCustomerQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/collection/customers', { params: { query }, signal }));
export const fetchOverdueInvoices = (query: OverdueInvoiceQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/invoices', { params: { query }, signal }));

/** Clients qui doivent de l'argent (le commercial ne voit que les siens : filtré par l'API). */
export function useCollectionCustomers(query: CollectionCustomerQuery, enabled = true) {
  return useQuery({
    enabled,
    queryKey: collectionKeys.customerList(query),
    queryFn: ({ signal }) => fetchCollectionCustomers(query, signal),
    placeholderData: keepPreviousData,
  });
}

/** Factures en retard, avec leur suivi (`collection` : dernière action, prochaine action, relances). */
export function useOverdueInvoices(query: OverdueInvoiceQuery, enabled = true) {
  return useQuery({
    enabled,
    queryKey: collectionKeys.overdueInvoices(query),
    queryFn: ({ signal }) => fetchOverdueInvoices(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCollectionCustomer(id: string) {
  return useQuery({
    queryKey: collectionKeys.customer(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/customers/{id}', { params: { path: { id } }, signal })),
  });
}

/**
 * Nombre de factures par pastille (en retard, à venir, impayées), selon la recherche et le commercial : une page
 * d'une ligne suffit, les compteurs de l'API ne dépendent pas du filtre d'état.
 */
export function useInvoiceCounts(filters: Pick<OverdueInvoiceQuery, 'q' | 'salesRepId'>) {
  const query: OverdueInvoiceQuery = { page: 1, pageSize: 1, ...filters };
  return useQuery({
    queryKey: collectionKeys.invoiceCounts(query),
    queryFn: async ({ signal }) => (await fetchOverdueInvoices(query, signal)).counts,
    placeholderData: keepPreviousData,
  });
}

/** Plus en retard d'abord, puis échéance la plus proche. */
const byUrgency = (a: OpenInvoice, b: OpenInvoice) =>
  b.daysOverdue - a.daysOverdue || a.dueDate.localeCompare(b.dueDate);

/** Factures à encaisser d'un client : émises et payées en partie (un client a rarement plus de 50 factures ouvertes). */
export function useOpenInvoices(customerId: string) {
  return useQuery({
    queryKey: collectionKeys.openInvoices(customerId),
    queryFn: async ({ signal }) => {
      const { items } = await unwrap(
        api.GET('/api/v1/invoices', {
          params: { query: { customerId, status: [...UNPAID_INVOICE_STATUSES], page: 1, pageSize: 50 } },
          signal,
        }),
      );
      return [...items].sort(byUrgency);
    },
  });
}

/** Message de relance rempli par l'API (modèle suggéré selon le retard, ou modèle choisi). */
export function useReminderPreview(invoiceId: string | null, templateId: string) {
  return useQuery({
    queryKey: collectionKeys.reminder(invoiceId ?? '', templateId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/invoices/{id}/reminder', {
          params: { path: { id: invoiceId ?? '' }, query: templateId ? { templateId } : {} },
          signal,
        }),
      ),
    enabled: invoiceId !== null,
    // Un message prérempli ne change pas pendant la saisie
    staleTime: Infinity,
  });
}

/** Historique de recouvrement d'un client : appels, relances, promesses, notes (paginé). */
export function useCollectionActions(customerId: string, page: number) {
  return useQuery({
    queryKey: collectionKeys.actions(customerId, page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/customers/{id}/collection-actions', {
          params: { path: { id: customerId }, query: { page, pageSize: 10 } },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCustomerPromises(customerId: string) {
  return useQuery({
    queryKey: collectionKeys.promises(customerId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/payment-promises', {
          params: { query: { customerId, page: 1, pageSize: 10 } },
          signal,
        }),
      ),
  });
}
