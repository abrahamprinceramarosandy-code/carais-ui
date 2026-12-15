import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Copie un texte dans le presse-papiers. `copied` reste vrai 2 s (retour visuel « Copié »).
 * Renvoie false si le navigateur refuse (contexte non sécurisé, permission refusée).
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        return false;
      }
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setCopied(false);
      }, resetMs);
      return true;
    },
    [resetMs],
  );

  return { copy, copied };
}
