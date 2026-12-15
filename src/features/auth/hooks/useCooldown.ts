import { useEffect, useState } from 'react';

/**
 * Compte à rebours avant de pouvoir redemander un code (évite les 429 de l'API).
 * Démarre immédiatement : un code vient d'être envoyé quand l'écran s'affiche.
 */
export function useCooldown(seconds: number) {
  const [until, setUntil] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [remaining]);

  const restart = () => {
    const start = Date.now();
    setNow(start);
    setUntil(start + seconds * 1000);
  };

  return { remaining, restart };
}
