import { describe, expect, it, vi } from 'vitest';
import { fileUrl, readInitialPage, readPage, reservePageSpace } from '../src/page';
import type { PageContext } from '../src/types';

const commit = '502a981024b79219b447ed5f376a529df50118e3';
function fixture(path: string, ref = 'feature/a', route = 'codeViewBlobLayoutRoute') {
  const doc = document.implementation.createHTMLDocument();
  const app = doc.createElement('react-app');
  app.setAttribute('app-name', 'code-view');
  const script = doc.createElement('script');
  script.setAttribute('data-target', 'react-app.embeddedData');
  script.textContent = JSON.stringify({ payload: { codeViewLayoutRoute: { repo: { ownerLogin: 'example', name: 'repo', isEmpty: false } }, [route]: { path, refInfo: { name: ref, refType: 'branch', currentOid: commit } } } });
  app.append(script); doc.body.append(app); return doc;
}
describe('GitHub page context', () => {
  it('resolvesSlashRefWithoutSplitting', () => {
    const result = readPage(fixture('src/a.ts'), new URL('https://github.com/example/repo/blob/feature/a/src/a.ts'));
    expect(result).toEqual({ kind: 'code', context: { owner: 'example', repo: 'repo', refName: 'feature/a', commitSha: commit, refKind: 'branch', path: 'src/a.ts', view: 'blob' } });
  });
  it('rejects stale SPA payload instead of showing another branch', () => {
    expect(readPage(fixture('src/a.ts'), new URL('https://github.com/example/repo/blob/other/src/a.ts')).kind).toBe('unresolved');
  });
  it('encodesFileSegmentsOnce', () => {
    const context: PageContext = { owner: 'example', repo: 'repo', refName: 'feature/a', commitSha: commit, refKind: 'branch', path: '', view: 'root' };
    expect(fileUrl(context, '中文/a #%.ts')).toBe('https://github.com/example/repo/blob/feature%2Fa/%E4%B8%AD%E6%96%87/a%20%23%25.ts');
    expect(readPage(fixture('中文/a #%.ts'), new URL(fileUrl(context, '中文/a #%.ts'))).kind).toBe('code');
  });
  it.each(['issues', 'pull/1/files', 'actions', 'commits/main'])('rejectsNonCodeRoutes: %s', route => {
    expect(readPage(fixture(''), new URL('https://github.com/example/repo/' + route))).toEqual({ kind: 'outside' });
  });
  it.each(['/settings/profile', '/settings/personal-access-tokens', '/orgs/community', '/marketplace/actions'])('excludes reserved non-repository route %s', path => {
    expect(readPage(fixture(''), new URL('https://github.com' + path))).toEqual({ kind: 'outside' });
  });
  it('recognizes real empty-page marker without requiring a commit', () => {
    const doc = document.implementation.createHTMLDocument();
    doc.head.innerHTML = '<meta name="octolytics-dimension-repository_nwo" content="example/repo">';
    doc.body.innerHTML = '<h3>This repository is empty.</h3>';
    expect(readPage(doc, new URL('https://github.com/example/repo'))).toEqual({ kind: 'empty', owner: 'example', repo: 'repo' });
  });
  it.each([
    ['https://github.com/example/repo', '/', 'main', 'root'],
    ['https://github.com/example/repo/tree/feature/a/src', 'src', 'feature/a', 'tree'],
    ['https://github.com/example/repo/blob/feature/a/src/a.ts', 'src/a.ts', 'feature/a', 'blob'],
    ['https://github.com/example/repo/blob/feature/a/a%22%7B.ts', 'a"{.ts', 'feature/a', 'blob'],
  ])('reads literal TanStack route fields without executing hydration: %s', (href, path, ref, view) => {
    const doc = document.implementation.createHTMLDocument();
    const script = doc.createElement('script'); script.setAttribute('data-tsr-stream-part', '');
    const refInfo = 'refInfo:$R[3]={name:' + JSON.stringify(ref) + ',refType:"branch",currentOid:"' + commit + '"}';
    const route = view === 'blob' ? 'codeLineWrapEnabled:!1,' + refInfo + ',path:' + JSON.stringify(path) : 'path:' + JSON.stringify(path) + ',' + refInfo;
    script.textContent = '$_TSR.router=($R=>$R[0]={repo:$R[1]={id:1,ownerLogin:"example",name:"repo",public:!0,private:!1},payload:$R[2]={' + route + '}})($R["tsr"]);';
    doc.body.append(script);
    expect(readPage(doc, new URL(href))).toEqual({ kind: 'code', publicRepoId: 1, context: { owner: 'example', repo: 'repo', path: path === '/' ? '' : path, refName: ref, refKind: 'branch', commitSha: commit, view } });
    expect(readPage(doc, new URL('https://github.com/other/repo')).kind).toBe('unresolved');
  });
  it('captures streamed route data even when its script removes itself before the observer runs', async () => {
    const doc = fixture('/'); doc.body.replaceChildren();
    vi.spyOn(doc, 'readyState', 'get').mockReturnValue('loading');
    const pending = readInitialPage(doc, new URL('https://github.com/example/repo'));
    const script = doc.createElement('script'); script.setAttribute('data-tsr-stream-part', '');
    script.textContent = '$_TSR.router=($R=>$R[0]={repo:$R[1]={id:1,ownerLogin:"example",name:"repo",public:!0,private:!1},payload:$R[2]={path:"/",refInfo:$R[3]={name:"main",refType:"branch",currentOid:"' + commit + '"}}})($R["tsr"]);';
    doc.body.append(script); script.remove();
    await Promise.resolve(); doc.dispatchEvent(new Event('DOMContentLoaded'));
    expect(await pending).toMatchObject({ kind: 'code', publicRepoId: 1, context: { refName: 'main', commitSha: commit } });
  });
  it('ignores executable or stale stream fields rather than guessing a version', () => {
    const doc = document.implementation.createHTMLDocument();
    const script = doc.createElement('script'); script.setAttribute('data-tsr-stream-part', '');
    script.textContent = '$_TSR.router=($R=>$R[0]={repo:$R[1]={id:1,ownerLogin:"example",name:"repo",public:!0,private:!1},payload:$R[2]={path:"src/a.ts",refInfo:$R[3]={name:"other",refType:"branch",currentOid:"' + commit + '"}}})($R["tsr"]);';
    doc.body.append(script);
    expect(readPage(doc, new URL('https://github.com/example/repo/blob/main/src/a.ts')).kind).toBe('unresolved');
    script.textContent = script.textContent.replace('name:"other"', 'name:(()=>"main")()');
    expect(readPage(doc, new URL('https://github.com/example/repo/blob/main/src/a.ts')).kind).toBe('unresolved');
  });
  it('switches page reservation sides without accumulating margins', () => {
    document.body.style.setProperty('margin-left', '10px', 'important');
    document.body.style.setProperty('margin-right', '20px');
    const reservation = reservePageSpace(280, 'left');
    expect(document.body.style.marginLeft).toContain('290px');
    expect(document.body.style.marginRight).toBe('20px');
    reservation.setSide('right');
    expect(document.body.style.marginLeft).toBe('10px');
    expect(document.body.style.marginRight).toContain('300px');
    reservation.setWidth(320);
    expect(document.body.style.marginRight).toContain('340px');
    reservation.destroy();
    expect(document.body.style.marginLeft).toBe('10px');
    expect(document.body.style.getPropertyPriority('margin-left')).toBe('important');
    expect(document.body.style.marginRight).toBe('20px');
  });
});
