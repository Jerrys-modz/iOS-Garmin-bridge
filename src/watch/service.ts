import { alertFromEvent } from '@/domain/alert';
import { ALERT_EVENT, type BridgeConfig } from '@/domain/config';
import { replyForId, replyShortcutUrl } from '@/domain/reply';
import { runScript, type HaCredentials } from '@/ha/client';
import { subscribeToEvent, type EventData } from '@/ha/events';
import { type WatchChannel } from '@/watch/channel';

export interface ServiceDeps {
  channel: WatchChannel;
  creds: HaCredentials;
  config: BridgeConfig;
  openUrl: (url: string) => Promise<unknown>;
  subscribe?: typeof subscribeToEvent;
  run?: typeof runScript;
}

/**
 * Home Assistant events go to the watch; the watch's replies and script taps come back.
 * Returns a function that stops both directions.
 */
export function startWatchService(deps: ServiceDeps): () => void {
  const { channel, creds, config } = deps;
  const subscribe = deps.subscribe ?? subscribeToEvent;
  const run = deps.run ?? runScript;

  const stopEvents = subscribe(creds, ALERT_EVENT, (data: EventData) => {
    const message = alertFromEvent(data, config.replies);
    if (message) void channel.send(message).catch(() => {});
  });

  const stopMessages = channel.onMessage((message) => {
    if (message.kind === 'script') {
      // Only scripts the person listed can be run from the watch.
      if (config.scripts.includes(message.entityId)) void run(creds, message.entityId).catch(() => {});
    } else if (message.kind === 'reply' && config.replyShortcut !== '') {
      const text = replyForId(config.replies, message.id);
      if (text) void deps.openUrl(replyShortcutUrl(config.replyShortcut, text)).catch(() => {});
    }
  });

  return () => {
    stopEvents();
    stopMessages();
  };
}
