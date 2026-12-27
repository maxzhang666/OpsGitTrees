import { GM_info } from '$';
import { clearToken, configureToken, CredentialError, getGitHubClient, isAbortError, isAuthScopeCurrent, observeAuthScope, readAuthScope, readSavedToken, selectCredential, signInWithGitHub } from './credentials';
import { clientId, verificationUrl } from './oauth';
import { ApiError } from './github';
import { observeTheme } from './page';
import { createTranslations, getLanguage, msg, observeLanguage, renderText, t, type Text } from './i18n';
import type { AuthMethod, AuthScope } from './types';
import { svgIcon } from './icons';
import css from './credential-window.css?inline';

function isolationRestriction(): Text | null {
  const info = GM_info as unknown as { scriptHandler?: string; sandboxMode?: string; injectInto?: string; scriptMetaStr?: string };
  if (info.scriptHandler === 'Tampermonkey' && info.sandboxMode === 'dom') return null;
  if (info.scriptHandler === 'Violentmonkey' && info.injectInto === 'content') return null;
  // ScriptCat enforces content metadata, but 1.5.2 does not report the actual world in GM_info.
  if (info.scriptHandler === 'ScriptCat' && /^\/\/\s*@inject-into\s+content\s*$/m.test(info.scriptMetaStr || '')) return null;
  return msg('Token input is unavailable in this execution context. Reinstall the current script with content / DOM isolation enabled, then reload GitHub. No Token was requested.');
}
function failure(error: unknown): Text {
  if (error instanceof CredentialError) return msg('{stage} stage: {error}', { stage: msg(error.stage), error: error.detail });
  if (error instanceof ApiError) return msg('API check: {error}', { error: error.detail });
  if (isAbortError(error)) return msg('Cancelled or authorization changed. Candidate not saved.');
  return msg('Userscript storage could not be accessed. Check the manager before retrying.');
}

