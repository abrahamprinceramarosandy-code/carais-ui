import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrapEmpty } from '@/shared/api/errors';
import { endSession } from './session';
import type { SessionEndReason } from './types';

/**
 * Ferme la session côté API puis côté front, même si l'appel échoue (réseau coupé) :
 * on doit toujours pouvoir se déconnecter. `networkMode: 'always'` : hors connexion, TanStack Query mettrait la
 * mutation en pause et la déconnexion (manuelle ou après inactivité) n'aboutirait jamais.
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (reason: Extract<SessionEndReason, 'logout' | 'idle'>) => {
      await unwrapEmpty(api.POST('/api/v1/auth/logout'));
      return reason;
    },
    onSettled: (_data, _error, reason) => {
      endSession(queryClient, reason);
    },
  });
}
