import { type BridgeConfig } from '@/domain/config';

export interface HaCredentials {
  baseUrl: string;
  token: string;
}

export interface EntityState {
  entityId: string;
  name: string;
  state: string;
}

export class HaError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'HaError';
  }
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

function headers(creds: HaCredentials): Record<string, string> {
  return { Authorization: `Bearer ${creds.token}`, 'Content-Type': 'application/json' };
}

async function request(creds: HaCredentials, path: string, init: RequestInit, doFetch: FetchLike): Promise<Response> {
  let res: Response;
  try {
    res = await doFetch(`${creds.baseUrl}${path}`, { ...init, headers: headers(creds) });
  } catch {
    throw new HaError('Cannot reach Home Assistant');
  }
  if (res.status === 401) throw new HaError('Home Assistant rejected the token', 401);
  if (!res.ok) throw new HaError(`Home Assistant answered ${res.status}`, res.status);
  return res;
}

export async function fetchEntityState(creds: HaCredentials, entityId: string, doFetch: FetchLike = fetch): Promise<EntityState> {
  const res = await request(creds, `/api/states/${encodeURIComponent(entityId)}`, { method: 'GET' }, doFetch);
  const body = (await res.json()) as { state?: unknown; attributes?: { friendly_name?: unknown } };
  const friendly = body.attributes?.friendly_name;
  return {
    entityId,
    name: typeof friendly === 'string' ? friendly : entityId,
    state: typeof body.state === 'string' ? body.state : 'unknown',
  };
}

/** Reads every configured entity; one that fails comes back as `unavailable` so the rest still show. */
export async function fetchStates(creds: HaCredentials, config: BridgeConfig, doFetch: FetchLike = fetch): Promise<EntityState[]> {
  return Promise.all(
    config.entities.map((id) =>
      fetchEntityState(creds, id, doFetch).catch((e: unknown) => {
        // A bad token is the same for every entity, so surface it instead of hiding it per row.
        if (e instanceof HaError && e.status === 401) throw e;
        return { entityId: id, name: id, state: 'unavailable' };
      }),
    ),
  );
}

export async function runScript(creds: HaCredentials, scriptEntityId: string, doFetch: FetchLike = fetch): Promise<void> {
  await request(creds, '/api/services/script/turn_on', { method: 'POST', body: JSON.stringify({ entity_id: scriptEntityId }) }, doFetch);
}

/** Sets an `input_select` helper, used for the Focus mirror. */
export async function selectOption(creds: HaCredentials, entityId: string, option: string, doFetch: FetchLike = fetch): Promise<void> {
  await request(
    creds,
    '/api/services/input_select/select_option',
    { method: 'POST', body: JSON.stringify({ entity_id: entityId, option }) },
    doFetch,
  );
}
