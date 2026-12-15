import { useState } from 'react';

type LockState = 'idle' | 'locked' | 'running';

/**
 * Pas de double soumission hors formulaire React Hook Form : TanStack Query ne rend `isPending` qu'au tick suivant,
 * un 2e clic peut partir entre-temps. `lock()` bloque dès le clic, jusqu'à la fin de la requête qui suit.
 * `release()` libère si aucune requête n'est partie (fenêtre fermée).
 */
export function usePendingLock(pending: boolean) {
  const [state, setState] = useState<LockState>('idle');
  // Ajustement pendant le rendu (pas d'effet) : verrouillé → requête en cours → terminée
  if (state === 'locked' && pending) setState('running');
  if (state === 'running' && !pending) setState('idle');

  return {
    busy: pending || state !== 'idle',
    lock: () => {
      setState('locked');
    },
    release: () => {
      setState('idle');
    },
  };
}
