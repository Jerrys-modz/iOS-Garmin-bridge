import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { demoChannel, readDemoMode } from '@/demo';
import { getWatchChannel } from '@/watch';
import { type WatchStatus } from '@/watch/channel';
import { Body, Button, Card, Heading } from '@/ui/components';

export default function Watch() {
  const channel = readDemoMode() !== null ? demoChannel : getWatchChannel();
  const [status, setStatus] = useState<WatchStatus | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void channel.getStatus().then((s) => {
        if (!cancelled) setStatus(s);
      });
    load();
    const off = channel.onStatus(setStatus);
    return () => {
      cancelled = true;
      off();
    };
  }, [channel]);

  const test = async () => {
    try {
      await channel.send({ kind: 'alert', title: 'Garmin Bridge', body: 'Test alert from your phone', replies: ['OK', 'Later'] });
      setMessage('Sent');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card>
        <Heading>Watch</Heading>
        <Body muted>
          {!status ? 'Checking...' : !status.available ? 'Needs a development build with the Connect IQ module.' : status.device ? `${status.device}: ${status.connected ? 'connected' : 'not connected'}` : 'No watch chosen yet.'}
        </Body>
        <Button label="Choose watch" onPress={() => channel.selectDevice()} disabled={!status?.available} />
        <Button label="Send test alert" onPress={() => void test()} disabled={!status?.available || !status.device} />
        {message ? <Body muted>{message}</Body> : null}
      </Card>
      <Card>
        <Heading>Alerts from Home Assistant</Heading>
        <Body muted>Fire the event garmin_bridge_alert with title, message and optionally replies: true. See docs/alerts.md.</Body>
      </Card>
    </ScrollView>
  );
}
