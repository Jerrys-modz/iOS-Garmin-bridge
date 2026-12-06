import { type WatchMessage } from '@/domain/watchMessage';

export interface WatchStatus {
  /** False while the native module is missing (Expo Go, web, tests). */
  available: boolean;
  /** Name of the selected watch, if one was chosen. */
  device: string | null;
  connected: boolean;
}

/** Two-way link to the Connect IQ watch app. */
export interface WatchChannel {
  getStatus(): Promise<WatchStatus>;
  /** Opens Garmin Connect Mobile to pick a watch; the answer arrives as a URL (`handleOpenURL`). */
  selectDevice(): void;
  /** Returns true when the URL was a device selection response. */
  handleOpenURL(url: string): Promise<boolean>;
  send(message: WatchMessage): Promise<void>;
  /** Returns an unsubscribe function. */
  onMessage(listener: (message: WatchMessage) => void): () => void;
  onStatus(listener: (status: WatchStatus) => void): () => void;
}

export const unavailableChannel: WatchChannel = {
  async getStatus() {
    return { available: false, device: null, connected: false };
  },
  selectDevice() {},
  async handleOpenURL() {
    return false;
  },
  async send() {
    throw new Error('The watch link needs a development build with the Connect IQ module');
  },
  onMessage() {
    return () => {};
  },
  onStatus() {
    return () => {};
  },
};
