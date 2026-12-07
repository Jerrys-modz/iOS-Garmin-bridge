import { FOCUS_REQUEST_EVENT, focusCommandTitle, focusFromHelperState, focusShortcutUrl, parseFocusCommand } from '@/domain/focus';

describe('focus commands', () => {
  it('round trips', () => {
    expect(parseFocusCommand(focusCommandTitle('Sleep', true))).toEqual({ mode: 'Sleep', on: true });
    expect(parseFocusCommand(focusCommandTitle('Do Not Disturb', false))).toEqual({ mode: 'Do Not Disturb', on: false });
  });
  it('ignores other titles', () => {
    expect(parseFocusCommand('Front door')).toBeNull();
    expect(parseFocusCommand('focus:Gaming:on')).toBeNull();
    expect(parseFocusCommand('focus:Sleep:maybe')).toBeNull();
  });
});

describe('focus helpers', () => {
  it('builds the shortcut url', () => {
    expect(focusShortcutUrl('Do Not Disturb', true)).toBe('shortcuts://run-shortcut?name=Focus%20Do%20Not%20Disturb%20on');
    expect(focusShortcutUrl('Sleep', false)).toBe('shortcuts://run-shortcut?name=Focus%20Sleep%20off');
  });
  it('reads the helper state', () => {
    expect(focusFromHelperState('Work')).toBe('Work');
    expect(focusFromHelperState('Off')).toBe('Off');
    expect(focusFromHelperState('unavailable')).toBe('Off');
  });
});

it('names the event the watch fires', () => {
  expect(FOCUS_REQUEST_EVENT).toBe('garmin_bridge_focus');
});
