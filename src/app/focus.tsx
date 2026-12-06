import { ScrollView } from 'react-native';
import { FOCUS_HELPER_ENTITY, FOCUS_MODES, focusCommandTitle } from '@/domain/focus';
import { Body, Card, Heading } from '@/ui/components';

export default function Focus() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card>
        <Heading>iPhone to Home Assistant</Heading>
        <Body muted>{`One Shortcuts automation per Focus sets ${FOCUS_HELPER_ENTITY} when it turns on or off.`}</Body>
        <Body>{FOCUS_MODES.join(', ')}</Body>
      </Card>
      <Card>
        <Heading>Home Assistant to iPhone</Heading>
        <Body muted>A notification with one of these titles runs a Shortcut that sets the Focus:</Body>
        {FOCUS_MODES.map((m) => (
          <Body key={m}>{focusCommandTitle(m, true)}</Body>
        ))}
        <Body muted>Full steps are in docs/focus-sync.md.</Body>
      </Card>
    </ScrollView>
  );
}
