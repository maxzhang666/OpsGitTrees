import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createContext, Script } from 'node:vm';
import { afterAll, beforeAll, expect, it } from 'vitest';

const names = ['material', 'atom'] as const;
type ThemeName = typeof names[number];
interface Library { sourceRevision: string; dataSha256: string; data: { icons: Record<string, string>; fileNames: Record<string, string>; file: string } }
const manifest = JSON.parse(readFileSync(resolve('src/file-icon-themes/manifest.json'), 'utf8'));
const source = Object.fromEntries(names.map(name => [name, readFileSync(resolve('src/file-icon-themes', name + '.json'), 'utf8')]));
const scriptPath = resolve('scripts/build-file-icon-libraries.mjs');
let output: string;
let scripts: Record<ThemeName, string>;
beforeAll(() => {
  output = mkdtempSync(join(tmpdir(), 'ogt-icon-libraries-'));
  execFileSync(process.execPath, [scriptPath, output]);
  scripts = Object.fromEntries(names.map(name => [name, readFileSync(join(output, name + '.js'), 'utf8')])) as Record<ThemeName, string>;
});
afterAll(() => { if (output) rmSync(output, { recursive: true, force: true }); });

it.each(names)('%s loads independently as a classic library with the exact canonical theme data', name => {
  const scope = createContext({}); new Script(scripts[name]).runInContext(scope, { timeout: 1000 });
  const registry = scope.OpsGitTreesIconThemes as Record<string, Library>;
  expect(Object.keys(registry)).toEqual([name]);
  const library = registry[name]!;
  expect(library.sourceRevision).toBe(manifest.revision);
  expect(library.dataSha256).toBe(manifest.themes[name].sha256);
  expect(JSON.stringify(library.data)).toBe(source[name]!.trimEnd());
  expect(library.data.icons[library.data.fileNames['package.json']!]).toContain('<svg');
});

it.each([['material', 'atom'], ['atom', 'material']] as const)('loading %s then %s preserves both themes and supports repeated inclusion', (first, second) => {
  const scope = createContext({});
  new Script(scripts[first]).runInContext(scope, { timeout: 1000 });
  const registry = scope.OpsGitTreesIconThemes as Record<string, Library>, original = registry[first];
  new Script(scripts[second]).runInContext(scope, { timeout: 1000 });
  expect(scope.OpsGitTreesIconThemes).toBe(registry); expect(registry[first]).toBe(original);
  new Script(scripts[second]).runInContext(scope, { timeout: 1000 });
  expect(Object.keys(registry).sort()).toEqual(['atom', 'material']);
  expect(JSON.stringify(registry[first]!.data)).toBe(source[first]!.trimEnd());
});

it('is usable before a consumer inside a strict userscript wrapper without leaking its registry outside that scope', () => {
  const scope = createContext({});
  const result = new Script(`(() => { 'use strict';\n${scripts.material}\n${scripts.atom}\nreturn Object.keys(OpsGitTreesIconThemes).sort(); })()`).runInContext(scope, { timeout: 1000 });
  expect(Array.from(result)).toEqual(['atom', 'material']);
  expect(scope.OpsGitTreesIconThemes).toBeUndefined();
});

it('ships complete license notices and integrity values for the actual library artifacts', () => {
  const licenses = readFileSync(resolve('src/file-icon-themes/LICENSES.txt'), 'utf8');
  const published = JSON.parse(readFileSync(join(output, 'manifest.json'), 'utf8'));
  expect(published.sourceRevision).toBe(manifest.revision);
  expect(readFileSync(join(output, 'LICENSES.txt'), 'utf8')).toBe(licenses);
  for (const name of names) {
    expect(scripts[name]).toContain(licenses.trimEnd());
    const entry = published.libraries[name];
    expect(entry.file).toBe(name + '.js');
    expect(entry.bytes).toBe(Buffer.byteLength(scripts[name]));
    expect(entry.integrity).toBe('sha384-' + createHash('sha384').update(scripts[name]).digest('base64'));
    expect(entry.dataSha256).toBe(manifest.themes[name].sha256);
  }
});

it('regenerates identical artifacts without deleting unrelated files in the output directory', () => {
  const files = ['material.js', 'atom.js', 'manifest.json', 'LICENSES.txt'];
  const before = files.map(name => readFileSync(join(output, name), 'utf8'));
  writeFileSync(join(output, 'unrelated.txt'), 'keep');
  execFileSync(process.execPath, [scriptPath, output]);
  expect(files.map(name => readFileSync(join(output, name), 'utf8'))).toEqual(before);
  expect(readFileSync(join(output, 'unrelated.txt'), 'utf8')).toBe('keep');
});
