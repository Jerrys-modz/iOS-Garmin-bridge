/** Settings the phone keeps about Home Assistant. The token is stored separately (keychain). */
export interface BridgeConfig {
  baseUrl: string;
  /** Entity ids shown with their state, e.g. `lock.front_door`. */
  entities: string[];
  /** Script entity ids to run, e.g. `script.good_night`. */
  scripts: string[];
}

export const EMPTY_CONFIG: BridgeConfig = { baseUrl: '', entities: [], scripts: [] };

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
