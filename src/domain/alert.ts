import { type WatchMessage } from '@/domain/watchMessage';

/**
 * Turns a `garmin_bridge_alert` event payload into a watch message. Home Assistant fires it with
 * `title`, `message` and optionally `replies: true` to attach the canned replies, `priority: high`
 * for a long vibration and a lit screen, and `tag` so a newer alert with the same tag replaces the
 * older one in the watch's history.
 */
export function alertFromEvent(data: Record<string, unknown>, replies: string[]): WatchMessage | null {
  const title = typeof data.title === 'string' ? data.title : '';
  const body = typeof data.message === 'string' ? data.message : '';
  if (title === '' && body === '') return null;
  return {
    kind: 'alert',
    title: title || 'Home Assistant',
    body,
    ...(data.replies === true && replies.length > 0 ? { replies } : {}),
    ...(data.priority === 'high' ? { priority: 'high' as const } : {}),
    ...(typeof data.tag === 'string' && data.tag !== '' ? { tag: data.tag } : {}),
  };
}
