/** Settings the phone keeps about Home Assistant. The token is stored separately (keychain). */
export interface BridgeConfig {
  baseUrl: string;
  /** Entity ids shown with their state, e.g. `lock.front_door`. */
  entities: string[];
  /** Script entity ids to run, e.g. `script.good_night`. */
  scripts: string[];
  /** Canned replies offered on the watch; the watch sends the index. */
  replies: string[];
  /** Name of the Shortcut that receives a reply as text input. Empty means replies are not sent anywhere. */
  replyShortcut: string;
}

export const EMPTY_CONFIG: BridgeConfig = { baseUrl: '', entities: [], scripts: [], replies: [], replyShortcut: '' };

/** The Home Assistant event the phone listens for and forwards to the watch. */
export const ALERT_EVENT = 'garmin_bridge_alert';

/** The watch app's id (watch/manifest.xml), as a dashed UUID. */
export const WATCH_APP_ID = 'b43d2a5e-cd6f-44c4-a1dd-bef45471a011';

/** One reply per line. */
export function parseReplies(text: string): string[] {
  return text.split('\n').map((r) => r.trim()).filter((r) => r !== '').slice(0, 6);
}

const ENTITY_ID = /^[a-z0-9_]+\.[a-z0-9_]+$/;

export function isEntityId(value: string): boolean {
  return ENTITY_ID.test(value);
}

/** Trims, drops trailing slashes and adds nothing else: the user types the full origin. */
export function normalizeBaseUrl(input: string): string {
  return input.trim().replace(/\/+$/, '');
}

/** The Connect IQ web request path on iOS only allows HTTPS, so the watch app needs an https URL. */
export function isHttpsUrl(url: string): boolean {
  return /^https:\/\/[^/\s]+/i.test(url);
}

/** Splits on commas or new lines, keeps valid entity ids once each, in order. */
export function parseIdList(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(/[,\n]/)) {
    const id = part.trim().toLowerCase();
    if (isEntityId(id)) seen.add(id);
  }
  return [...seen];
}

export function isConfigured(config: BridgeConfig, token: string): boolean {
  return config.baseUrl !== '' && token.trim() !== '';
}
