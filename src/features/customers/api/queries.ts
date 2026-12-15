import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { customerKeys } from './keys';
import type { CustomerListQuery, CustomerTimelineQuery } from './types';

/** Une page de liste : utilisée par l'écran et par l'export CSV (toutes les pages). */
export const fetchCustomers = (query: CustomerListQuery, signal?: AbortSignal) =>
  unwrap(api.GET('/api/v1/customers', { params: { query }, signal }));

export function useCustomers(query: CustomerListQuery) {
  return useQuery({
    queryKey: customerKeys.list(query),
    queryFn: ({ signal }) => fetchCustomers(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/customers/{id}', { params: { path: { id } }, signal })),
  });
}

/**
 * Historique du client (devis, commandes, BL, factures, paiements, relances, appels, notes, promesses), plus récent
 * d'abord. Invalidé par la racine « customers » depuis les ventes et le recouvrement.
 */
export function useCustomerTimeline(customerId: string, query: CustomerTimelineQuery, enabled: boolean) {
  return useQuery({
    queryKey: customerKeys.timeline(customerId, query),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/customers/{id}/timeline', {
          params: { path: { id: customerId }, query },
          signal,
        }),
      ),
    enabled,
    placeholderData: keepPreviousData,
    // Les documents changent ailleurs (Ventes, À encaisser) : relu à l'ouverture de l'onglet
    staleTime: 0,
  });
}
