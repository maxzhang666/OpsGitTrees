import { afterEach, expect, it, vi } from 'vitest';
import { clearToken, configureToken, getGitHubClient, readAuthScope, readSavedToken, selectCredential, signInWithGitHub } from '../src/credentials';
import { deferred, requests, setHttpHandler, values } from './gm';

const device = 'https://github.com/login/device/code', exchange = 'https://github.com/login/oauth/access_token';
const codes = { device_code: 'private-device-code', user_code: 'ABCD-EFGH', verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 5 };
const grant = { access_token: 'access-first', refresh_token: 'refresh-first', expires_in: 28800, refresh_token_expires_in: 15897600, token_type: 'bearer', scope: '' };
const rotated = { ...grant, access_token: 'access-next', refresh_token: 'refresh-next' };
const identity = { id: 8, login: 'octo' };
const signal = () => new AbortController().signal;
const body = (i: number) => new URLSearchParams(String(requests[i]!.data));
const signIn = (privateRepos = false, show = vi.fn(), abort = signal()) => signInWithGitHub(privateRepos, show, abort);
async function signedIn() {
  vi.useFakeTimers();
  setHttpHandler(async ({ url }) => ({ body: url === device ? codes : url === exchange ? grant : identity }));
  const login = signIn(); await vi.advanceTimersByTimeAsync(5000);
  return login;
}
afterEach(() => { vi.useRealTimers(); });

it('observes pending, slow_down and the advertised interval; asks for repo only on opt-in', async () => {
  vi.useFakeTimers();
  const responses = [codes, { error: 'authorization_pending' }, { error: 'slow_down', interval: 12 }, { ...grant, scope: 'repo' }, identity];
  setHttpHandler(async () => ({ body: responses.shift() }));
  const show = vi.fn(), login = signIn(true, show);
  await vi.advanceTimersByTimeAsync(4999);
  expect(show).toHaveBeenCalledWith(codes.user_code, expect.any(Number));
  expect(requests).toHaveLength(1);
  expect(body(0).get('scope')).toBe('repo');
  await vi.advanceTimersByTimeAsync(17000);
  expect(requests).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(1);
  const scope = await login;
  expect(scope).toMatchObject({ method: 'oauth', login: 'octo', privateRepos: true });
  expect(requests.map(r => r.url)).toEqual([device, exchange, exchange, exchange, 'https://api.github.com/user']);
  for (const request of requests.slice(0, 4)) {
    expect(request).toMatchObject({ method: 'POST', anonymous: true, redirect: 'error' });
    expect(request.headers).not.toHaveProperty('Authorization');
    expect(request.data).not.toContain('client_secret');
  }
  expect(body(1).get('device_code')).toBe(codes.device_code);
  expect(requests[4]?.headers?.Authorization).toBe('Bearer access-first');
  expect(await readSavedToken(scope)).toBeNull();
  expect(JSON.stringify(scope)).not.toContain('first');
});

it.each(['access_denied', 'expired_token', 'device_flow_disabled', 'unexpected_scope', 'redirect', 'cancel'])('does not replace the previous PAT on %s', async failure => {
  vi.useFakeTimers();
  values.set('ogt:credentials:v1', { id: 'old', token: 'legacy', login: 'owner' });
  const before = await readAuthScope();
  setHttpHandler(async ({ url }) => url === device ? { body: codes } : { body: failure === 'unexpected_scope' ? { ...grant, scope: 'repo' } : { error: failure }, finalUrl: failure === 'redirect' ? 'https://example.org/' : url });
  const controller = new AbortController();
  const result = expect(signIn(false, vi.fn(), controller.signal)).rejects.toMatchObject({ name: failure === 'cancel' ? 'AbortError' : 'ApiError' });
  await vi.advanceTimersByTimeAsync(1000);
  if (failure === 'cancel') controller.abort();
  await vi.advanceTimersByTimeAsync(10000); await result;
  expect(body(0).has('scope')).toBe(false);
  expect(requests).toHaveLength(failure === 'cancel' ? 1 : 2);
  expect(await readAuthScope()).toEqual(before); expect(await readSavedToken(before)).toBe('legacy');
});

it('stops at local expiry even when the server only returns pending', async () => {
  vi.useFakeTimers();
  setHttpHandler(async ({ url }) => ({ body: url === device ? { ...codes, expires_in: 9 } : { error: 'authorization_pending' } }));
  const result = expect(signIn()).rejects.toThrow(/expired/);
  await vi.advanceTimersByTimeAsync(9000); await result;
  expect(requests).toHaveLength(2);
});

