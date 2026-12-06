import { fetchStates, HaError, runScript, selectOption } from '@/ha/client';

const creds = { baseUrl: 'https://ha.example.com', token: 't0ken' };
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;
const fail = (status: number) => ({ ok: false, status, json: async () => ({}) }) as Response;

describe('Home Assistant client', () => {
  it('reads states with the bearer token', async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const doFetch = async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      return ok({ state: 'locked', attributes: { friendly_name: 'Front door' } });
    };
    const out = await fetchStates(creds, { baseUrl: creds.baseUrl, entities: ['lock.front_door'], scripts: [], replies: [], replyShortcut: '' }, doFetch);
    expect(out).toEqual([{ entityId: 'lock.front_door', name: 'Front door', state: 'locked' }]);
    expect(calls[0][0]).toBe('https://ha.example.com/api/states/lock.front_door');
    expect((calls[0][1]?.headers as Record<string, string>).Authorization).toBe('Bearer t0ken');
  });

  it('marks a failed entity unavailable but keeps the others', async () => {
    const doFetch = async (url: string) => (url.endsWith('a.one') ? fail(404) : ok({ state: 'on', attributes: {} }));
    const out = await fetchStates(creds, { baseUrl: creds.baseUrl, entities: ['a.one', 'b.two'], scripts: [], replies: [], replyShortcut: '' }, doFetch);
    expect(out.map((s) => s.state)).toEqual(['unavailable', 'on']);
  });

  it('surfaces a rejected token', async () => {
    await expect(fetchStates(creds, { baseUrl: creds.baseUrl, entities: ['a.one'], scripts: [], replies: [], replyShortcut: '' }, async () => fail(401))).rejects.toMatchObject({ status: 401 });
  });

  it('posts the script entity id', async () => {
    let body = '';
    await runScript(creds, 'script.good_night', async (_url, init) => {
      body = String(init?.body);
      return ok([]);
    });
    expect(JSON.parse(body)).toEqual({ entity_id: 'script.good_night' });
  });

  it('turns a network error into HaError', async () => {
    await expect(runScript(creds, 'script.x', async () => { throw new Error('offline'); })).rejects.toBeInstanceOf(HaError);
  });

  it('sets a helper option', async () => {
    let url = '';
    let body = '';
    await selectOption(creds, 'input_select.iphone_focus', 'Sleep', async (u, init) => {
      url = u;
      body = String(init?.body);
      return ok([]);
    });
    expect(url).toBe('https://ha.example.com/api/services/input_select/select_option');
    expect(JSON.parse(body)).toEqual({ entity_id: 'input_select.iphone_focus', option: 'Sleep' });
  });
});
