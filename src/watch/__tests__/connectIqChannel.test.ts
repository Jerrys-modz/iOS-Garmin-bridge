import { createConnectIqChannel, type NativeConnectIQ } from '@/watch/connectIqChannel';

function fakeNative() {
  const listeners: Record<string, (v: never) => void> = {};
  const sent: Record<string, string>[] = [];
  const native: NativeConnectIQ = {
    configure: jest.fn(),
    showDeviceSelection: jest.fn(),
    handleOpenURL: (url) => (url.includes('device-select-resp') ? 'fenix 7' : null),
    getStatus: async () => ({ device: 'fenix 7', connected: true }),
    sendMessage: async (m) => void sent.push(m),
    addListener: ((event: string, listener: (v: never) => void) => {
      listeners[event] = listener;
      return { remove: () => delete listeners[event] };
    }) as NativeConnectIQ['addListener'],
  };
  return { native, listeners, sent };
}

describe('Connect IQ channel', () => {
  it('configures the native module and encodes sends', async () => {
    const { native, sent } = fakeNative();
    const channel = createConnectIqChannel(native, 'scheme', 'app-id');
    expect(native.configure).toHaveBeenCalledWith('scheme', 'app-id');
    await channel.send({ kind: 'alert', title: 'T', body: 'B', replies: ['Yes'] });
    expect(sent[0]).toEqual({ t: 'alert', title: 'T', body: 'B', r: 'Yes' });
  });

  it('decodes incoming messages and drops unknown ones', () => {
    const { native, listeners } = fakeNative();
    const channel = createConnectIqChannel(native, 's', 'a');
    const got: unknown[] = [];
    const off = channel.onMessage((m) => got.push(m));
    (listeners.onMessage as (v: unknown) => void)({ t: 'reply', id: '2' });
    (listeners.onMessage as (v: unknown) => void)({ t: 'bogus' });
    expect(got).toEqual([{ kind: 'reply', id: '2' }]);
    off();
    expect(listeners.onMessage).toBeUndefined();
  });

  it('recognises a device selection url', async () => {
    const { native } = fakeNative();
    const channel = createConnectIqChannel(native, 's', 'a');
    expect(await channel.handleOpenURL('garminbridge-ciq://device-select-resp?x=1')).toBe(true);
    expect(await channel.handleOpenURL('garminbridge://other')).toBe(false);
    expect(await channel.getStatus()).toEqual({ available: true, device: 'fenix 7', connected: true });
  });
});
