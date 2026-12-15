/** Canal entre les onglets de l'application ouverts dans le même navigateur. */
export const IDLE_CHANNEL_NAME = 'carais-activite';

/** Délai minimal entre deux annonces d'activité aux autres onglets. */
export const ACTIVITY_BROADCAST_MS = 5_000;

/** Temps laissé aux autres onglets pour signaler leur activité avant de déconnecter. */
export const IDLE_CONFIRM_MS = 400;

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/** Seul contenu échangé : un horodatage d'activité, ou la question « un onglet est-il actif ? ». */
export type IdleMessage = { type: 'activity'; at: number } | { type: 'ping' };

export interface IdleChannel {
  postMessage(message: IdleMessage): void;
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
  removeEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
}

export interface IdleTimerOptions {
  timeoutMs: number;
  onIdle: () => void;
  /** Absent (navigateur sans BroadcastChannel) : chaque onglet compte seul. */
  channel?: IdleChannel | null;
  target?: EventTarget;
  doc?: Document;
}

function isIdleMessage(data: unknown): data is IdleMessage {
  if (typeof data !== 'object' || data === null || !('type' in data)) return false;
  if (data.type === 'ping') return true;
  return data.type === 'activity' && 'at' in data && typeof data.at === 'number' && Number.isFinite(data.at);
}

/**
 * Minuteur d'inactivité partagé entre onglets : la dernière activité est celle de l'onglet le plus récent.
 * Un onglet oublié ne déconnecte donc pas l'onglet où l'utilisateur travaille (POST /auth/logout ferme la session
 * de tous les onglets). Avant de déconnecter, l'onglet demande aux autres leur dernière activité : un message manqué
 * pendant une mise en veille ne suffit pas à déclencher la déconnexion.
 * Renvoie la fonction d'arrêt.
 */
export function startIdleTimer({
  timeoutMs,
  onIdle,
  channel = null,
  target = window,
  doc = document,
}: IdleTimerOptions): () => void {
  let lastActivity = Date.now();
  let lastBroadcast = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const schedule = (delay = lastActivity + timeoutMs - Date.now()) => {
    clearTimeout(timer);
    timer = setTimeout(check, Math.max(0, delay));
  };

  const fireIfIdle = () => {
    if (stopped) return;
    if (Date.now() < lastActivity + timeoutMs) {
      schedule();
      return;
    }
    stopped = true;
    onIdle();
  };

  // Échéance atteinte (ou retour de veille) : dernière vérification auprès des autres onglets
  function check() {
    if (stopped) return;
    if (Date.now() < lastActivity + timeoutMs) {
      schedule();
      return;
    }
    if (!channel) {
      fireIfIdle();
      return;
    }
    channel.postMessage({ type: 'ping' });
    clearTimeout(timer);
    timer = setTimeout(fireIfIdle, IDLE_CONFIRM_MS);
  }

  const record = (at: number) => {
    if (at <= lastActivity) return;
    lastActivity = at;
    if (!stopped) schedule();
  };

  const announce = () => {
    const now = Date.now();
    record(now);
    if (channel && now - lastBroadcast >= ACTIVITY_BROADCAST_MS) {
      lastBroadcast = now;
      channel.postMessage({ type: 'activity', at: now });
    }
  };

  const onMessage = (event: MessageEvent) => {
    const data: unknown = event.data;
    if (!isIdleMessage(data)) return;
    if (data.type === 'ping') channel?.postMessage({ type: 'activity', at: lastActivity });
    else record(data.at);
  };

  // Onglet mis en veille (téléphone) : les minuteurs sont suspendus, on revérifie au retour
  const onVisible = () => {
    if (doc.visibilityState === 'visible') check();
  };

  ACTIVITY_EVENTS.forEach((event) => {
    target.addEventListener(event, announce, { passive: true });
  });
  doc.addEventListener('visibilitychange', onVisible);
  channel?.addEventListener('message', onMessage);
  // Ouvrir un onglet est une activité : les autres onglets repoussent leur échéance
  announce();
  schedule();

  return () => {
    stopped = true;
    clearTimeout(timer);
    ACTIVITY_EVENTS.forEach((event) => {
      target.removeEventListener(event, announce);
    });
    doc.removeEventListener('visibilitychange', onVisible);
    channel?.removeEventListener('message', onMessage);
  };
}
