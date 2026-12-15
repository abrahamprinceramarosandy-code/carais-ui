import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, unwrap } from '@/shared/api/errors';
import type { AuthUser, Session, SessionEndReason } from './types';

export const sessionKey = ['session'] as const;

async function fetchSession(signal: AbortSignal): Promise<Session> {
  try {
    const user = await unwrap(api.GET('/api/v1/auth/me', { signal }));
    return { user };
  } catch (error) {
    // 401 = pas connecté : c'est un état normal, pas une erreur
    if (error instanceof ApiError && error.status === 401) return { user: null, reason: null };
    throw error;
  }
}

export const sessionQuery = queryOptions({
  queryKey: sessionKey,
  queryFn: ({ signal }) => fetchSession(signal),
  staleTime: Infinity,
});

/** GET /auth/me : seule source pour le rôle, l'entreprise et currencyDecimals. */
export function useSession() {
  return useQuery(sessionQuery);
}

/** Utilisateur connecté (à utiliser sous RequireAuth, où il est garanti). */
export function useCurrentUser(): AuthUser {
  const { data } = useSession();
  if (!data?.user) throw new Error('useCurrentUser doit être utilisé sous RequireAuth');
  return data.user;
}

export function setSessionUser(queryClient: QueryClient, user: AuthUser) {
  const session: Session = { user };
  queryClient.setQueryData(sessionQuery.queryKey, session);
}

/** Termine la session côté front : vide le cache des données métier. */
export function endSession(queryClient: QueryClient, reason: SessionEndReason) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
  const session: Session = { user: null, reason };
  queryClient.setQueryData(sessionQuery.queryKey, session);
}
