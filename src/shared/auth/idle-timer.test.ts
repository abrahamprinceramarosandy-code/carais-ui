// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACTIVITY_BROADCAST_MS,
  IDLE_CONFIRM_MS,
  type IdleChannel,
  type IdleMessage,
  startIdleTimer,
} from './idle-timer';

const MINUTE = 60_000;
const TIMEOUT = 30 * MINUTE;

/** BroadcastChannel en mémoire : un message va aux autres onglets, jamais à l'émetteur. */
class FakeHub {
  connected = true;
  readonly tabs = new Set<FakeChannel>();

  open() {
    const channel = new FakeChannel(this);
    this.tabs.add(channel);
    return channel;
  }

  deliver(from: FakeChannel, data: unknown) {
    if (!this.connected) return;
    this.tabs.forEach((tab) => {
      if (tab !== from) tab.receive(data);
    });
  }
}

class FakeChannel implements IdleChannel {
  readonly sent: IdleMessage[] = [];
  private readonly hub: FakeHub;
  private readonly listeners = new Set<(event: MessageEvent) => void>();

  constructor(hub: FakeHub) {
    this.hub = hub;
  }

  postMessage(message: IdleMessage) {
    this.sent.push(message);
    this.hub.deliver(this, message);
  }

  postRaw(data: unknown) {
    this.hub.deliver(this, data);
  }

  addEventListener(_type: 'message', listener: (event: MessageEvent) => void) {
    this.listeners.add(listener);
  }

  removeEventListener(_type: 'message', listener: (event: MessageEvent) => void) {
    this.listeners.delete(listener);
  }

  receive(data: unknown) {
    this.listeners.forEach((listener) => {
      listener(new MessageEvent('message', { data }));
    });
  }
}

const stops: (() => void)[] = [];

/** Un onglet : ses propres événements d'activité, le canal partagé s'il y en a un. */
function openTab(hub: FakeHub | null) {
  const target = new EventTarget();
  const onIdle = vi.fn();
  const channel = hub?.open() ?? null;
  stops.push(startIdleTimer({ timeoutMs: TIMEOUT, onIdle, channel, target }));
  return {
    onIdle,
    channel,
    interact: () => target.dispatchEvent(new Event('pointerdown')),
  };
}

describe('startIdleTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  });

  afterEach(() => {
    stops.splice(0).forEach((stop) => {
      stop();
    });
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('déconnecte après 30 minutes sans activité, pas avant', () => {
    const tab = openTab(null);

    vi.advanceTimersByTime(TIMEOUT - 1);
    expect(tab.onIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(tab.onIdle).toHaveBeenCalledTimes(1);
  });

  it('repousse l’échéance à chaque activité', () => {
    const tab = openTab(null);

    vi.advanceTimersByTime(20 * MINUTE);
    tab.interact();
    vi.advanceTimersByTime(20 * MINUTE);
    expect(tab.onIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10 * MINUTE);
    expect(tab.onIdle).toHaveBeenCalledTimes(1);
  });

  it('un onglet oublié ne déconnecte pas pendant qu’on travaille dans un autre', () => {
    const hub = new FakeHub();
    const forgotten = openTab(hub);
    const active = openTab(hub);

    vi.advanceTimersByTime(20 * MINUTE);
    active.interact();
    vi.advanceTimersByTime(11 * MINUTE + IDLE_CONFIRM_MS);
    expect(forgotten.onIdle).not.toHaveBeenCalled();
    expect(active.onIdle).not.toHaveBeenCalled();

    // Plus personne ne travaille : 30 minutes après la dernière activité, les deux onglets se déconnectent
    vi.advanceTimersByTime(19 * MINUTE + IDLE_CONFIRM_MS);
    expect(forgotten.onIdle).toHaveBeenCalledTimes(1);
    expect(active.onIdle).toHaveBeenCalledTimes(1);
  });

  it('demande aux autres onglets avant de déconnecter (message d’activité manqué)', () => {
    const hub = new FakeHub();
    const asleep = openTab(hub);
    const active = openTab(hub);

    vi.advanceTimersByTime(20 * MINUTE);
    hub.connected = false;
    active.interact();
    hub.connected = true;

    vi.advanceTimersByTime(10 * MINUTE);
    expect(asleep.channel?.sent.at(-1)).toEqual({ type: 'ping' });
    vi.advanceTimersByTime(IDLE_CONFIRM_MS);
    expect(asleep.onIdle).not.toHaveBeenCalled();
  });

  it('espace les annonces d’activité aux autres onglets', () => {
    const hub = new FakeHub();
    const tab = openTab(hub);
    const sentAtOpening = tab.channel?.sent.length ?? 0;

    vi.advanceTimersByTime(ACTIVITY_BROADCAST_MS);
    for (let i = 0; i < 10; i++) {
      tab.interact();
      vi.advanceTimersByTime(100);
    }
    expect((tab.channel?.sent.length ?? 0) - sentAtOpening).toBe(1);
  });

  it('au retour de veille, déconnecte si l’échéance est passée', () => {
    const tab = openTab(null);

    // Minuteurs suspendus pendant la veille : l'heure avance sans qu'ils se déclenchent
    vi.setSystemTime(Date.now() + 31 * MINUTE);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(tab.onIdle).toHaveBeenCalledTimes(1);
  });

  it('ignore les messages mal formés', () => {
    const hub = new FakeHub();
    const tab = openTab(hub);
    const stranger = hub.open();

    stranger.postRaw({ type: 'activity', at: 'demain' });
    stranger.postRaw({ type: 'activity', at: Number.POSITIVE_INFINITY });
    stranger.postRaw('activity');
    stranger.postRaw(null);
    vi.advanceTimersByTime(TIMEOUT + IDLE_CONFIRM_MS);
    expect(tab.onIdle).toHaveBeenCalledTimes(1);
  });

  it('n’agit plus une fois arrêté', () => {
    const tab = openTab(null);
    stops.splice(0).forEach((stop) => {
      stop();
    });

    vi.advanceTimersByTime(TIMEOUT * 2);
    expect(tab.onIdle).not.toHaveBeenCalled();
  });
});
