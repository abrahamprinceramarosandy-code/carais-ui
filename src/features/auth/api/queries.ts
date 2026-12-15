import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { authKeys } from './keys';

/** 404 si le lien a expiré ou a déjà servi. Sans jeton (lien tronqué), aucun appel. */
export function useInvitation(token: string) {
  return useQuery({
    queryKey: authKeys.invitation(token),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/auth/invitations/{token}', { params: { path: { token } }, signal })),
    staleTime: Infinity,
    enabled: token !== '',
  });
}
