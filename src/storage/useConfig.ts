import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { DEMO_CONFIG, DEMO_TOKEN, readDemoMode } from '@/demo';
import { EMPTY_CONFIG, normalizeBaseUrl, type BridgeConfig } from '@/domain/config';

// Non-secret settings live in one JSON file; the long-lived token lives in the keychain.
const file = () => new File(Paths.document, 'config.json');
const TOKEN_KEY = 'ha-token';

interface State {
  config: BridgeConfig;
  token: string;
}

let state: State = { config: EMPTY_CONFIG, token: '' };
let loaded = false;
const listeners = new Set<() => void>();

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

export async function loadConfig(): Promise<void> {
  if (loaded) return;
  loaded = true;
  if (readDemoMode() !== null) {
    emit({ config: DEMO_CONFIG, token: DEMO_TOKEN });
    return;
  }
  let config = EMPTY_CONFIG;
  try {
    const f = file();
    if (f.exists) {
      const data = JSON.parse(f.textSync()) as Partial<BridgeConfig>;
      config = {
        baseUrl: typeof data.baseUrl === 'string' ? data.baseUrl : '',
        entities: Array.isArray(data.entities) ? data.entities.filter((x) => typeof x === 'string') : [],
        scripts: Array.isArray(data.scripts) ? data.scripts.filter((x) => typeof x === 'string') : [],
        replies: Array.isArray(data.replies) ? data.replies.filter((x) => typeof x === 'string') : [],
        replyShortcut: typeof data.replyShortcut === 'string' ? data.replyShortcut : '',
      };
    }
  } catch {
    // a damaged file just means starting empty
  }
  const token = (await SecureStore.getItemAsync(TOKEN_KEY)) ?? '';
  emit({ config, token });
}

export async function saveConfig(config: BridgeConfig, token: string): Promise<void> {
  if (readDemoMode() !== null) return; // demo mode never stores anything
  const clean = { ...config, baseUrl: normalizeBaseUrl(config.baseUrl) };
  const f = file();
  if (!f.exists) f.create();
  f.write(JSON.stringify(clean));
  if (token.trim() === '') await SecureStore.deleteItemAsync(TOKEN_KEY);
  else await SecureStore.setItemAsync(TOKEN_KEY, token.trim());
  emit({ config: clean, token: token.trim() });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useConfig(): State {
  return useSyncExternalStore(subscribe, () => state);
}
