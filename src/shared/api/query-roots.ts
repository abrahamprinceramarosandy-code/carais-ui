import type { QueryClient } from '@tanstack/react-query';

/**
 * Première partie des clés de cache de chaque module. Un module rafraîchit les données d'un autre par sa racine,
 * sans importer sa feature.
 */
export const QUERY_ROOTS = {
  auth: ['auth'],
  customers: ['customers'],
  stock: ['stock'],
  sales: ['sales'],
  purchases: ['purchases'],
  collections: ['collections'],
  dashboard: ['dashboard'],
  settings: ['settings'],
  alerts: ['alerts'],
  search: ['search'],
} as const;

/** L'accueil et la cloche résument tous les modules : à rafraîchir après chaque écriture métier. */
export function invalidateSummaries(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.dashboard }),
    queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.alerts }),
  ]);
}
