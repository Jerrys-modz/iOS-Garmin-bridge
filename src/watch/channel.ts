import { type WatchMessage } from '@/domain/watchMessage';

/**
 * Two-way link to the Connect IQ watch app. The real implementation is a native module around
 * Garmin's Connect IQ iOS SDK (docs/native-module.md); until it exists the app uses
 * `unavailableChannel`, so every screen still works without a watch.
 */
export interface WatchChannel {
  readonly available: boolean;
  send(message: WatchMessage): Promise<void>;
  /** Returns an unsubscribe function. */
  onMessage(listener: (message: WatchMessage) => void): () => void;
}

export const unavailableChannel: WatchChannel = {
  available: false,
  async send() {
    throw new Error('The watch link is not built yet');
  },
  onMessage() {
    return () => {};
  },
};

let current: WatchChannel = unavailableChannel;

export function getWatchChannel(): WatchChannel {
  return current;
}

/** The native module registers itself here once it exists. */
export function setWatchChannel(channel: WatchChannel): void {
  current = channel;
}
