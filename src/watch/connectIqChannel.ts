import { decodeWatchMessage, encodeWatchMessage, type WatchMessage } from '@/domain/watchMessage';
import { type WatchChannel, type WatchStatus } from '@/watch/channel';

/** What the native module (modules/connectiq) exposes. */
export interface NativeConnectIQ {
  configure(urlScheme: string, appId: string): void;
  showDeviceSelection(): void;
  handleOpenURL(url: string): string | null;
  getStatus(): Promise<{ device: string | null; connected: boolean }>;
  sendMessage(message: Record<string, string>): Promise<void>;
  addListener(event: 'onMessage', listener: (message: Record<string, string>) => void): { remove(): void };
  addListener(event: 'onDeviceStatus', listener: (status: { connected: boolean }) => void): { remove(): void };
}

export function createConnectIqChannel(native: NativeConnectIQ, urlScheme: string, appId: string): WatchChannel {
  native.configure(urlScheme, appId);

  const status = async (): Promise<WatchStatus> => ({ available: true, ...(await native.getStatus()) });

  return {
    getStatus: status,
    selectDevice: () => native.showDeviceSelection(),
    async handleOpenURL(url) {
      return native.handleOpenURL(url) !== null;
    },
    send: (message: WatchMessage) => native.sendMessage(encodeWatchMessage(message)),
    onMessage(listener) {
      const sub = native.addListener('onMessage', (raw) => {
        const message = decodeWatchMessage(raw);
        if (message) listener(message);
      });
      return () => sub.remove();
    },
    onStatus(listener) {
      const sub = native.addListener('onDeviceStatus', () => {
        void status().then(listener);
      });
      return () => sub.remove();
    },
  };
}
