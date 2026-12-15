/**
 * Hébergement gratuit : la 1re requête après une pause prend jusqu'à ~1 min.
 * Au-delà de 5 s sans réponse, on signale « Le serveur démarre… » (pas de timeout court).
 */
const WAKING_DELAY_MS = 5000;

type Listener = (waking: boolean) => void;

const timers = new Map<Request, ReturnType<typeof setTimeout>>();
const slow = new Set<Request>();
const listeners = new Set<Listener>();

function notify() {
  const waking = slow.size > 0;
  listeners.forEach((listener) => {
    listener(waking);
  });
}

export const serverWaking = {
  track: (request: Request) => {
    timers.set(
      request,
      setTimeout(() => {
        slow.add(request);
        notify();
      }, WAKING_DELAY_MS),
    );
  },
  untrack: (request: Request) => {
    clearTimeout(timers.get(request));
    timers.delete(request);
    if (slow.delete(request)) notify();
  },
  isWaking: () => slow.size > 0,
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
