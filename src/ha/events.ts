import { type HaCredentials } from '@/ha/client';

export interface WebSocketLike {
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send(data: string): void;
  close(): void;
}

export type WebSocketFactory = (url: string) => WebSocketLike;

export interface EventData {
  [key: string]: unknown;
}

export function websocketUrl(baseUrl: string): string {
  return `${baseUrl.replace(/^http/i, 'ws')}/api/websocket`;
}

/**
 * Subscribes to one Home Assistant event type over the websocket API and reconnects with a
 * growing delay when the link drops. Returns a function that stops it.
 * iOS suspends the app in the background, so delivery is best effort.
 */
export function subscribeToEvent(
  creds: HaCredentials,
  eventType: string,
  onEvent: (data: EventData) => void,
  options: { create?: WebSocketFactory; schedule?: (fn: () => void, ms: number) => void; maxDelayMs?: number } = {},
): () => void {
  const create = options.create ?? ((url: string) => new WebSocket(url) as unknown as WebSocketLike);
  const schedule = options.schedule ?? ((fn: () => void, ms: number) => void setTimeout(fn, ms));
  const maxDelay = options.maxDelayMs ?? 60_000;
  let stopped = false;
  let delay = 1_000;
  let socket: WebSocketLike | undefined;

  const connect = () => {
    if (stopped) return;
    const ws = create(websocketUrl(creds.baseUrl));
    socket = ws;
    ws.onmessage = (event) => {
      let msg: { type?: string; event?: { data?: EventData } };
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (msg.type === 'auth_required') {
        ws.send(JSON.stringify({ type: 'auth', access_token: creds.token }));
      } else if (msg.type === 'auth_ok') {
        delay = 1_000;
        ws.send(JSON.stringify({ id: 1, type: 'subscribe_events', event_type: eventType }));
      } else if (msg.type === 'auth_invalid') {
        stopped = true; // a bad token will not fix itself
        ws.close();
      } else if (msg.type === 'event' && msg.event) {
        onEvent(msg.event.data ?? {});
      }
    };
    ws.onclose = () => {
      if (stopped) return;
      const wait = delay;
      delay = Math.min(delay * 2, maxDelay);
      schedule(connect, wait);
    };
    ws.onerror = () => ws.close();
  };

  connect();
  return () => {
    stopped = true;
    socket?.close();
  };
}
