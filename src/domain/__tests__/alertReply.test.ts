import { alertFromEvent } from '@/domain/alert';
import { replyForId, replyShortcutUrl } from '@/domain/reply';

describe('alerts and replies', () => {
  it('builds an alert and defaults the title', () => {
    expect(alertFromEvent({ message: 'Hi' }, [])).toEqual({ kind: 'alert', title: 'Home Assistant', body: 'Hi' });
    expect(alertFromEvent({}, [])).toBeNull();
  });
  it('only attaches replies when asked and available', () => {
    expect(alertFromEvent({ title: 'a', replies: true }, [])).toEqual({ kind: 'alert', title: 'a', body: '' });
  });
  it('carries priority and tag from the event', () => {
    expect(alertFromEvent({ title: 'a', priority: 'high', tag: 'door' }, [])).toEqual({ kind: 'alert', title: 'a', body: '', priority: 'high', tag: 'door' });
    expect(alertFromEvent({ title: 'a', priority: 'loud', tag: '' }, [])).toEqual({ kind: 'alert', title: 'a', body: '' });
  });
  it('looks up replies by index', () => {
    expect(replyForId(['a', 'b'], '1')).toBe('b');
    expect(replyForId(['a'], '5')).toBeNull();
    expect(replyForId(['a'], 'x')).toBeNull();
  });
  it('encodes the Shortcut url', () => {
    expect(replyShortcutUrl('My Shortcut', 'on my way & late')).toBe('shortcuts://run-shortcut?name=My%20Shortcut&input=text&text=on%20my%20way%20%26%20late');
  });
});
