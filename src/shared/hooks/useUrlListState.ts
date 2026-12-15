import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

interface UrlListCodec<S extends { page: number }> {
  parse: (params: URLSearchParams) => S;
  serialize: (state: S) => URLSearchParams;
}

/** État d'une liste stocké dans l'URL. Tout changement de filtre ramène à la page 1. */
export function useUrlListState<S extends { page: number }>({ parse, serialize }: UrlListCodec<S>) {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parse(params), [params, parse]);

  const update = useCallback(
    (patch: Partial<S>, options: { replace?: boolean } = {}) => {
      setParams((previous) => serialize({ ...parse(previous), page: 1, ...patch }), {
        replace: options.replace ?? false,
      });
    },
    [setParams, parse, serialize],
  );

  return { state, update };
}
