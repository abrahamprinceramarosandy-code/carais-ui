import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { DateRange } from '../lib/period';

export const dashboardKeys = {
  all: QUERY_ROOTS.dashboard,
  summary: (range: DateRange) => [...dashboardKeys.all, 'summary', range] as const,
  chart: (range: DateRange) => [...dashboardKeys.all, 'chart', range] as const,
  topCustomers: (range: DateRange) => [...dashboardKeys.all, 'top-customers', range] as const,
  topProducts: (range: DateRange) => [...dashboardKeys.all, 'top-products', range] as const,
  salesReps: (range: DateRange) => [...dashboardKeys.all, 'sales-reps', range] as const,
  stockAlerts: () => [...dashboardKeys.all, 'stock-alerts'] as const,
  collectionSummary: () => [...dashboardKeys.all, 'collection-summary'] as const,
  agenda: (date: string) => [...dashboardKeys.all, 'agenda', date] as const,
  dormantProducts: () => [...dashboardKeys.all, 'dormant-products'] as const,
  acceptedQuotes: () => [...dashboardKeys.all, 'accepted-quotes'] as const,
};
