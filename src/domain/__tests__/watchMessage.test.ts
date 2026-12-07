import { decodeWatchMessage, encodeWatchMessage, MAX_BODY, MAX_TITLE, type WatchMessage } from '@/domain/watchMessage';

describe('watch messages', () => {
  it.each<WatchMessage>([
    { kind: 'alert', title: 'Door', body: 'Front door opened' },
    { kind: 'alert', title: 'Door', body: 'Opened', replies: ['Yes', 'No'] },
    { kind: 'alert', title: 'Smoke', body: 'Kitchen', priority: 'high', tag: 'smoke' },
    { kind: 'reply', id: '1' },
    { kind: 'script', entityId: 'script.good_night' },
  ])('round trips %j', (message) => {
    expect(decodeWatchMessage(encodeWatchMessage(message))).toEqual(message);
  });

  it('shortens long alerts to fit the channel', () => {
    const wire = encodeWatchMessage({ kind: 'alert', title: 'x'.repeat(100), body: 'y'.repeat(500) });
    expect(wire.title).toHaveLength(MAX_TITLE);
    expect(wire.body).toHaveLength(MAX_BODY);
  });

  it('uses short keys for priority and tag, and shortens the tag', () => {
    expect(encodeWatchMessage({ kind: 'alert', title: 'a', body: 'b', priority: 'high', tag: 't'.repeat(40) })).toMatchObject({ p: 'h', g: 't'.repeat(15) + '…' });
    expect(encodeWatchMessage({ kind: 'alert', title: 'a', body: 'b', priority: 'normal' })).not.toHaveProperty('p');
  });

  it('rejects anything it does not know', () => {
    expect(decodeWatchMessage(null)).toBeNull();
    expect(decodeWatchMessage({ t: 'nope' })).toBeNull();
    expect(decodeWatchMessage({ t: 'alert', title: 1 })).toBeNull();
  });
});
