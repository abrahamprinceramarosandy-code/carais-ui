import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { endSession } from './session';
import { onUnauthorized } from './session-events';

/** Une 401 sur une route métier = session expirée : retour à la connexion (page demandée gardée). */
export function SessionWatcher() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      onUnauthorized(() => {
        endSession(queryClient, 'expired');
      }),
    [queryClient],
  );

  return null;
}
