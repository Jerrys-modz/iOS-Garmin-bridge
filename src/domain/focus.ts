/** iPhone Focus modes mirrored into Home Assistant (docs/focus-sync.md). */
export const FOCUS_MODES = ['Do Not Disturb', 'Sleep', 'Work', 'Personal', 'Driving'] as const;
export type FocusMode = (typeof FOCUS_MODES)[number];

/** Helper that a Shortcuts automation sets whenever a Focus turns on or off. */
export const FOCUS_HELPER_ENTITY = 'input_select.iphone_focus';
export const FOCUS_OFF = 'Off';

/**
 * Title of the Home Assistant notification that makes a Shortcut turn a Focus on or off,
 * e.g. `focus:Sleep:on`. Returns null for any other title.
 */
export function parseFocusCommand(title: string): { mode: FocusMode; on: boolean } | null {
  const [prefix, mode, state] = title.split(':');
  if (prefix !== 'focus' || (state !== 'on' && state !== 'off')) return null;
  const found = FOCUS_MODES.find((m) => m === mode);
  return found ? { mode: found, on: state === 'on' } : null;
}

export function focusCommandTitle(mode: FocusMode, on: boolean): string {
  return `focus:${mode}:${on ? 'on' : 'off'}`;
}

/**
 * URL that runs the person's Shortcut for a Focus. The Shortcuts are named `Focus <mode> on` and
 * `Focus <mode> off` (docs/focus-sync.md); iOS opens the Shortcuts app to run one.
 */
export function focusShortcutUrl(mode: FocusMode, on: boolean): string {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(`Focus ${mode} ${on ? 'on' : 'off'}`)}`;
}

/** The helper's option for a Focus, or Off for anything the app does not know. */
export function focusFromHelperState(state: string): FocusMode | typeof FOCUS_OFF {
  return FOCUS_MODES.find((m) => m === state) ?? FOCUS_OFF;
}

/**
 * Event the watch fires in Home Assistant to ask for a Focus change (`mode`, `on`). An automation
 * turns it into the notification command the iPhone's Shortcut acts on (docs/focus-sync.md).
 */
export const FOCUS_REQUEST_EVENT = 'garmin_bridge_focus';
