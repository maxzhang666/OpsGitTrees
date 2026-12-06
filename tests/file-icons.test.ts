import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { beforeAll, expect, it, vi } from 'vitest';
import { fileIcon, loadFileIconTheme } from '../src/file-icons';
import { entry } from './fixtures';
import { setHttpHandler } from './gm';

beforeAll(async () => {
  vi.stubGlobal('crypto', webcrypto);
  setHttpHandler(async request => ({ body: readFileSync(new URL('../src/file-icon-themes/' + (request.url.endsWith('/atom.json') ? 'atom' : 'material') + '.json', import.meta.url), 'utf8') }));
  await Promise.all([loadFileIconTheme('material'), loadFileIconTheme('atom')]);
});

const artwork = (name: string, theme: 'default' | 'material' | 'atom') => fileIcon(entry(name), theme).innerHTML;

it.each(['material', 'atom'] as const)('%s uses filename associations before generic extensions and ignores case', theme => {
  expect(artwork('package.json', theme)).not.toBe(artwork('ordinary.json', theme));
  expect(artwork('PACKAGE.JSON', theme)).toBe(artwork('package.json', theme));
  expect(artwork('nested/component.tsx', theme)).not.toBe(artwork('nested/source.js', theme));
  expect(artwork('nested/SOURCE.JS', theme)).toBe(artwork('nested/source.js', theme));
});

it.each(['material', 'atom'] as const)('%s recognizes dotfiles and keeps files separate from directories', theme => {
  expect(artwork('.gitignore', theme)).not.toBe(artwork('unrecognized.ogt-unknown', theme));
  expect(fileIcon(entry('src', 'tree'), theme).innerHTML).not.toBe(artwork('src', theme));
  expect(fileIcon(entry('nested/src', 'tree'), theme).innerHTML).toBe(fileIcon(entry('src', 'tree'), theme).innerHTML);
  expect(fileIcon(entry('unrecognized.ts', 'tree'), theme).innerHTML).toBe(fileIcon(entry('unrecognized', 'tree'), theme).innerHTML);
});

it.each(['material', 'atom'] as const)('%s prefers compound extensions and uses open-folder artwork', theme => {
  expect(artwork('component.spec.ts', theme)).not.toBe(artwork('component.ts', theme));
  expect(artwork('component.d.ts', theme)).not.toBe(artwork('component.ts', theme));
  expect(fileIcon(entry('src', 'tree'), theme, true).innerHTML).not.toBe(fileIcon(entry('src', 'tree'), theme, false).innerHTML);
});

it('matches only the immediate parent when the upstream theme has path-specific associations', () => {
  expect(artwork('.github/build.yml', 'atom')).not.toBe(artwork('build.yml', 'atom'));
  expect(artwork('.github/nested/build.yml', 'atom')).toBe(artwork('build.yml', 'atom'));
  expect(artwork('bean/model.java', 'atom')).not.toBe(artwork('model.java', 'atom'));
  expect(fileIcon(entry('.github/workflows', 'tree'), 'material').innerHTML).not.toBe(fileIcon(entry('workflows', 'tree'), 'material').innerHTML);
});

it.each(['material', 'atom'] as const)('%s preserves distinct upstream light artwork for theme switching', theme => {
  const icon = fileIcon(entry('vercel.json'), theme);
  const normal = icon.querySelector('.file-icon-normal'), light = icon.querySelector('.file-icon-light');
  expect(normal).not.toBeNull(); expect(light).not.toBeNull();
  expect(normal!.innerHTML).not.toBe(light!.innerHTML);
});

it.each([
  ['material', 'pipeline.jenkins', 'source.kt'],
  ['atom', 'dictionary.aff', 'picture.avif'],
] as const)('%s keeps fragment paints local when different icons share a row window', (theme, firstName, secondName) => {
  const first = fileIcon(entry(firstName), theme), second = fileIcon(entry(secondName), theme);
  const firstIds = new Set([...first.querySelectorAll('[id]')].map(node => node.id));
  const secondIds = new Set([...second.querySelectorAll('[id]')].map(node => node.id));
  expect([...firstIds].some(id => secondIds.has(id))).toBe(false);
  for (const icon of [first, second]) {
    const references = icon.innerHTML.matchAll(/url\(#([^)]*)\)/g);
    for (const [, id] of references) expect(icon.querySelector('[id="' + id + '"]')?.tagName).toMatch(/Gradient|mask|clipPath/);
    expect(icon.querySelector('linearGradient,radialGradient,mask,clipPath')).not.toBeNull();
  }
});

it.each(['material', 'atom'] as const)('%s gives unknown file types a visible generic icon', theme => {
  const unknown = fileIcon(entry('notes.ogt-unknown'), theme);
  expect(unknown.querySelector('path,rect,circle,polygon,polyline,ellipse,use')).not.toBeNull();
  expect(unknown.innerHTML).toBe(artwork('without-an-extension', theme));
  expect(artwork('constructor', theme)).toBe(unknown.innerHTML);
  expect(artwork('__proto__', theme)).toBe(unknown.innerHTML);
  expect(unknown.getAttribute('aria-hidden')).toBe('true');
  expect(unknown.getAttribute('focusable')).toBe('false');
});

it.each(['default', 'material', 'atom'] as const)('%s preserves symlink and submodule semantics instead of matching the filename', theme => {
  const symlink = { ...entry('package.json'), mode: '120000' };
  const submodule = { ...entry('src', 'commit'), mode: '160000' };
  const link = fileIcon(symlink, 'default').innerHTML;
  expect(fileIcon(symlink, theme).innerHTML).toBe(link);
  expect(fileIcon(submodule, theme).innerHTML).toBe(link);
  expect(link).not.toBe(artwork('package.json', 'default'));
});

it('keeps the existing generic default icons and returns independent DOM nodes', () => {
  expect(artwork('file.ts', 'default')).toBe(artwork('file.json', 'default'));
  const first = fileIcon(entry('file.ts'), 'material');
  const original = first.innerHTML;
  first.replaceChildren();
  expect(fileIcon(entry('file.ts'), 'material').innerHTML).toBe(original);
});
