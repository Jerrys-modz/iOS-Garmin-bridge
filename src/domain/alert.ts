import { type WatchMessage } from '@/domain/watchMessage';

/**
 * Turns a `garmin_bridge_alert` event payload into a watch message. Home Assistant fires it with
 * `title`, `message` and optionally `replies: true` to attach the canned replies.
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
  };
}
