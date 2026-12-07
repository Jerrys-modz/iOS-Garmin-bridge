import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput } from 'react-native';
import { isHttpsUrl, normalizeBaseUrl, parseIdList, parseReplies } from '@/domain/config';
import { saveConfig, useConfig } from '@/storage/useConfig';
import { Body, Button, Card } from '@/ui/components';
import { useColors } from '@/ui/theme';

export default function Settings() {
  const c = useColors();
  const { config, token } = useConfig();
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [tokenText, setTokenText] = useState(token);
  const [entities, setEntities] = useState(config.entities.join('\n'));
  const [scripts, setScripts] = useState(config.scripts.join('\n'));
  const [replies, setReplies] = useState(config.replies.join('\n'));
  const [replyShortcut, setReplyShortcut] = useState(config.replyShortcut);

  const url = normalizeBaseUrl(baseUrl);
  const input = { backgroundColor: c.background, color: c.text, borderColor: c.border, borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15 };

  const save = async () => {
    await saveConfig({ baseUrl: url, entities: parseIdList(entities), scripts: parseIdList(scripts), replies: parseReplies(replies), replyShortcut: replyShortcut.trim() }, tokenText);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={{ color: c.text, fontWeight: '600' }}>Address</Text>
        <TextInput style={input} value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://example.ui.nabu.casa" placeholderTextColor={c.subtext} />
        {url !== '' && !isHttpsUrl(url) ? <Body muted>The watch app can only reach https addresses.</Body> : null}
        <Text style={{ color: c.text, fontWeight: '600' }}>Long-lived access token</Text>
        <TextInput style={input} value={tokenText} onChangeText={setTokenText} autoCapitalize="none" autoCorrect={false} secureTextEntry placeholder="Profile → Security → Long-lived tokens" placeholderTextColor={c.subtext} />
      </Card>
      <Card>
        <Text style={{ color: c.text, fontWeight: '600' }}>Entities to show</Text>
        <TextInput style={[input, { minHeight: 80 }]} value={entities} onChangeText={setEntities} multiline autoCapitalize="none" autoCorrect={false} placeholder={'lock.front_door\nalarm_control_panel.home'} placeholderTextColor={c.subtext} />
        <Text style={{ color: c.text, fontWeight: '600' }}>Scripts to run</Text>
        <TextInput style={[input, { minHeight: 60 }]} value={scripts} onChangeText={setScripts} multiline autoCapitalize="none" autoCorrect={false} placeholder="script.good_night" placeholderTextColor={c.subtext} />
        <Body muted>One per line. The watch app has its own copy of these in Garmin Connect.</Body>
      </Card>
      <Card>
        <Text style={{ color: c.text, fontWeight: '600' }}>Canned replies (one per line, up to 6)</Text>
        <TextInput style={[input, { minHeight: 80 }]} value={replies} onChangeText={setReplies} multiline placeholder={'On my way\nCall you later'} placeholderTextColor={c.subtext} />
        <Text style={{ color: c.text, fontWeight: '600' }}>Shortcut that sends a reply</Text>
        <TextInput style={input} value={replyShortcut} onChangeText={setReplyShortcut} autoCapitalize="none" autoCorrect={false} placeholder="Garmin Reply" placeholderTextColor={c.subtext} />
        <Body muted>The Shortcut gets the reply text as input. iOS opens the Shortcuts app to run it.</Body>
      </Card>
      <Button label="Save" onPress={() => void save()} />
    </ScrollView>
  );
}
