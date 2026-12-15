import { useEffect, useEffectEvent } from 'react';
import { IDLE_CHANNEL_NAME, startIdleTimer } from './idle-timer';

/** Cahier §5.2 : déconnexion automatique après 30 minutes d'inactivité, pour tous les comptes. */
export const IDLE_TIMEOUT_MINUTES = 30;

/**
 * Déconnexion après inactivité. Le minuteur repart à chaque interaction de l'utilisateur, dans n'importe quel
 * onglet de l'application (voir `startIdleTimer`).
 */
export function useIdleLogout(timeoutMinutes: number | null | undefined, onIdle: () => void) {
  const handleIdle = useEffectEvent(onIdle);

  useEffect(() => {
    if (timeoutMinutes == null || timeoutMinutes <= 0) return;
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(IDLE_CHANNEL_NAME);
    const stop = startIdleTimer({
      timeoutMs: timeoutMinutes * 60_000,
      onIdle: () => {
        handleIdle();
      },
      channel,
    });
    return () => {
      stop();
      channel?.close();
    };
  }, [timeoutMinutes]);
}
