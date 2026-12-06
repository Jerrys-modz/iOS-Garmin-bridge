import { useEffect } from 'react';
import { Linking } from 'react-native';
import { readDemoMode } from '@/demo';
import { isConfigured } from '@/domain/config';
import { useConfig } from '@/storage/useConfig';
import { getWatchChannel } from '@/watch';
import { startWatchService } from '@/watch/service';

/** Keeps the Home Assistant to watch link running while the app is alive. */
export function useWatchService() {
  const { config, token } = useConfig();
  const ready = isConfigured(config, token);

  // Garmin Connect Mobile answers a device selection with a URL back into this app.
  useEffect(() => {
    const channel = getWatchChannel();
    const sub = Linking.addEventListener('url', ({ url }) => void channel.handleOpenURL(url));
    void Linking.getInitialURL().then((url) => {
      if (url) void channel.handleOpenURL(url);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Demo mode (CI screenshots) has no Home Assistant to listen to.
    if (!ready || readDemoMode() !== null) return;
    return startWatchService({
      channel: getWatchChannel(),
      creds: { baseUrl: config.baseUrl, token },
      config,
      openUrl: (url) => Linking.openURL(url),
    });
  }, [ready, config, token]);
}
