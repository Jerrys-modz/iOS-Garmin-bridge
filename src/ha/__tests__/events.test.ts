import { subscribeToEvent, websocketUrl, type WebSocketLike } from '@/ha/events';

function fakeSocket() {
  const ws: WebSocketLike & { sent: string[]; closed: boolean } = {
    onopen: null, onmessage: null, onclose: null, onerror: null, sent: [], closed: false,
    send(d) { this.sent.push(d); },
    close() { this.closed = true; },
  };
  return ws;
}
const say = (ws: WebSocketLike, msg: object) => ws.onmessage?.({ data: JSON.stringify(msg) });

describe('subscribeToEvent', () => {
  it('maps the url to a websocket', () => {
    expect(websocketUrl('https://ha.example.com')).toBe('wss://ha.example.com/api/websocket');
    expect(websocketUrl('http://ha.local:8123')).toBe('ws://ha.local:8123/api/websocket');
  });

  it('authenticates, subscribes and delivers events', () => {
    const ws = fakeSocket();
    const got: unknown[] = [];
    subscribeToEvent({ baseUrl: 'https://ha', token: 'tok' }, 'garmin_bridge_alert', (d) => got.push(d), { create: () => ws });
    say(ws, { type: 'auth_required' });
    say(ws, { type: 'auth_ok' });
    say(ws, { type: 'event', event: { data: { title: 'Hi' } } });
    expect(JSON.parse(ws.sent[0])).toEqual({ type: 'auth', access_token: 'tok' });
    expect(JSON.parse(ws.sent[1])).toMatchObject({ type: 'subscribe_events', event_type: 'garmin_bridge_alert' });
    expect(got).toEqual([{ title: 'Hi' }]);
  });

  it('reconnects after a drop with a growing delay, and stops when told', () => {
    const sockets: ReturnType<typeof fakeSocket>[] = [];
    const delays: number[] = [];
    const pending: (() => void)[] = [];
    const stop = subscribeToEvent({ baseUrl: 'https://ha', token: 't' }, 'e', () => {}, {
      create: () => { const s = fakeSocket(); sockets.push(s); return s; },
      schedule: (fn, ms) => { delays.push(ms); pending.push(fn); },
    });
    sockets[0].onclose?.();
    pending.shift()?.();
    sockets[1].onclose?.();
    expect(delays).toEqual([1000, 2000]);
    stop();
    pending.shift()?.();
    expect(sockets).toHaveLength(2);
  });

  it('gives up on a rejected token', () => {
    const ws = fakeSocket();
    const schedule = jest.fn();
    subscribeToEvent({ baseUrl: 'https://ha', token: 'bad' }, 'e', () => {}, { create: () => ws, schedule });
    say(ws, { type: 'auth_invalid' });
    ws.onclose?.();
    expect(schedule).not.toHaveBeenCalled();
  });
});
