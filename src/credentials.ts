import { GM, GM_getValue } from '$';
import { ApiError, createGitHubClient } from './github';
import { msg, renderText, type Text } from './i18n';
import { authorizeDevice, refreshOAuth, type OAuthTokens } from './oauth';
import type { AuthMethod, AuthScope, GitHubClient } from './types';

const key = 'ogt:credentials:v1';
interface Credential {
  id: string;
  method?: AuthMethod;
  pat?: { login: string; token: string };
  oauth?: OAuthTokens & { login: string };
}
type Stored = Credential | { id: string; token: string | null; login: string | null };
const empty: Credential = { id: 'anonymous' };
function normalize(value: Stored): Credential {
  if (!('token' in value)) return value;
  if (!value.token || !value.login) return { id: value.id };
  return { id: value.id, method: 'pat', pat: { token: value.token, login: value.login } };
}
async function current(): Promise<Credential> { return normalize(await GM.getValue<Stored>(key, empty)); }
function scopeOf(value: Credential): AuthScope {
  const { id, method, pat, oauth } = value;
  const active = method && value[method];
  return { id, method, authenticated: !!active, login: active?.login ?? null, patLogin: pat?.login, oauthLogin: oauth?.login, privateRepos: oauth?.privateRepos };
}
function changed() { return new DOMException('Authorization changed', 'AbortError'); }
export function isAbortError(error: unknown): boolean { return error !== null && typeof error === 'object' && 'name' in error && error.name === 'AbortError'; }
export async function readAuthScope(): Promise<AuthScope> { return scopeOf(await current()); }
export async function readSavedToken(scope: AuthScope): Promise<string | null> {
  const value = await current();
  if (scope.id !== value.id) throw changed();
  return value.pat?.token ?? null;
}
export function isAuthScopeCurrent(scope: AuthScope): boolean {
  const value = normalize(GM_getValue<Stored>(key, empty));
  return scope.id === value.id && scope.method === value.method && scope.authenticated === !!(value.method && value[value.method]);
}
export function withAuthLock<T>(operation: () => Promise<T>): Promise<T> {
  return navigator.locks.request('opsgittrees:authorization', operation);
}
function activeOAuth(value: Credential, scope: AuthScope) {
  if (value.id !== scope.id || value.method !== 'oauth' || !value.oauth) throw changed();
  return value.oauth;
}
async function patAccess(scope: AuthScope, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  const value = normalize(GM_getValue<Stored>(key, empty));
  if (value.id !== scope.id || value.method !== 'pat' || !value.pat) throw changed();
  signal.throwIfAborted();
  return value.pat.token;
}
async function oauthAccess(scope: AuthScope, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  const saved = activeOAuth(normalize(GM_getValue<Stored>(key, empty)), scope);
  if (!saved.rotation || saved.rotation.expiresAt > Date.now() + 60000) return saved.token;
  // Refresh tokens rotate once. Serialize exchanges, not unrelated cache or account changes.
  return navigator.locks.request('opsgittrees:oauth-refresh', async () => {
    signal.throwIfAborted();
    const previous = activeOAuth(await current(), scope);
    if (!previous.rotation || previous.rotation.expiresAt > Date.now() + 60000) return previous.token;
    const next = await refreshOAuth(previous, signal);
    signal.throwIfAborted();
    return withAuthLock(async () => {
      signal.throwIfAborted();
      const latest = await current();
      if (latest.oauth?.rotation?.refreshToken !== previous.rotation?.refreshToken) throw changed();
      // A switch may have left OAuth inactive. Keep the new pair without switching back.
      const oauth = { ...next, login: previous.login };
      await GM.setValue(key, { ...latest, oauth });
      signal.throwIfAborted();
      const stored = await current();
      if (stored.oauth?.token !== oauth.token || stored.oauth.rotation?.refreshToken !== oauth.rotation?.refreshToken) {
        throw new ApiError('auth', msg('Could not save the renewed GitHub authorization. Sign in again.'));
      }
      return activeOAuth(stored, scope).token;
    });
  });
}
export async function getGitHubClient(scope: AuthScope): Promise<GitHubClient> {
  const value = await current();
  if (scope.id !== value.id || scope.method !== value.method || scope.authenticated !== !!(value.method && value[value.method])) throw changed();
  if (value.method === 'oauth') return createGitHubClient(signal => oauthAccess(scope, signal));
  if (value.method === 'pat') return createGitHubClient(signal => patAccess(scope, signal));
  return createGitHubClient(null);
}
export function observeAuthScope(listener: (scope: AuthScope) => void): () => void {
  let stopped = false;
  const registration = Promise.resolve(GM.addValueChangeListener<Stored>(key, (_name, _old, value) => {
    if (!stopped) listener(scopeOf(normalize(value || empty)));
  }));
  return () => { stopped = true; void registration.then(id => GM.removeValueChangeListener(id)); };
}
export class CredentialError extends Error {
  constructor(public readonly stage: 'input' | 'identity' | 'storage', public readonly detail: Text) { super(renderText(detail)); this.name = 'CredentialError'; }
}
interface AuthorizationWatch {
  signal: AbortSignal;
  stop(): void;
}
function watchAuthorization(id: string, signal: AbortSignal): AuthorizationWatch {
  const controller = new AbortController();
  const combined = AbortSignal.any([signal, controller.signal]);
  const stopObserve = observeAuthScope(next => {
    if (next.id !== id) controller.abort(changed());
  });
  return {
    signal: combined,
    stop() {
      stopObserve();
    },
  };
}
export async function configureToken(input: string, signal: AbortSignal = new AbortController().signal): Promise<AuthScope> {
  const token = input.trim();
  if (!token) throw new CredentialError('input', msg('Enter a Token to verify and save.'));
  const before = await current();
  const watch = watchAuthorization(before.id, signal);
  try { return await verifyAndSave(before, { token }, watch.signal, watch.stop); }
  finally { watch.stop(); }
}
export async function signInWithGitHub(privateRepos: boolean, show: (code: string, deadline: number) => void, signal: AbortSignal): Promise<AuthScope> {
  const before = await current();
  const watch = watchAuthorization(before.id, signal);
  try {
    const tokens = await authorizeDevice(privateRepos, show, watch.signal);
    if (!isAuthScopeCurrent(scopeOf(before))) throw changed();
    return await verifyAndSave(before, tokens, watch.signal, watch.stop);
  } finally { watch.stop(); }
}
async function verifyAndSave(before: Credential, candidate: OAuthTokens | { token: string }, signal: AbortSignal, stopWatching?: () => void): Promise<AuthScope> {
  let identity: { login: string };
  try { identity = await createGitHubClient(candidate.token).getIdentity(signal); }
  catch (error) {
    if (signal.aborted || isAbortError(error)) throw new DOMException('Token check cancelled', 'AbortError');
    throw new CredentialError('identity', msg('{error} Existing credential kept.', { error: error instanceof ApiError ? error.detail : msg('Identity request could not be completed.') }));
  }
  stopWatching?.();
  return update(before.id, latest => 'privateRepos' in candidate
    ? { ...latest, method: 'oauth', oauth: { ...candidate, login: identity.login } }
    : { ...latest, method: 'pat', pat: { ...candidate, login: identity.login } }, signal);
}
export async function selectCredential(method: AuthMethod, scope: AuthScope, signal?: AbortSignal): Promise<AuthScope> {
  return update(scope.id, latest => {
    if (!latest[method]) throw changed();
    if (latest.method === method) return latest;
    return { ...latest, method };
  }, signal);
}
export async function clearToken(method: AuthMethod = 'pat', scope?: AuthScope, signal?: AbortSignal): Promise<void> {
  await update(scope?.id, latest => {
    if (!latest[method]) return latest.method ? latest : { ...latest };
    const value = { ...latest };
    delete value[method];
    if (value.method === method) delete value.method;
    return value;
  }, signal, latest => !latest[method] && !latest.method);
}
function activeAuthorizationChanged(before: Credential, next: Credential): boolean {
  if (before.method !== next.method) return true;
  if (!before.method) return false;
  if (before.method === 'pat') return before.pat?.login !== next.pat?.login || before.pat?.token !== next.pat?.token;
  return before.oauth?.login !== next.oauth?.login || before.oauth?.token !== next.oauth?.token || before.oauth?.privateRepos !== next.oauth?.privateRepos;
}
function update(expected: string | undefined, apply: (latest: Credential) => Credential, signal?: AbortSignal, forceGeneration?: (latest: Credential) => boolean): Promise<AuthScope> {
  return withAuthLock(async () => {
    const latest = await current();
    if (signal?.aborted || (expected !== undefined && latest.id !== expected)) throw changed();
    const value = apply(latest);
    if (value === latest) return scopeOf(latest);
    const activeChanged = activeAuthorizationChanged(latest, value);
    const force = forceGeneration?.(latest) === true;
    value.id = activeChanged || force ? crypto.randomUUID() : latest.id;
    try {
      await GM.setValue(key, value);
      const stored = await current();
      if (signal?.aborted) {
        await GM.setValue(key, { ...latest, id: activeChanged || force ? crypto.randomUUID() : latest.id });
        throw changed();
      }
      if (stored.id !== value.id) throw new CredentialError('storage', msg('Stored credential could not be confirmed. Check the userscript manager.'));
      return scopeOf(stored);
    } catch (error) {
      if (isAbortError(error) || error instanceof CredentialError) throw error;
      throw new CredentialError('storage', msg('Could not confirm the credential write. Check the userscript manager storage before retrying.'));
    }
  });
}
