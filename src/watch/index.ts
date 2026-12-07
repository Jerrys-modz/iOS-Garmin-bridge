import { requireOptionalNativeModule } from 'expo';
import { WATCH_APP_ID } from '@/domain/config';
import { type WatchChannel, unavailableChannel } from '@/watch/channel';
import { createConnectIqChannel, type NativeConnectIQ } from '@/watch/connectIqChannel';

/** Must match one of the `scheme` entries in app.json. Garmin Connect Mobile returns to it. */
export const CIQ_URL_SCHEME = 'garminbridge-ciq';

let channel: WatchChannel | undefined;

/** The real channel in a development build, a stub everywhere else. */
export function getWatchChannel(): WatchChannel {
  if (!channel) {
    const native = requireOptionalNativeModule<NativeConnectIQ>('ConnectIQBridge');
    channel = native ? createConnectIqChannel(native, CIQ_URL_SCHEME, WATCH_APP_ID) : unavailableChannel;
  }
  return channel;
}
