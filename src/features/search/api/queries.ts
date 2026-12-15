import { useQueries } from '@tanstack/react-query';
import { QUERY_ROOTS } from '@/shared/api/query-roots';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { SEARCH_GROUPS, type SearchGroupId } from './search-groups';

/** En dessous, la recherche ne part pas (une lettre ramène presque tout). */
export const MIN_SEARCH_LENGTH = 2;

const searchKey = (group: SearchGroupId, q: string) => [...QUERY_ROOTS.search, group, q] as const;

/** Une requête par rubrique visible du rôle : une rubrique lente ou en erreur n'empêche pas les autres. */
export function useGlobalSearch(q: string) {
  const { role } = useCurrentUser();
  const groups = SEARCH_GROUPS.filter((group) => can(role, group.permission));
  const enabled = q.length >= MIN_SEARCH_LENGTH;
  const queries = useQueries({
    queries: groups.map((group) => ({
      queryKey: searchKey(group.id, q),
      queryFn: ({ signal }: { signal: AbortSignal }) => group.search(q, signal),
      enabled,
    })),
  });
  return groups.flatMap((group, index) => {
    const query = queries[index];
    return query ? [{ group, query }] : [];
  });
}

export type GroupSearch = ReturnType<typeof useGlobalSearch>[number];
