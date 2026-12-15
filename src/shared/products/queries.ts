import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { components } from '@/shared/api/schema';

export type PickableProduct = components['schemas']['ProductDto'];

const PICKER_SIZE = 8;

/** Sous la racine du stock : rechargée après toute écriture sur les produits, création rapide comprise. */
const pickerKey = (q: string) => [...QUERY_ROOTS.stock, 'picker', q] as const;

/** Produits actifs pour une ligne de document (recherche nom, référence, code-barres). */
export function useProductPickerOptions(q: string) {
  return useQuery({
    queryKey: pickerKey(q),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/products', {
          params: {
            query: {
              page: 1,
              pageSize: PICKER_SIZE,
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
