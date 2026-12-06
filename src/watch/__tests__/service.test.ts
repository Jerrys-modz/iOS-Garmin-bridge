import { EMPTY_CONFIG } from '@/domain/config';
import { type WatchMessage } from '@/domain/watchMessage';
import { startWatchService } from '@/watch/service';
import { type WatchChannel } from '@/watch/channel';

function setup(config = { ...EMPTY_CONFIG, scripts: ['script.good_night'], replies: ['Yes', 'No'], replyShortcut: 'Garmin Reply' }) {
  let onEvent: (d: Record<string, unknown>) => void = () => {};
  let onWatch: (m: WatchMessage) => void = () => {};
  const sent: WatchMessage[] = [];
  const channel = { send: async (m: WatchMessage) => void sent.push(m), onMessage: (l: (m: WatchMessage) => void) => ((onWatch = l), () => {}) } as unknown as WatchChannel;
  const run = jest.fn(async () => {});
  const openUrl = jest.fn(async () => {});
  const stop = startWatchService({
    channel,
    creds: { baseUrl: 'https://ha', token: 't' },
    config,
    openUrl,
    run,
    subscribe: (_c, _e, cb) => ((onEvent = cb), () => {}),
  });
  return { sent, run, openUrl, stop, event: (d: Record<string, unknown>) => onEvent(d), watch: (m: WatchMessage) => onWatch(m) };
}

describe('watch service', () => {
  it('forwards alerts with replies when asked', () => {
    const s = setup();
    s.event({ title: 'Door', message: 'Open', replies: true });
    expect(s.sent).toEqual([{ kind: 'alert', title: 'Door', body: 'Open', replies: ['Yes', 'No'] }]);
  });

  it('ignores empty alerts', () => {
    const s = setup();
    s.event({});
    expect(s.sent).toEqual([]);
  });

  it('runs only listed scripts', () => {
    const s = setup();
    s.watch({ kind: 'script', entityId: 'script.good_night' });
    s.watch({ kind: 'script', entityId: 'script.format_disk' });
    expect(s.run).toHaveBeenCalledTimes(1);
  });

  it('hands a reply to the Shortcut', () => {
    const s = setup();
    s.watch({ kind: 'reply', id: '1' });
    s.watch({ kind: 'reply', id: '9' });
    expect(s.openUrl).toHaveBeenCalledTimes(1);
    expect(s.openUrl).toHaveBeenCalledWith('shortcuts://run-shortcut?name=Garmin%20Reply&input=text&text=No');
  });
});
