/**
 * Bus minimal entre le client API (hors React) et la session (React) :
 * une 401 sur une route protégée déclenche la déconnexion locale.
 */
type Listener = () => void;

const listeners = new Set<Listener>();

export function onUnauthorized(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitUnauthorized() {
  listeners.forEach((listener) => {
    listener();
  });
}
