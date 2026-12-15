import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { QUERY_ROOTS } from '@/shared/api/query-roots';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';

/** Une application restée ouverte voit les nouvelles alertes sans recharger la page. */
const REFRESH_MS = 5 * 60_000;

const alertKeys = {
  collection: [...QUERY_ROOTS.alerts, 'collection'] as const,
  stock: [...QUERY_ROOTS.alerts, 'stock'] as const,
  overCredit: [...QUERY_ROOTS.alerts, 'over-credit'] as const,
};

/** Sources de la cloche selon le rôle : synthèse du recouvrement, compteurs du stock, clients au-delà du plafond. */
export function useAlertSources() {
  const { role } = useCurrentUser();

  const collection = useQuery({
    queryKey: alertKeys.collection,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/collection/summary', { signal })),
    enabled: can(role, 'collections.view'),
    refetchInterval: REFRESH_MS,
  });
  const stock = useQuery({
    queryKey: alertKeys.stock,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/products/summary', { signal })),
    enabled: can(role, 'stock.view'),
    refetchInterval: REFRESH_MS,
  });
  const overCredit = useQuery({
    queryKey: alertKeys.overCredit,
    queryFn: async ({ signal }) => {
      const page = await unwrap(
        api.GET('/api/v1/customers', {
          params: { query: { creditStatus: 'OVER', isActive: true, page: 1, pageSize: 1 } },
          signal,
        }),
      );
      return page.total;
    },
    enabled: can(role, 'customers.view'),
    refetchInterval: REFRESH_MS,
  });

  return { collection, stock, overCredit };
}
