import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { type CustomerListState, parseListParams, serializeListParams, toApiQuery } from './list-params';

/** Tout changement de filtre ramène à la page 1. */
export function useCustomerListParams() {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parseListParams(params), [params]);
  const query = useMemo(() => toApiQuery(state), [state]);

  const update = useCallback(
    (patch: Partial<CustomerListState>, options: { replace?: boolean } = {}) => {
      setParams(
        (previous) => {
          const current = parseListParams(previous);
          const next = { ...current, page: 1, ...patch };
          return serializeListParams(next);
        },
        { replace: options.replace ?? false },
      );
    },
    [setParams],
  );

  return { state, query, update };
}
