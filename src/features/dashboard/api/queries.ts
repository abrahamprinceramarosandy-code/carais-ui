import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import type { DateRange } from '../lib/period';
import { dashboardKeys } from './keys';

/** Nombre de lignes des tops, alertes et listes courtes de l'accueil. */
export const SHORT_LIST = 5;

/**
 * Chiffres clés de la période. Sections à null selon le rôle : ventes (pas le magasinier), marge (administrateur),
 * stock et achats (pas le commercial) ; le commercial ne voit que ses ventes.
 */
export function useDashboard(range: DateRange) {
  return useQuery({
    queryKey: dashboardKeys.summary(range),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/dashboard', { params: { query: range }, signal })),
    placeholderData: keepPreviousData,
  });
}

/** Chiffre d'affaires HT par mois (24 mois : l'année et la précédente pour comparer). */
export function useSalesChart(range: DateRange, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.chart(range),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/dashboard/sales-chart', {
          params: { query: { ...range, granularity: 'month' } },
          signal,
        }),
      ),
    enabled,
  });
}

export function useTopCustomers(range: DateRange, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.topCustomers(range),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/dashboard/top-customers', {
          params: { query: { ...range, limit: SHORT_LIST } },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useTopProducts(range: DateRange, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.topProducts(range),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/dashboard/top-products', {
          params: { query: { ...range, limit: SHORT_LIST, sort: 'revenue' } },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Ventes par commercial (administrateur et gestionnaire). */
export function useSalesReps(range: DateRange, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.salesReps(range),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/dashboard/sales-reps', { params: { query: range }, signal })),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Produits en rupture ou sous le seuil, ruptures d'abord, avec les quantités en commande. */
export function useStockAlerts(enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.stockAlerts(),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/dashboard/stock-alerts', { params: { query: { limit: SHORT_LIST } }, signal })),
    enabled,
  });
}

/** Factures en retard et promesses non tenues (bloc Alertes). */
export function useCollectionSummary(enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.collectionSummary(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/collection/summary', { signal })),
    enabled,
  });
}

/** Relances prévues, paiements promis et promesses non tenues du jour (« À faire aujourd'hui »). */
export function useAgenda(date: string, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.agenda(date),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/collection/agenda', {
          params: { query: { date, page: 1, pageSize: SHORT_LIST } },
          signal,
        }),
      ),
    enabled,
  });
}

/** Produits dormants (alerte de l'accueil). */
export function useDormantProducts(enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.dormantProducts(),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/products', {
          params: { query: { dormant: true, page: 1, pageSize: SHORT_LIST } },
          signal,
        }),
      ),
    enabled,
  });
}

/** Devis acceptés, prêts à transformer en commande. */
export function useAcceptedQuotes(enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.acceptedQuotes(),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/quotes', {
          params: { query: { status: 'ACCEPTED', page: 1, pageSize: 3 } },
          signal,
        }),
      ),
    enabled,
  });
}
