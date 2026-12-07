import { File, Paths } from 'expo-file-system';
import { type BridgeConfig } from '@/domain/config';
import { type EntityState } from '@/ha/client';
import { unavailableChannel, type WatchChannel, type WatchStatus } from '@/watch/channel';

export type DemoScreen = 'home' | 'settings' | 'watch' | 'focus';

const SCREENS: readonly DemoScreen[] = ['home', 'settings', 'watch', 'focus'];

/** Pure parser for the text of the `demo-mode` file. Returns null for anything unrecognised. */
export function parseDemoMode(text: string): DemoScreen | null {
  const t = text.trim();
  return (SCREENS as readonly string[]).includes(t) ? (t as DemoScreen) : null;
}

let cached: DemoScreen | null | undefined;

/**
 * CI screenshots: a `demo-mode` file in the app's documents folder fills the screens with sample
 * values (a simulator has no Home Assistant and no watch). Its text picks the screen. Nothing is
 * stored or sent. Returns null when the file is absent.
 */
export function readDemoMode(): DemoScreen | null {
  if (cached === undefined) {
    try {
      const f = new File(Paths.document, 'demo-mode');
      cached = f.exists ? parseDemoMode(f.textSync()) : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}

export const DEMO_CONFIG: BridgeConfig = {
  baseUrl: 'https://home.example.com',
  entities: ['lock.front_door', 'alarm_control_panel.home', 'input_select.iphone_focus'],
  scripts: ['script.good_night', 'script.vacuum_downstairs'],
  replies: ['On my way', 'Call you later', 'Thanks'],
  replyShortcut: 'Garmin Reply',
};

export const DEMO_TOKEN = 'demo-token';

export const DEMO_STATES: EntityState[] = [
  { entityId: 'lock.front_door', name: 'Front door', state: 'locked' },
  { entityId: 'alarm_control_panel.home', name: 'Alarm', state: 'armed_home' },
  { entityId: 'input_select.iphone_focus', name: 'iPhone Focus', state: 'Work' },
];

const DEMO_STATUS: WatchStatus = { available: true, device: 'fenix 7', connected: true };

/** A watch that is always connected and accepts every message, for screenshots. */
export const demoChannel: WatchChannel = {
  ...unavailableChannel,
  async getStatus() {
    return DEMO_STATUS;
  },
  async send() {},
};
