#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const [revision, ...extra] = process.argv.slice(2);
if (extra.length || !/^[0-9a-f]{40}$/.test(revision ?? '')) throw new Error('Usage: node scripts/pin-file-icons.mjs FULL_PUBLISHED_COMMIT_SHA');
const themes = {};
for (const theme of ['material', 'atom']) {
  const path = `src/file-icon-themes/${theme}.json`;
  const data = readFileSync(new URL('../' + path, import.meta.url));
  const committed = execFileSync('git', ['show', revision + ':' + path], { cwd: root, maxBuffer: 8 * 1024 * 1024 });
  if (!data.equals(committed)) throw new Error(`${path} differs from ${revision}; publish the resource commit before pinning it.`);
  themes[theme] = { bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
}
writeFileSync(new URL('../src/file-icon-themes/manifest.json', import.meta.url), JSON.stringify({ revision, themes }, null, 2) + '\n');
console.log(`Pinned file icon resources to ${revision}; push that commit before distributing the userscript.`);
