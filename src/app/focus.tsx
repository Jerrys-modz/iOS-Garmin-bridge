import { useEffect, useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { DEMO_STATES, readDemoMode } from '@/demo';
import { isConfigured } from '@/domain/config';
import {
  FOCUS_HELPER_ENTITY,
  FOCUS_MODES,
  FOCUS_OFF,
  focusCommandTitle,
  focusFromHelperState,
  focusShortcutUrl,
  type FocusMode,
} from '@/domain/focus';
import { fetchEntityState, selectOption } from '@/ha/client';
import { useConfig } from '@/storage/useConfig';
import { Body, Button, Card, Heading } from '@/ui/components';

export default function Focus() {
  const { config, token } = useConfig();
  const demo = readDemoMode() !== null;
  const ready = isConfigured(config, token);
  const [current, setCurrent] = useState<FocusMode | typeof FOCUS_OFF | null>(
    demo ? focusFromHelperState(DEMO_STATES[2].state) : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const creds = { baseUrl: config.baseUrl, token };

  // Read what Home Assistant thinks the phone's Focus is.
  useEffect(() => {
    if (!ready || demo) return;
    let cancelled = false;
    fetchEntityState({ baseUrl: config.baseUrl, token }, FOCUS_HELPER_ENTITY)
      .then((s) => {
        if (!cancelled) setCurrent(focusFromHelperState(s.state));
      })
      .catch((e: unknown) => {
        if (!cancelled) setMessage(e instanceof Error ? e.message : 'Something went wrong');
      });
    return () => {
      cancelled = true;
    };
  }, [ready, demo, config.baseUrl, token]);

  // Sets Home Assistant's mirror; the iPhone's own Focus changes through the Shortcut.
  const set = async (mode: FocusMode | typeof FOCUS_OFF) => {
    try {
      await selectOption(creds, FOCUS_HELPER_ENTITY, mode);
      setCurrent(mode);
      setMessage(null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card>
        <Heading>Current Focus</Heading>
        <Body>{!ready ? 'Set up Home Assistant first.' : current ?? 'Checking...'}</Body>
        <Body muted>{`Mirrored in ${FOCUS_HELPER_ENTITY}. A Shortcuts automation updates it whenever a Focus turns on or off.`}</Body>
        {message ? <Body muted>{message}</Body> : null}
      </Card>
      <Card>
        <Heading>Set the mirror</Heading>
        {FOCUS_MODES.map((m) => (
          <Button key={m} label={m} onPress={() => void set(m)} disabled={!ready || demo} />
        ))}
        <Button label="Off" onPress={() => void set(FOCUS_OFF)} disabled={!ready || demo} />
      </Card>
      <Card>
        <Heading>Turn a Focus on this iPhone</Heading>
        <Body muted>Runs your Shortcut named Focus Sleep on, and so on. iOS opens the Shortcuts app.</Body>
        {FOCUS_MODES.map((m) => (
          <Button key={m} label={`${m} on`} onPress={() => void Linking.openURL(focusShortcutUrl(m, true))} disabled={demo} />
        ))}
      </Card>
      <Card>
        <Heading>From the watch or Home Assistant</Heading>
        <Body muted>The Focus row on the watch fires the garmin_bridge_focus event; an automation turns it into this command.</Body>
        <Body muted>A notification with a title like this runs the matching Shortcut:</Body>
        <Body>{focusCommandTitle('Sleep', true)}</Body>
        <Body muted>Steps are in docs/focus-sync.md.</Body>
      </Card>
    </ScrollView>
  );
}
