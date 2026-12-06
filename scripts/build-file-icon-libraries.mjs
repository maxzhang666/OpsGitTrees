#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const [directory = resolve(root, 'dist/file-icon-themes'), ...extra] = process.argv.slice(2);
if (extra.length) throw new Error('Usage: node scripts/build-file-icon-libraries.mjs [OUTPUT_DIRECTORY]');
const output = resolve(directory);
const sourceManifest = JSON.parse(readFileSync(resolve(root, 'src/file-icon-themes/manifest.json'), 'utf8'));
if (!/^[0-9a-f]{40}$/.test(sourceManifest.revision)) throw new Error('Pin theme resources to a full resource commit before building libraries.');
const generated = [];
const libraries = {};
for (const name of ['material', 'atom']) {
  const bytes = readFileSync(resolve(root, 'src/file-icon-themes', name + '.json'));
  const dataSha256 = createHash('sha256').update(bytes).digest('hex');
  const expected = sourceManifest.themes[name];
  if (bytes.length !== expected.bytes || dataSha256 !== expected.sha256) throw new Error(`Unpinned ${name} resource; publish and pin the canonical JSON before building libraries.`);
  const text = bytes.toString('utf8');
  JSON.parse(text);
  const metadata = `sourceRevision: ${JSON.stringify(sourceManifest.revision)}, dataSha256: ${JSON.stringify(dataSha256)}`;
  const script = `var OpsGitTreesIconThemes = OpsGitTreesIconThemes || Object.create(null);\nOpsGitTreesIconThemes.${name} = {\n  ${metadata},\n  data: JSON.parse(${JSON.stringify(text)})\n};\n`;
  generated.push([name + '.js', script]);
  libraries[name] = { file: name + '.js', bytes: Buffer.byteLength(script), integrity: 'sha384-' + createHash('sha384').update(script).digest('base64'), dataSha256 };
}
mkdirSync(output, { recursive: true });
for (const [file, text] of generated) writeFileSync(resolve(output, file), text);
writeFileSync(resolve(output, 'manifest.json'), JSON.stringify({ schema: 1, sourceRevision: sourceManifest.revision, libraries }, null, 2) + '\n');
for (const [name, entry] of Object.entries(libraries)) console.log(`${name}: ${entry.bytes} bytes; ${entry.integrity}`);
