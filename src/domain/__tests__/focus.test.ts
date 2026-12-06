import { focusCommandTitle, parseFocusCommand } from '@/domain/focus';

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
