import { useSyncExternalStore } from 'react';
import { serverWaking } from '@/shared/api/server-waking';

/** true quand une requête attend depuis plus de 5 s (serveur gratuit en cours de réveil). */
export function useServerWaking(): boolean {
  return useSyncExternalStore(serverWaking.subscribe, serverWaking.isWaking, () => false);
}
