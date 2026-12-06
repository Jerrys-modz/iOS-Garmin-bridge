import { Link } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { isConfigured } from '@/domain/config';
import { encodeWatchMessage } from '@/domain/watchMessage';
import { fetchStates, runScript, type EntityState } from '@/ha/client';
import { useConfig } from '@/storage/useConfig';
import { getWatchChannel } from '@/watch/channel';
import { Body, Button, Card, Heading } from '@/ui/components';

export default function Home() {
  const { config, token } = useConfig();
  const [states, setStates] = useState<EntityState[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const ready = isConfigured(config, token);

  const refresh = useCallback(async () => {
    if (!ready) return;
    try {
      setStates(await fetchStates({ baseUrl: config.baseUrl, token }, config));
      setMessage(null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    }
  }, [ready, config, token]);

  // Load once the settings are ready; the Refresh button calls `refresh` again.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    fetchStates({ baseUrl: config.baseUrl, token }, config)
      .then((next) => {
        if (!cancelled) setStates(next);
      })
      .catch((e: unknown) => {
        if (!cancelled) setMessage(e instanceof Error ? e.message : 'Something went wrong');
      });
    return () => {
      cancelled = true;
    };
  }, [ready, config, token]);

  const run = async (script: string) => {
    try {
      await runScript({ baseUrl: config.baseUrl, token }, script);
      setMessage(`Ran ${script}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    }
  };

  const channel = getWatchChannel();
  const testWatch = async () => {
    try {
      await channel.send({ kind: 'alert', title: 'Garmin Bridge', body: 'Test alert from your phone' });
      setMessage(`Sent ${JSON.stringify(encodeWatchMessage({ kind: 'alert', title: 'Garmin Bridge', body: 'Test alert from your phone' }))}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      {!ready ? (
        <Card>
          <Heading>Set up Home Assistant</Heading>
          <Body muted>Add your Home Assistant address and a long-lived access token.</Body>
          <Link href="/settings" asChild>
            <Button label="Open settings" onPress={() => {}} />
          </Link>
        </Card>
      ) : (
        <>
          <Card>
            <Heading>States</Heading>
            {states.length === 0 ? <Body muted>No entities yet. Add some in settings.</Body> : null}
            {states.map((s) => (
              <View key={s.entityId} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Body>{s.name}</Body>
                <Body muted>{s.state}</Body>
              </View>
            ))}
            <Button label="Refresh" onPress={() => void refresh()} />
          </Card>
          {config.scripts.length > 0 ? (
            <Card>
              <Heading>Scripts</Heading>
              {config.scripts.map((s) => (
                <Button key={s} label={s} onPress={() => void run(s)} />
              ))}
            </Card>
          ) : null}
        </>
      )}
      <Card>
        <Heading>Watch link</Heading>
        <Body muted>
          {channel.available ? 'Connected to the Connect IQ app.' : 'Not built yet. The watch app works on its own over Garmin Connect.'}
        </Body>
        <Button label="Send test alert" onPress={() => void testWatch()} disabled={!channel.available} />
      </Card>
      {message ? <Body muted>{message}</Body> : null}
      <Link href="/focus">
        <Body>Focus sync guide</Body>
      </Link>
      <Link href="/settings">
        <Body>Settings</Body>
      </Link>
    </ScrollView>
  );
}
