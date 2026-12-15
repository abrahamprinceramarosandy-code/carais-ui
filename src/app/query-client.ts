import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/errors';

const isClientError = (error: unknown) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false, // réseau mobile : pas de rechargement à chaque retour sur l'onglet
      retry: (failureCount, error) => !isClientError(error) && failureCount < 1,
    },
    mutations: { retry: 0 },
  },
});
