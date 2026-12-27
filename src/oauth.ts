import { GM } from '$';
import { ApiError } from './github';
import { msg } from './i18n';

export const clientId = 'Ov23li7bzngKTY1S5NeV';
const deviceUrl = 'https://github.com/login/device/code';
const tokenUrl = 'https://github.com/login/oauth/access_token';
export const verificationUrl = 'https://github.com/login/device';
export interface OAuthTokens {
  token: string;
  privateRepos: boolean;
  rotation?: { refreshToken: string; expiresAt: number; refreshUntil: number };
}

const invalid = () => new ApiError('invalid', msg('Unexpected response from GitHub sign-in.'));
const expired = msg('The code expired. Start GitHub sign-in again.');
const reconnect = msg('GitHub authorization expired or was revoked. Sign in again.');

async function post(url: typeof deviceUrl | typeof tokenUrl, fields: Record<string, string>, signal?: AbortSignal): Promise<Record<string, unknown>> {
  signal?.throwIfAborted();
  const request = GM.xmlHttpRequest({
    method: 'POST', url, anonymous: true, redirect: 'error', timeout: 30000, responseType: 'json',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    data: new URLSearchParams({ client_id: clientId, ...fields }).toString(),
  });
  const abort = () => request.abort();
  signal?.addEventListener('abort', abort, { once: true });
  try {
    const { status, finalUrl, response } = await request;
    signal?.throwIfAborted();
    if (finalUrl !== url) throw invalid();
    if (status === 429) throw new ApiError('rate', msg('GitHub sign-in rate limit reached. Try again later.'));
    if (status !== 200 && status !== 400) throw new ApiError('network', msg('GitHub sign-in failed (HTTP {status}).', { status }));
    if (!response || typeof response !== 'object' || Array.isArray(response)) throw invalid();
    switch (response.error) {
      case 'access_denied': throw new ApiError('auth', msg('GitHub sign-in was denied. Your previous settings were kept.'));
      case 'device_flow_disabled': throw new ApiError('auth', msg('Device Flow is disabled for this OAuth app.'));
      case 'expired_token': throw new ApiError('auth', expired);
      case 'bad_refresh_token': throw new ApiError('auth', reconnect);
      case 'slow_down': case 'authorization_pending': return response;
      case undefined: if (status === 200) return response;
    }
    throw invalid();
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof ApiError) throw error;
    throw new ApiError('network', msg('Could not reach GitHub sign-in. Check permission to connect to github.com.'));
  } finally { signal?.removeEventListener('abort', abort); }
}

function seconds(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function tokens(data: Record<string, unknown>, privateRepos: boolean): OAuthTokens {
  if (typeof data.access_token !== 'string' || !data.access_token || data.token_type !== 'bearer' || typeof data.scope !== 'string') throw invalid();
  const scopes = data.scope.split(/[,\s]+/).filter(scope => scope && scope !== 'offline_access');
  if (privateRepos ? scopes.length !== 1 || scopes[0] !== 'repo' : scopes.length !== 0) {
    throw new ApiError('auth', msg('GitHub granted different permissions. Nothing was saved. Review access on GitHub and sign in again.'));
  }
  const result: OAuthTokens = { token: data.access_token, privateRepos };
  if (data.expires_in !== undefined || data.refresh_token !== undefined) {
    if (!seconds(data.expires_in) || !seconds(data.refresh_token_expires_in) || typeof data.refresh_token !== 'string' || !data.refresh_token) throw invalid();
    const now = Date.now();
    result.rotation = { refreshToken: data.refresh_token, expiresAt: now + data.expires_in * 1000, refreshUntil: now + data.refresh_token_expires_in * 1000 };
  }
  return result;
}

export async function authorizeDevice(privateRepos: boolean, show: (code: string, deadline: number) => void, signal: AbortSignal): Promise<OAuthTokens> {
  const data = await post(deviceUrl, privateRepos ? { scope: 'repo' } : {}, signal);
  if (data.verification_uri !== verificationUrl || typeof data.device_code !== 'string' || !data.device_code ||
      typeof data.user_code !== 'string' || !/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(data.user_code) || !seconds(data.expires_in) || !seconds(data.interval)) throw invalid();
  const deadline = Date.now() + data.expires_in * 1000;
  let interval = data.interval;
  show(data.user_code, deadline);
  while (Date.now() < deadline) {
    signal.throwIfAborted();
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const timer = setTimeout(resolve, Math.min(interval * 1000, deadline - Date.now()));
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    signal.addEventListener('abort', abort, { once: true });
    try { await promise; } finally { signal.removeEventListener('abort', abort); }
    if (Date.now() >= deadline) break;
    const reply = await post(tokenUrl, { device_code: data.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }, signal);
    if (reply.error === 'authorization_pending') continue;
    if (reply.error === 'slow_down') {
      interval = Math.max(interval + 5, seconds(reply.interval) ? reply.interval : 0);
      continue;
    }
    return tokens(reply, privateRepos);
  }
  throw new ApiError('auth', expired);
}

export async function refreshOAuth(previous: OAuthTokens, signal?: AbortSignal): Promise<OAuthTokens> {
  signal?.throwIfAborted();
  if (!previous.rotation || Date.now() >= previous.rotation.refreshUntil) throw new ApiError('auth', reconnect);
  const data = await post(tokenUrl, { grant_type: 'refresh_token', refresh_token: previous.rotation.refreshToken }, signal);
  signal?.throwIfAborted();
  const next = tokens(data, previous.privateRepos);
  if (!next.rotation) throw invalid();
  return next;
}
