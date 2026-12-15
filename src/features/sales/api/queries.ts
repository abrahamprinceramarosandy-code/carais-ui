import { keepPreviousData, queryOptions, useQueries, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { type CompanySettings, useCompanySettings } from '@/shared/reference/queries';
import { salesKeys } from './keys';
import type {
  DeliveryNoteListQuery,
  InvoiceListQuery,
  PaymentListQuery,
  QuoteListQuery,
  SalesOrderListQuery,
} from './types';

const OPTION_COUNT = 8;

/** Une page de liste : utilisée par les écrans et par l'export CSV (toutes les pages). */
export const fetchQuotes = (query: QuoteListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/quotes', { params: { query }, signal }));
export const fetchSalesOrders = (query: SalesOrderListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/sales-orders', { params: { query }, signal }));
export const fetchDeliveryNotes = (query: DeliveryNoteListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/delivery-notes', { params: { query }, signal }));
export const fetchInvoices = (query: InvoiceListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/invoices', { params: { query }, signal }));
export const fetchPayments = (query: PaymentListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/payments', { params: { query }, signal }));

export function useQuotes(query: QuoteListQuery) {
  return useQuery({
    queryKey: salesKeys.quoteList(query),
    queryFn: ({ signal }) => fetchQuotes(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useQuote(id: string) {
  return useQuery({
    queryKey: salesKeys.quote(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/quotes/{id}', { params: { path: { id } }, signal })),
  });
}

export function useSalesOrders(query: SalesOrderListQuery) {
  return useQuery({
    queryKey: salesKeys.orderList(query),
    queryFn: ({ signal }) => fetchSalesOrders(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useSalesOrder(id: string) {
  return useQuery({
    queryKey: salesKeys.order(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/sales-orders/{id}', { params: { path: { id } }, signal })),
  });
}

export function useDeliveryNotes(query: DeliveryNoteListQuery) {
  return useQuery({
    queryKey: salesKeys.deliveryNoteList(query),
    queryFn: ({ signal }) => fetchDeliveryNotes(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useDeliveryNote(id: string) {
  return useQuery({
    queryKey: salesKeys.deliveryNote(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/delivery-notes/{id}', { params: { path: { id } }, signal })),
  });
}

/** Factures avec `totals` : total et reste dû de toute la sélection (brouillons et annulées exclus). */
export function useInvoices(query: InvoiceListQuery, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: salesKeys.invoiceList(query),
    queryFn: ({ signal }) => fetchInvoices(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: salesKeys.invoice(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/invoices/{id}', { params: { path: { id } }, signal })),
  });
}

/** Paiements avec `totalAmount` : paiements non annulés de toute la sélection. */
export function usePayments(query: PaymentListQuery) {
  return useQuery({
    queryKey: salesKeys.paymentList(query),
    queryFn: ({ signal }) => fetchPayments(query, signal),
    placeholderData: keepPreviousData,
  });
}

/** Clients actifs pour le sélecteur (recherche nom, téléphone, NIF). */
export function useCustomerOptions(q: string) {
  return useQuery({
    queryKey: salesKeys.customerOptions(q),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/customers', {
          params: {
            query: {
              page: 1,
              pageSize: OPTION_COUNT,
              isActive: true,
              sort: 'name',
              order: 'asc',
              ...(q ? { q } : {}),
            },
          },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** Fiche d'un client pour l'éditeur (aussi lue à la demande : doublon choisi après un 409). */
export function customerOptionQuery(id: string) {
  return queryOptions({
    queryKey: salesKeys.customer(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/customers/{id}', { params: { path: { id } }, signal })),
  });
}

/** Client choisi (lien « Nouveau devis » depuis la fiche client, ou devis en modification). */
export function useCustomerOption(id: string | null) {
  return useQuery({ ...customerOptionQuery(id ?? ''), enabled: id !== null && id !== '' });
}

/** Produits des lignes d'un devis existant : stock disponible affiché à côté de chaque ligne. */
export function useProductsByIds(ids: readonly string[]) {
  return useQueries({
    queries: [...new Set(ids)].map((id) => ({
      queryKey: salesKeys.product(id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        unwrap(api.GET('/api/v1/products/{id}', { params: { path: { id } }, signal })),
      staleTime: 60_000,
    })),
  });
}

/**
 * Taux de TVA par défaut de l'entreprise (GET /company), pour l'aperçu des lignes sans taux propre.
 * Facultatif : si la route est refusée au rôle, l'aperçu de TVA attend l'enregistrement.
 */
export function useCompanyVatRate(enabled: boolean) {
  return useCompanySettings(selectVatRate, enabled);
}

const selectVatRate = (company: CompanySettings) => company.vatRate;
const selectPaymentMethods = (company: CompanySettings) => company.acceptedPaymentMethods;

/** Moyens de paiement acceptés par l'entreprise (Paramètres > Factures) ; absent si la route est refusée au rôle. */
export function useAcceptedPaymentMethods() {
  return useCompanySettings(selectPaymentMethods);
}
