/**
 * Messages exchanged with the Connect IQ watch app. Keys are short because the
 * Connect IQ message channel is size limited. The watch app must use the same keys.
 */
export type WatchMessage =
  | { kind: 'alert'; title: string; body: string }
  | { kind: 'reply'; id: string }
  | { kind: 'script'; entityId: string };

export const MAX_TITLE = 24;
export const MAX_BODY = 120;

export type WireMessage = Record<string, string>;

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function encodeWatchMessage(message: WatchMessage): WireMessage {
  switch (message.kind) {
    case 'alert':
      return { t: 'alert', title: truncate(message.title, MAX_TITLE), body: truncate(message.body, MAX_BODY) };
    case 'reply':
      return { t: 'reply', id: message.id };
    case 'script':
      return { t: 'script', entity: message.entityId };
  }
}

export function decodeWatchMessage(raw: unknown): WatchMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as Record<string, unknown>;
  switch (m.t) {
    case 'alert':
      return typeof m.title === 'string' && typeof m.body === 'string' ? { kind: 'alert', title: m.title, body: m.body } : null;
    case 'reply':
      return typeof m.id === 'string' ? { kind: 'reply', id: m.id } : null;
    case 'script':
      return typeof m.entity === 'string' ? { kind: 'script', entityId: m.entity } : null;
    default:
      return null;
  }
}
