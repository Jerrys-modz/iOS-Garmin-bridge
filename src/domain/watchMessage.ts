/**
 * Messages exchanged with the Connect IQ watch app. Keys are short because the
 * Connect IQ message channel is size limited. The watch app must use the same keys.
 */
export type WatchMessage =
  | { kind: 'alert'; title: string; body: string; replies?: string[]; priority?: AlertPriority; tag?: string }
  | { kind: 'reply'; id: string }
  | { kind: 'script'; entityId: string };

/** `high` vibrates longer and lights the screen on the watch. */
export type AlertPriority = 'normal' | 'high';

export const MAX_TITLE = 24;
export const MAX_TAG = 16;
export const MAX_BODY = 120;
export const MAX_REPLY = 20;

export type WireMessage = Record<string, string>;

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function encodeWatchMessage(message: WatchMessage): WireMessage {
  switch (message.kind) {
    case 'alert':
      return {
        t: 'alert',
        title: truncate(message.title, MAX_TITLE),
        body: truncate(message.body, MAX_BODY),
        ...(message.replies?.length ? { r: message.replies.map((x) => truncate(x.replaceAll('|', ' '), MAX_REPLY)).join('|') } : {}),
        ...(message.priority === 'high' ? { p: 'h' } : {}),
        ...(message.tag ? { g: truncate(message.tag, MAX_TAG) } : {}),
      };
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
      if (typeof m.title !== 'string' || typeof m.body !== 'string') return null;
      return {
        kind: 'alert',
        title: m.title,
        body: m.body,
        ...(typeof m.r === 'string' && m.r !== '' ? { replies: m.r.split('|') } : {}),
        ...(m.p === 'h' ? { priority: 'high' as const } : {}),
        ...(typeof m.g === 'string' && m.g !== '' ? { tag: m.g } : {}),
      };
    case 'reply':
      return typeof m.id === 'string' ? { kind: 'reply', id: m.id } : null;
    case 'script':
      return typeof m.entity === 'string' ? { kind: 'script', entityId: m.entity } : null;
    default:
      return null;
  }
}