it('keeps old PATs, changes only on manual selection, and never uses the other account as fallback', async () => {
  values.set('ogt:credentials:v1', { id: 'old', token: 'legacy', login: 'owner' });
  const oauth = await signedIn();
  expect(await readSavedToken(oauth)).toBe('legacy');
  const client = await getGitHubClient(oauth);
  setHttpHandler(async () => ({ status: 403, body: {} }));
  await expect(client.getRepository('org', 'repo', signal())).rejects.toMatchObject({ kind: 'forbidden' });
  expect(requests.at(-1)?.headers?.Authorization).toBe('Bearer access-first');
  expect(await readAuthScope()).toEqual(oauth);
  const pat = await selectCredential('pat', oauth);
  expect(await readSavedToken(pat)).toBe('legacy');
  await expect(getGitHubClient(oauth)).rejects.toMatchObject({ name: 'AbortError' });
  await selectCredential('oauth', pat);
  await clearToken('oauth');
  const anonymous = await readAuthScope();
  expect(anonymous.authenticated).toBe(false);
  expect(await readSavedToken(await selectCredential('pat', anonymous))).toBe('legacy');
  expect(JSON.stringify([...values.values()])).not.toContain('refresh-first');
});

it('rotates once across concurrent clients, even for a client cached since login', async () => {
  const scope = await signedIn();
  const a = await getGitHubClient(scope), b = await getGitHubClient(scope);
  vi.setSystemTime(Date.now() + 28800_000);
  setHttpHandler(async ({ url }) => ({ body: url === exchange ? rotated : identity }));
  await Promise.all([a.getIdentity(signal()), b.getIdentity(signal())]);
  expect(body(3).get('refresh_token')).toBe('refresh-first');
  expect(body(3).get('grant_type')).toBe('refresh_token');
  expect(requests.slice(4).map(r => r.headers?.Authorization)).toEqual(['Bearer access-next', 'Bearer access-next']);
  expect(await readAuthScope()).toEqual(scope);
  await configureToken('manual');
  await clearToken('pat');
  const selected = await selectCredential('oauth', await readAuthScope());
  vi.setSystemTime(Date.now() + 28800_000);
  setHttpHandler(async () => ({ body: { error: 'bad_refresh_token' } }));
  await expect((await getGitHubClient(selected)).getIdentity(signal())).rejects.toMatchObject({ kind: 'auth' });
  expect(body(requests.length - 1).get('refresh_token')).toBe('refresh-next');
  expect(await readAuthScope()).toEqual(selected);
});

it('a late refresh cannot revive a disconnected account or send another API request', async () => {
  const scope = await signedIn(), client = await getGitHubClient(scope);
  vi.setSystemTime(Date.now() + 28800_000);
  const result = deferred<{ body: unknown }>(), started = deferred<void>();
  setHttpHandler(() => { started.resolve(); return result.promise; });
  const reading = client.getIdentity(signal()); await started.promise;
  await clearToken('oauth'); result.resolve({ body: rotated });
  await expect(reading).rejects.toMatchObject({ name: 'AbortError' });
  expect(requests.at(-1)?.url).toBe(exchange);
  expect(JSON.stringify([...values.values()])).not.toContain('refresh-next');
  expect((await readAuthScope()).authenticated).toBe(false);
});

it('cancelling an API request cancels its OAuth refresh exchange before rotation is saved', async () => {
  const scope = await signedIn(), client = await getGitHubClient(scope);
  vi.setSystemTime(Date.now() + 28800_000);
  const reply = deferred<{ body: unknown }>(), started = deferred<void>();
  setHttpHandler(() => { started.resolve(); return reply.promise; });
  const controller = new AbortController();
  const reading = client.getIdentity(controller.signal);
  await started.promise;
  controller.abort();
  reply.resolve({ body: rotated });
  await expect(reading).rejects.toMatchObject({ name: 'AbortError' });
  expect(JSON.stringify([...values.values()])).not.toContain('access-next');
});

it('retains the rotated pair without reactivating OAuth after a switch to PAT in another tab', async () => {
  values.set('ogt:credentials:v1', { id: 'old', token: 'manual', login: 'owner' });
  const scope = await signedIn(), client = await getGitHubClient(scope);
  vi.setSystemTime(Date.now() + 28800_000);
  const reply = deferred<{ body: unknown }>(), started = deferred<void>();
  setHttpHandler(() => { started.resolve(); return reply.promise; });
  const reading = client.getIdentity(signal()); await started.promise;
  const pat = await selectCredential('pat', scope);
  reply.resolve({ body: rotated });
  await expect(reading).rejects.toMatchObject({ name: 'AbortError' });
  expect(await readAuthScope()).toEqual(pat);
  setHttpHandler(async () => ({ body: identity }));
  await (await getGitHubClient(await selectCredential('oauth', pat))).getIdentity(signal());
  expect(requests.at(-1)?.headers?.Authorization).toBe('Bearer access-next');
});

it('a replacement in another tab prevents a pending device login from being activated', async () => {
  vi.useFakeTimers();
  setHttpHandler(async ({ url }) => ({ body: url === device ? codes : url === exchange ? grant : identity }));
  const pending = expect(signIn()).rejects.toMatchObject({ name: 'AbortError' });
  await vi.advanceTimersByTimeAsync(2000);
  const pat = await configureToken('manual');
  await vi.advanceTimersByTimeAsync(30000); await pending;
  expect(requests.filter(request => request.url === exchange)).toHaveLength(0);
  expect(await readAuthScope()).toEqual(pat);
  expect(requests.some(r => r.headers?.Authorization === 'Bearer access-first')).toBe(false);
});