export function createCredentialManager(notice: (message: Text) => void, checkRepository: (signal: AbortSignal) => Promise<Text>): { open(): void; close(): void } {
  let dialog: HTMLDialogElement | null = null;
  let dispose: (() => void) | null = null;
  function close(): void { dispose?.(); }
  function open(): void {
    if (dialog?.isConnected) { dialog.focus(); return; }
    dispose?.();
    const restriction = isolationRestriction();
    if (restriction) { notice(restriction); return; }
    const doc = document;
    const host = doc.createElement('div'); host.id = 'opsgittrees-credentials';
    const shadow = host.attachShadow({ mode: 'open' });
    const translations = createTranslations(); host.lang = getLanguage();
    function node<K extends keyof HTMLElementTagNameMap>(tag: K, text: Text = '', className = ''): HTMLElementTagNameMap[K] {
      const element = doc.createElement(tag); if (typeof text === 'string') element.textContent = text; else translations.bind(element, text); element.className = className; return element;
    }
    function button(text: Text): HTMLButtonElement { const element = node('button', text); element.type = 'button'; return element; }
    const modal = node('dialog'); modal.setAttribute('aria-labelledby', 'token-title');
    dialog = modal;
    const main = node('main');
    const done = button(''); done.className = 'close'; done.append(svgIcon('close')); translations.bind(done, msg('Close Token configuration'), 'aria-label');
    const title = node('h1', msg('Token management')); title.id = 'token-title';
    const header = node('header'); header.append(title, done);
    const summary = node('div', '', 'summary');
    const stored = node('span', '', 'stored'), account = node('span');
    summary.append(stored, account);
    const oauth = node('section', '', 'oauth');
    const oauthTitle = node('h2', 'GitHub OAuth'), oauthAccount = node('span', '', 'saved-account'), oauthState = node('span', '', 'saved-account'); oauthTitle.append(oauthAccount, oauthState);
    const signIn = button(msg('Sign in with GitHub')); signIn.className = 'primary sign-in';
    const useOAuth = button(msg('Use OAuth')); useOAuth.className = 'use-oauth';
    const disconnect = button(msg('Disconnect OAuth')); disconnect.className = 'disconnect';
    const privateRepos = node('input'); privateRepos.type = 'checkbox'; privateRepos.id = 'private-repos';
    const privateLabel = node('label', '', 'private-option'); privateLabel.append(privateRepos, node('span', msg('Request private repository access on next GitHub sign-in')));
    const warning = node('p', msg('The repo permission includes write access wherever you have it. For read-only access, use a fine-grained PAT.'), 'repo-warning'); warning.hidden = true;
    warning.id = 'repo-warning'; privateRepos.setAttribute('aria-describedby', warning.id);
    privateRepos.addEventListener('change', () => { warning.hidden = !privateRepos.checked; });
    const oauthActions = node('div', '', 'actions'); oauthActions.append(signIn, useOAuth, disconnect);
    const device = node('div', '', 'device'); device.hidden = true;
    const copy = button(''); copy.className = 'copy-code';
    const code = node('code'), copyLabel = node('span'); copyLabel.setAttribute('aria-live', 'polite');
    const copyHint = node('span', msg('Copy code')), copied = node('span', msg('Copied')), copyFailed = node('span', msg('Copy failed. Copy manually.'));
    copy.append(code, copyLabel);
    const verify = node('a', msg('Enter code on github.com/login/device ↗')); verify.href = verificationUrl; verify.target = '_blank'; verify.rel = 'noopener noreferrer';
    device.append(copy, verify, node('span', msg('Only enter a code you requested here. Never share it.')));
    function hideCode() { device.hidden = true; copy.onclick = null; code.textContent = ''; }
    const grants = node('a', msg('Review or revoke OAuth access ↗')); grants.href = 'https://github.com/settings/connections/applications/' + clientId; grants.target = '_blank'; grants.rel = 'noopener noreferrer';
    oauth.append(oauthTitle, privateLabel, warning, oauthActions, device, grants);
    const form = node('form');
    const label = node('label'); label.htmlFor = 'token';
    const patAccount = node('span', '', 'saved-account'), patState = node('span', '', 'saved-account'); label.append(node('span', msg('Personal access token (PAT)')), patAccount, patState);
    const input = node('input'); input.id = 'token'; input.type = 'password'; input.required = true; input.autocomplete = 'off'; input.spellcheck = false; input.autocapitalize = 'none';
    const field = node('div', '', 'token-field');
    const reveal = button(''); reveal.className = 'reveal';
    const eye = svgIcon('eye'), eyeOff = svgIcon('eyeOff');
    reveal.append(eye, eyeOff); field.append(input, reveal);
    function setRevealed(show: boolean) {
      input.type = show ? 'text' : 'password'; reveal.setAttribute('aria-pressed', String(show));
      eye.toggleAttribute('hidden', show); eyeOff.toggleAttribute('hidden', !show);
      const text = t(show ? 'Hide Token' : 'Show Token'); reveal.setAttribute('aria-label', text); reveal.title = text;
    }
    setRevealed(false);
    const save = button(msg('Verify & save')); save.type = 'submit'; save.className = 'primary';
    const stop = button(msg('Cancel')); stop.hidden = true;
    const usePat = button(msg('Use PAT')); usePat.className = 'use-pat';
    const remove = button(msg('Clear PAT')); remove.className = 'danger';
    const actions = node('div', '', 'actions'); actions.append(save, usePat, remove);
    form.append(label, field, actions);
    let lastResult: Text = '';
    const status = node('p', '', 'result'); status.hidden = true; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    const check = button(msg('Check identity')), repository = button(msg('Check current repository'));
    const secondary = node('div', '', 'actions'); secondary.append(check, repository, stop);
    const guide = node('section', '', 'guide');
    const create = node('a', msg('Create a fine-grained Token ↗')); create.href = 'https://github.com/settings/personal-access-tokens/new'; create.target = '_blank'; create.rel = 'noopener noreferrer';
    const revoke = node('a', msg('Manage / revoke on GitHub ↗')); revoke.href = 'https://github.com/settings/personal-access-tokens'; revoke.target = '_blank'; revoke.rel = 'noopener noreferrer';
    guide.append(node('h2', msg('Minimum access')), node('p', msg('Contents: Read-only · Metadata: Read-only')), create, revoke);
    const steps = node('details', '', 'token-steps');
    const stepTitle = node('summary', msg('How to create a fine-grained Token'));
    const instructions = node('ol');
    const stepTexts = [
      'Open the “Create a fine-grained Token” link above. Enter a name and expiration, then select the Resource owner that owns the repository.',
      'Under Repository access, choose Only select repositories and select the repository you need.',
      'Under Repository permissions, set Contents and Metadata to Read-only. Leave all other permissions set to No access.',
      'Click Generate token and copy it. Treat the token as confidential; never share it.',
      'Return here, paste the token above, and select Verify & save. Then use Check current repository to test repository access.',
    ] as const;
    for (const text of stepTexts) instructions.append(node('li', msg(text)));
    steps.append(stepTitle, instructions); guide.append(steps);
    const privacy = node('p', msg('Page scripts can read the PAT field. Clearing local credentials does not revoke them on GitHub.'), 'privacy');
    main.append(header, summary, secondary, status, oauth, form, privacy, guide);
    modal.append(main); shadow.append(node('style', css), modal); doc.body.append(host);
    const stopTheme = observeTheme(dark => host.setAttribute('data-theme', dark ? 'dark' : 'light'));
    let scope: AuthScope | null = null, operation: AbortController | null = null, updating = false, disposed = false, edited = false;
    const live = () => !disposed && dialog === modal && host.isConnected;
    const report = (message: Text, kind = 'info') => { if (live()) { lastResult = message; status.textContent = renderText(message); status.hidden = false; status.dataset.kind = kind; } };
    function controls() {
      const busy = !!operation || updating;
      input.disabled = save.disabled = repository.disabled = signIn.disabled = privateRepos.disabled = busy;
      usePat.disabled = useOAuth.disabled = remove.disabled = disconnect.disabled = busy;
      modal.setAttribute('aria-busy', String(busy));
      stop.hidden = !operation;
      check.disabled = busy || !scope?.authenticated;
      usePat.hidden = !scope?.patLogin || scope.method === 'pat';
      useOAuth.hidden = !scope?.oauthLogin || scope.method === 'oauth';
      remove.hidden = !scope?.patLogin;
      disconnect.hidden = !scope?.oauthLogin;
    }
    function renderSummary() {
      stored.textContent = scope?.method ? t('Active: {method}', { method: scope.method === 'oauth' ? 'OAuth' : 'PAT' }) : t(scope?.patLogin || scope?.oauthLogin ? 'Anonymous · saved credentials inactive' : 'Not configured');
      account.textContent = scope?.authenticated ? '@' + scope.login : '';
      summary.dataset.authenticated = String(!!scope?.authenticated);
      patAccount.textContent = scope?.patLogin ? '@' + scope.patLogin : '';
      patState.textContent = scope?.patLogin ? t(scope.method === 'pat' ? 'Active' : 'Saved, inactive') : '';
      oauthAccount.textContent = scope?.oauthLogin ? '@' + scope.oauthLogin + ' · ' + t(scope.privateRepos ? 'repo (read/write)' : 'Public only') : '';
      oauthState.textContent = scope?.oauthLogin ? t(scope.method === 'oauth' ? 'Active' : 'Saved, inactive') : '';
    }
    const stopLanguage = observeLanguage(() => { translations.refresh(); host.lang = getLanguage(); renderSummary(); status.textContent = renderText(lastResult); setRevealed(input.type === 'text'); });
    async function refresh() {
      try {
        const next = await readAuthScope();
        const token = next.patLogin && !edited ? await readSavedToken(next) : null;
        if (!live() || !isAuthScopeCurrent(next)) return; scope = next;
        if (!edited) input.value = token || '';
        renderSummary(); controls();
      } catch (error) { if (!isAbortError(error)) report(failure(error), 'error'); }
    }
    async function change(method: AuthMethod, clear: boolean) {
      if (!scope || updating || operation) return;
      const controller = new AbortController(); operation = controller; updating = true; controls();
      report(msg(clear ? 'Removing local {method}…' : 'Switching API requests to {method}…', { method: method === 'pat' ? 'PAT' : 'OAuth' }));
      try {
        let message: Text;
        if (clear) {
          await clearToken(method, scope, controller.signal);
          message = msg('Local {method} removed. Revoke it separately on GitHub.', { method: method === 'pat' ? 'PAT' : 'OAuth' });
        } else {
          const next = await selectCredential(method, scope, controller.signal);
          message = msg('API requests now use {method} · @{login}.', { method: method === 'pat' ? 'PAT' : 'OAuth', login: next.login || '' });
        }
        if (live()) { report(message, 'success'); notice(message); }
      } catch (error) { if (live()) report(failure(error), 'error'); }
      finally {
        if (operation === controller) operation = null;
        updating = false;
        if (live()) { await refresh(); controls(); }
      }
    }
    const stopObserve = observeAuthScope(next => {
      if (scope?.patLogin && !next.patLogin) edited = false;
      if (!edited) input.value = '';
      setRevealed(false); void refresh();
    });
    dispose = () => {
      if (disposed) return; disposed = true; operation?.abort(); input.value = ''; stopObserve();
      hideCode(); stopTheme(); stopLanguage(); modal.close(); host.remove(); dispose = null; dialog = null;
    };
    modal.addEventListener('cancel', event => { event.preventDefault(); close(); });
    modal.addEventListener('close', () => { if (live()) close(); });
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const box = modal.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
    });
    input.addEventListener('input', () => { edited = true; });
    reveal.addEventListener('click', () => setRevealed(input.type === 'password'));
    stop.addEventListener('click', () => { operation?.abort(); hideCode(); report(msg('Cancelling…')); });
    done.addEventListener('click', close);
    remove.addEventListener('click', () => void change('pat', true));
    disconnect.addEventListener('click', () => void change('oauth', true));
    usePat.addEventListener('click', () => void change('pat', false));
    useOAuth.addEventListener('click', () => void change('oauth', false));
    signIn.addEventListener('click', async () => {
      if (operation || updating) return;
      const controller = new AbortController(); operation = controller; setRevealed(false); controls(); report(msg('Requesting a code from GitHub…'));
      try {
        const next = await signInWithGitHub(privateRepos.checked, (shortCode, deadline) => {
          if (!live() || controller.signal.aborted) return;
          code.textContent = shortCode; copyLabel.replaceChildren(copyHint); device.hidden = false;
          copy.onclick = async () => {
            let result;
            try { await navigator.clipboard.writeText(shortCode); result = copied; }
            catch { result = copyFailed; }
            if (live() && operation === controller && !controller.signal.aborted) copyLabel.replaceChildren(result);
          };
          report(msg('Waiting for approval on GitHub. Code expires at {time}.', { time: new Date(deadline) }));
          copy.focus();
        }, controller.signal);
        if (!live() || controller.signal.aborted || !isAuthScopeCurrent(next)) return;
        privateRepos.checked = false; warning.hidden = true;
        const message = msg('API requests now use {method} · @{login}.', { method: 'OAuth', login: next.login || '' });
        report(message, 'success'); notice(message);
      } catch (error) { if (live()) report(failure(error), 'error'); }
      finally {
        operation = null; hideCode();
        if (live()) { controls(); void refresh(); }
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault(); if (operation || updating) return;
      const candidate = input.value; input.value = ''; edited = false; setRevealed(false);
      const controller = new AbortController(); operation = controller; controls(); report(msg('Checking identity with GitHub. Candidate is not saved yet…'));
      void configureToken(candidate, controller.signal).then(next => { if (!live() || controller.signal.aborted) return; report(msg('Saved and read back from userscript storage. API account: @{login}. Repository permissions are checked separately.', { login: next.login || '' }), 'success'); notice(msg('Token saved. API requests now use @{login}.', { login: next.login || '' })); }).catch(error => report(failure(error), 'error')).finally(() => { if (operation === controller) operation = null; if (live()) { controls(); void refresh(); } });
    });
    check.addEventListener('click', () => {
      if (operation || updating || !scope?.authenticated) return;
      const checked = scope, controller = new AbortController(); operation = controller; controls(); report(msg('Checking saved Token identity…'));
      void getGitHubClient(checked).then(client => client.getIdentity(controller.signal)).then(identity => { if (live() && !controller.signal.aborted && isAuthScopeCurrent(checked)) report(msg('Identity verified: @{login}.', { login: identity.login }), 'success'); }).catch(error => report(failure(error), 'error')).finally(() => { if (operation === controller) operation = null; if (live()) controls(); });
    });
    repository.addEventListener('click', () => {
      if (operation || updating) return;
      const controller = new AbortController(); operation = controller; controls(); report(msg('Checking identity and repository access…'));
      void checkRepository(controller.signal).then(message => { if (live() && !controller.signal.aborted) report(message, 'success'); }).catch(error => report(failure(error), 'error')).finally(() => { if (operation === controller) operation = null; if (live()) controls(); });
    });
    controls(); void refresh(); modal.showModal(); signIn.focus();
  }
  return { open, close };
}
