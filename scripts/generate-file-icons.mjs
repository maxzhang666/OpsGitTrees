#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { optimize } from 'svgo';

const output = resolve(dirname(fileURLToPath(import.meta.url)), '../src/file-icon-themes');
const inputs = {
  material: {
    url: 'https://registry.npmjs.org/material-icon-theme/-/material-icon-theme-5.41.0.tgz',
    revision: '5.41.0',
    sha256: '4cea1bd14637a465c01c1dcc11ffdf2b953de73e30d5e3215c3e828e0218bf6f',
  },
  atom: {
    url: 'https://codeload.github.com/AtomMaterialUI/a-file-icon-vscode/tar.gz/329cfa9d91f25e7f2a9e06d5d7e82e3712228b0e',
    revision: '329cfa9d91f25e7f2a9e06d5d7e82e3712228b0e',
    sha256: '920e55529c5f01484bd95afe7c6d83e8f880c4dd8fb03456d6f0006f1c6f9da6',
  },
  generator: {
    url: 'https://codeload.github.com/mallowigi/iconGenerator/tar.gz/ed98d2327eb9e84e845a828652b08eb4c7f26b09',
    revision: 'ed98d2327eb9e84e845a828652b08eb4c7f26b09',
    sha256: '33277267af7871f1ca7f502abe3a8f589b2fe061d7aefaa91615fed376c0eb3a',
  },
};

// Broken definitions in the pinned Atom inputs; preserve every key using real bundled artwork.
const atomAssetAliases = {
  'assets/icons/files/qsharp_dark.svg': 'assets/icons/files/qsharp.svg',
  'assets/icons/folders/empty.svg': 'assets/icons/folders/empties.svg',
  'assets/icons/folders/profile.svg': 'assets/icons/folders/profiles.svg',
  'assets/icons/folders/skeleton.svg': 'assets/icons/folders/skeletons.svg',
  'assets/icons/folders/zod.svg': 'assets/icons/folders/folder.svg',
  'assets/icons/foldersOpen/empty.svg': 'assets/icons/foldersOpen/empties.svg',
  'assets/icons/foldersOpen/plastic.svg': 'assets/icons/folders/plastic.svg',
  'assets/icons/foldersOpen/profile.svg': 'assets/icons/foldersOpen/profiles.svg',
  'assets/icons/foldersOpen/skeleton.svg': 'assets/icons/foldersOpen/skeletons.svg',
  'assets/icons/foldersOpen/zod.svg': 'assets/icons/foldersOpen/folder.svg',
};
const mapFields = ['fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded'];
const defaultFields = ['file', 'folder', 'folderExpanded'];
const hash = (value) => createHash('sha256').update(value).digest('hex');
const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Read only literal data, references and array spreads. Never import/evaluate upstream TypeScript.
function literal(source, bindings = new Map()) {
  let position = 0;
  let token;
  const next = () => {
    while (true) {
      const skip = /^(?:\s+|\/\/[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)/.exec(source.slice(position));
      if (!skip) break;
      position += skip[0].length;
    }
    const match = /^(?:('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|([A-Za-z_$][\w$]*)|(-?\d+(?:\.\d+)?)|(\.\.\.|[{}\[\],:.;]))/.exec(source.slice(position));
    if (!match) throw new Error(`Unsupported data syntax at ${source.slice(position, position + 60)}`);
    position += match[0].length;
    token = { text: match[0], string: match[1], identifier: match[2], number: match[3] };
  };
  const string = (text) => text.slice(1, -1).replace(/\\(u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])/g, (_, escape) => {
    if (escape[0] === 'u' || escape[0] === 'x') return String.fromCharCode(Number.parseInt(escape.slice(1), 16));
    return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' })[escape] ?? escape;
  });
  const take = (text) => {
    if (token.text !== text) throw new Error(`Expected ${text}, got ${token.text}`);
    next();
  };
  const value = () => {
    if (token.text === '[') {
      next();
      const result = [];
      while (token.text !== ']') {
        if (token.text === '...') {
          next();
          const spread = value();
          if (!Array.isArray(spread)) throw new Error('Only literal arrays can be spread');
          result.push(...spread);
        } else result.push(value());
        if (token.text !== ']') take(',');
      }
      next();
      return result;
    }
    if (token.text === '{') {
      next();
      const result = Object.create(null);
      while (token.text !== '}') {
        if (!token.string && !token.identifier) throw new Error(`Unsupported object key ${token.text}`);
        const key = token.string ? string(token.text) : token.text;
        next();
        take(':');
        result[key] = value();
        if (token.text !== '}') take(',');
      }
      next();
      return result;
    }
    const current = token;
    next();
    if (current.string) return string(current.text);
    if (current.number) return Number(current.text);
    if (current.text === 'true' || current.text === 'false') return current.text === 'true';
    let name = current.text;
    if (token.text === '.') {
      next();
      name += `.${token.text}`;
      next();
    }
    if (!bindings.has(name)) throw new Error(`Unknown literal reference ${name}`);
    return bindings.get(name);
  };
  next();
  const result = value();
  if (token.text !== ';') throw new Error(`Unexpected trailing data ${token.text}`);
  return result;
}

function readConstant(path, bindings) {
  const source = read(path);
  const match = /export\s+const\s+(\w+)(?:\s*:\s*[\w[\]]+)?\s*=/.exec(source);
  if (!match) throw new Error(`Missing literal constant in ${path}`);
  const result = literal(source.slice(match.index + match[0].length), bindings);
  bindings.set(match[1], result);
  return result;
}

function atomTheme(root) {
  const bindings = new Map();
  const config = read(join(root, 'src/@types/config.ts'));
  const enumBody = /export enum IconPack\s*\{([\s\S]*?)\}/.exec(config)?.[1];
  if (!enumBody) throw new Error('Atom IconPack enum missing');
  for (const match of enumBody.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) bindings.set(`IconPack.${match[1]}`, match[2]);
  const configUtils = read(join(root, 'src/icons/configUtils.ts'));
  const packs = /activeIconPacks:\s*(\[[^\]]*\])/.exec(configUtils)?.[1];
  if (!packs) throw new Error('Atom default packs missing');
  const activePacks = literal(`${packs};`, bindings);
  for (const kind of ['files', 'folders']) {
    const directory = join(root, 'src/icons', kind);
    const exports = [...read(join(directory, 'index.ts')).matchAll(/export \* from '\.\/(\w+)';/g)];
    if (!exports.length) throw new Error(`Atom ${kind} data exports missing`);
    for (const entry of exports) readConstant(join(directory, `${entry[1]}.ts`), bindings);
  }
  const files = readConstant(join(root, 'src/icons/fileIcons.ts'), bindings);
  const folders = readConstant(join(root, 'src/icons/folderIcons.ts'), bindings).find((theme) => theme.name === 'specific');
  if (!folders) throw new Error('Atom specific folder theme missing');
  const theme = { file: files.defaultIcon.name, folder: `folder-${folders.defaultIcon.name}`, folderExpanded: `folder-${folders.defaultIcon.name}-open` };
  for (const field of mapFields) theme[field] = Object.create(null);
  theme.light = { fileNames: Object.create(null), fileExtensions: Object.create(null), folderNames: Object.create(null), folderNamesExpanded: Object.create(null) };
  const definitions = Object.create(null);
  const enabled = (association) => !association.disabled && (!association.enabledFor || association.enabledFor.some((pack) => activePacks.includes(pack)));
  for (const association of files.icons.filter(enabled)) {
    const normal = association.light ? `${association.name}_dark` : association.name;
    definitions[normal] = `assets/icons/files/${normal}.svg`;
    if (association.light) definitions[association.name] = `assets/icons/files/${association.name}.svg`;
    for (const field of ['fileNames', 'fileExtensions']) {
      for (const name of association[field] ?? []) {
        theme[field][name] = normal;
        if (association.light) theme.light[field][name] = association.name;
      }
    }
  }
  definitions[theme.file] = `assets/icons/files/${files.defaultIcon.name}.svg`;
  const folderDefinition = (name, suffix = '') => {
    definitions[`folder-${name}${suffix}`] = `assets/icons/folders/${name}${suffix}.svg`;
    definitions[`folder-${name}-open${suffix}`] = `assets/icons/foldersOpen/${name}${suffix}.svg`;
  };
  folderDefinition(folders.defaultIcon.name);
  for (const association of folders.icons.filter(enabled)) {
    folderDefinition(association.name);
    if (association.light) folderDefinition(association.name, '_dark');
    for (const name of association.folderNames ?? []) {
      for (const variant of [name, `.${name}`, `_${name}`]) {
        theme.folderNames[variant] = `folder-${association.name}${association.light ? '_dark' : ''}`;
        theme.folderNamesExpanded[variant] = `folder-${association.name}-open${association.light ? '_dark' : ''}`;
        if (association.light) {
          theme.light.folderNames[variant] = `folder-${association.name}`;
          theme.light.folderNamesExpanded[variant] = `folder-${association.name}-open`;
        }
      }
    }
  }
  return { theme, definitions, activePacks };
}

const svgTags = new Set(['svg', 'path', 'g', 'polygon', 'ellipse', 'rect', 'circle', 'defs', 'mask', 'polyline', 'text', 'tspan', 'linearGradient', 'stop', 'radialGradient', 'clipPath', 'use']);
const svgStyles = new Set('enable-background line-height fill display stroke-width stroke stroke-linecap isolation mask-type paint-order font-size font-family stop-color font-feature-settings font-variant-alternates font-variant-caps font-variant-east-asian font-variant-ligatures font-variant-numeric font-variant-position font-variation-settings inline-size mix-blend-mode shape-margin shape-padding solid-color text-decoration-color text-decoration-line text-decoration-style text-indent text-orientation text-transform white-space -inkscape-stroke'.split(' '));
const window = new JSDOM('').window;
const parser = new window.DOMParser();
const serializer = new window.XMLSerializer();
const embeddedNotices = new Set();

function svgResource(source, identity, origin, repairs) {
  for (const match of source.matchAll(/<!--([\s\S]*?)-->/g)) {
    const notice = match[1].split('\n').map((line) => line.trim().replace(/^- ?/, '')).join('\n').trim();
    if (/copyright|licen[sc]e/i.test(notice)) {
      if (!notice.startsWith('The MIT License (MIT)') || !notice.includes('2015-2024 Elior "Mallowigi" Boukhobza')) throw new Error(`Unrecognized asset license in ${origin}`);
      embeddedNotices.add(notice);
    }
  }
  if (/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(source)) throw new Error(`Unsupported XML declaration in ${origin}`);
  const document = parser.parseFromString(source, 'image/svg+xml');
  if (document.querySelector('parsererror')) throw new Error(`Invalid SVG XML in ${origin}`);
  const svg = document.documentElement;
  if (svg.localName !== 'svg' || svg.namespaceURI !== 'http://www.w3.org/2000/svg') throw new Error(`Not SVG: ${origin}`);
  const ids = new Map();
  const nodeIds = new Map();
  const prefix = `ogt-${identity}-`;
  const nodes = [svg, ...svg.querySelectorAll('*')];
  for (const node of nodes) {
    if (!svgTags.has(node.localName) || node.namespaceURI !== svg.namespaceURI) throw new Error(`Unsupported SVG element ${node.tagName} in ${origin}`);
    if (node.hasAttribute('id')) {
      const id = node.getAttribute('id');
      const unique = prefix + nodeIds.size;
      nodeIds.set(node, unique);
      if (!ids.has(id)) ids.set(id, unique);
    }
  }
  const fragment = (id) => {
    if (!ids.has(id)) throw new Error(`Unresolved SVG fragment #${id} in ${origin}`);
    return ids.get(id);
  };
  // A missing SVG mask makes its element invisible. Omit that dead branch, not its artwork's visible paths.
  for (const node of nodes) {
    const mask = /^url\(#([^)]*)\)$/.exec(node.getAttribute('mask') ?? '');
    if (mask && !ids.has(mask[1])) {
      if (origin !== 'generator/assets/icons/files/duc.svg' || mask[1] !== 'path-1-outside-1_2945_74563') throw new Error(`Unresolved SVG mask in ${origin}`);
      repairs.push({ operation: 'omit-invisible-missing-mask', fragment: mask[1] });
      node.remove();
    }
  }
  for (const node of nodes) {
    if (!svg.contains(node)) continue;
    for (const attribute of [...node.attributes]) {
      const name = attribute.name;
      let value = attribute.value;
      if (/^on/i.test(name) || /^(?:src|xml:base)$/i.test(name)) throw new Error(`Unsafe SVG attribute ${name} in ${origin}`);
      if (name === 'xmlns' || name.startsWith('xmlns:')) {
        if (!['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xlink'].includes(value)) throw new Error(`Foreign SVG namespace in ${origin}`);
        continue;
      }
      if (attribute.namespaceURI && !['http://www.w3.org/1999/xlink', 'http://www.w3.org/XML/1998/namespace'].includes(attribute.namespaceURI)) throw new Error(`Foreign SVG attribute in ${origin}`);
      if (name === 'id') value = nodeIds.get(node);
      if (attribute.localName === 'href') {
        if (!value.startsWith('#')) throw new Error(`External SVG reference in ${origin}`);
        value = `#${fragment(value.slice(1))}`;
      }
      if (/\\|\/\*|@|(?:javascript|data|https?|file):|expression\s*\(/i.test(value)) throw new Error(`Unsafe SVG attribute value in ${origin}: ${name}`);
      if (name === 'style') {
        for (const declaration of value.split(';').filter((part) => part.trim())) {
          const property = declaration.slice(0, declaration.indexOf(':')).trim();
          if (!svgStyles.has(property)) throw new Error(`Unsupported SVG CSS property ${property} in ${origin}`);
        }
      }
      value = value.replace(/url\(\s*(['"]?)([^'"\s)]+)\1\s*\)/gi, (_, quote, reference) => {
        if (!reference.startsWith('#')) throw new Error(`External SVG resource in ${origin}`);
        return `url(#${fragment(reference.slice(1))})`;
      });
      if (/url\s*\(/i.test(value.replace(/url\(#[^)]+\)/gi, ''))) throw new Error(`Unsupported SVG URL syntax in ${origin}`);
      attribute.value = value;
    }
  }
  const walker = document.createTreeWalker(svg, window.NodeFilter.SHOW_COMMENT);
  const comments = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  for (const node of comments) node.remove();
  if (!svg.hasAttribute('viewBox')) {
    const width = Number.parseFloat(svg.getAttribute('width'));
    const height = Number.parseFloat(svg.getAttribute('height'));
    if (!(width > 0 && height > 0)) throw new Error(`SVG dimensions missing in ${origin}`);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  return serializer.serializeToString(svg).replace(/>\s+</g, '><').trim();
}

function generateTheme(id, sourceTheme, definitions, root, sourceId, pathAliases = {}) {
  const theme = {};
  const refs = new Set();
  const normalization = [];
  for (const [target, original] of [[theme, sourceTheme], [theme.light = {}, sourceTheme.light ?? {}]]) {
    for (const field of defaultFields) if (original[field]) {
      target[field] = original[field];
      refs.add(original[field]);
    }
    for (const field of mapFields) {
      if (!original[field] && target === theme.light) continue;
      const result = Object.create(null);
      for (const [key, icon] of Object.entries(original[field] ?? {})) {
        const normalized = (field === 'fileExtensions' ? key.replace(/^\.+/, '') : key).toLowerCase();
        if (!normalized) throw new Error(`Empty normalized map key ${id}.${field}`);
        if (Object.hasOwn(result, normalized) && result[normalized] !== icon) normalization.push({ field, key, normalized, replaced: result[normalized], icon });
        result[normalized] = icon;
      }
      target[field] = sorted(result);
      for (const icon of Object.values(result)) refs.add(icon);
    }
  }
  const paths = new Map();
  const iconAliases = {};
  const missing = [];
  for (const icon of [...refs].sort()) {
    const requested = definitions[icon];
    const path = pathAliases[requested] ?? requested;
    if (!path || path.includes('..') || !path.endsWith('.svg')) throw new Error(`Missing/invalid definition ${id}:${icon}`);
    if (!existsSync(join(root, path))) missing.push(`${icon}: ${path}`);
    if (paths.has(path)) iconAliases[icon] = paths.get(path);
    else paths.set(path, icon);
  }
  if (missing.length) throw new Error(`Missing active ${id} SVG assets: ${missing.join(', ')}`);
  for (const target of [theme, theme.light]) {
    for (const field of defaultFields) if (iconAliases[target[field]]) target[field] = iconAliases[target[field]];
    for (const field of mapFields) for (const [key, icon] of Object.entries(target[field] ?? {})) target[field][key] = iconAliases[icon] ?? icon;
  }
  const icons = {};
  const resources = {};
  let originalBytes = 0;
  let svgBytes = 0;
  let embeddedLicenseCount = 0;
  const systemText = [];
  const repairs = [];
  const optimizedIcons = new Map();
  const associationCounts = {};
  for (const [prefix, maps] of [['', theme], ['light.', theme.light]]) for (const field of mapFields) associationCounts[prefix + field] = Object.keys(maps[field] ?? {}).length;
  for (const [relativePath, icon] of paths) {
    const source = readFileSync(join(root, relativePath), 'utf8');
    const assetRepairs = [];
    const origin = `${sourceId}/${relativePath}`;
    const validated = svgResource(source, 'source', origin, assetRepairs);
    const optimized = optimize(validated, { multipass: true, floatPrecision: 4, plugins: [{ name: 'preset-default', params: { overrides: { convertPathData: { makeArcs: false, applyTransforms: false }, mergePaths: false } } }, { name: 'removeAttrs', params: { attrs: 'data-.*' } }] }).data;
    const existing = optimizedIcons.get(optimized);
    const runtimeIcon = existing ?? icon;
    const svg = existing ? icons[existing] : svgResource(optimized, id[0] + optimizedIcons.size.toString(36), origin, assetRepairs);
    if (assetRepairs.length) repairs.push({ path: relativePath, changes: assetRepairs });
    const ownLicense = /Copyright \(c\) 2015-2024 Elior "Mallowigi" Boukhobza/.test(source);
    if (id === 'atom' && !ownLicense) throw new Error(`Atom asset has no verified embedded MIT notice: ${relativePath}`);
    if (ownLicense) embeddedLicenseCount++;
    if (/<(?:text|tspan)\b/.test(svg)) systemText.push(relativePath);
    if (existing) iconAliases[icon] = existing;
    else { optimizedIcons.set(optimized, icon); icons[icon] = svg; svgBytes += Buffer.byteLength(svg); }
    originalBytes += Buffer.byteLength(source);
    resources[icon] = { source: sourceId, path: relativePath, sha256: hash(source), license: id === 'atom' ? 'atom-svg-MIT' : 'material-MIT', runtimeIcon };
  }
  const canonicalIcon = (icon) => { while (iconAliases[icon]) icon = iconAliases[icon]; return icon; };
  for (const target of [theme, theme.light]) {
    for (const field of defaultFields) if (target[field]) target[field] = canonicalIcon(target[field]);
    for (const field of mapFields) for (const [key, icon] of Object.entries(target[field] ?? {})) target[field][key] = canonicalIcon(icon);
  }
  for (const field of defaultFields) if (theme.light[field] === theme[field]) delete theme.light[field];
  for (const field of mapFields) for (const [key, icon] of Object.entries(theme.light[field] ?? {})) if (theme[field][key] === icon) delete theme.light[field][key];
  const expandedPairs = new Map();
  for (const [key, closed] of Object.entries(theme.folderNames)) {
    const opened = theme.folderNamesExpanded[key];
    if (!expandedPairs.has(closed)) expandedPairs.set(closed, opened);
    else if (expandedPairs.get(closed) !== opened) expandedPairs.set(closed, null);
  }
  theme.expandedIcons = sorted(Object.fromEntries([...expandedPairs].filter(([, opened]) => opened)));
  for (const [key, opened] of Object.entries(theme.folderNamesExpanded)) if (theme.expandedIcons[theme.folderNames[key]] === opened) delete theme.folderNamesExpanded[key];
  const data = { icons, ...theme };
  const json = JSON.stringify(data) + '\n';
  const counts = { icons: paths.size, runtimeIcons: Object.keys(icons).length, sourceSvgBytes: originalBytes, bundledSvgBytes: svgBytes, jsonBytes: Buffer.byteLength(json), jsonSha256: hash(json), embeddedLicenseCount, ...associationCounts, storedExpandedNames: Object.keys(theme.folderNamesExpanded).length, expandedIconPairs: Object.keys(theme.expandedIcons).length };
  return { json, counts, resources, normalization, systemText, repairs, iconAliases };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--cache-dir')) throw new Error('Usage: node scripts/generate-file-icons.mjs [--cache-dir DIRECTORY]');
  const temporary = mkdtempSync(join(tmpdir(), 'opsgittrees-file-icons-'));
  const cache = args.length ? resolve(args[1]) : temporary;
  mkdirSync(cache, { recursive: true });
  try {
    const roots = {};
    for (const [id, input] of Object.entries(inputs)) {
      const archive = join(cache, `${id}.tgz`);
      if (!existsSync(archive)) {
        const response = await fetch(input.url);
        if (!response.ok) throw new Error(`Download failed: ${response.status} ${input.url}`);
        writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
      }
      if (hash(readFileSync(archive)) !== input.sha256) throw new Error(`Pinned archive checksum mismatch: ${archive}`);
      const root = join(temporary, id);
      mkdirSync(root);
      execFileSync('tar', ['-xzf', archive, '-C', root, '--strip-components=1']);
      roots[id] = root;
    }
    const materialSource = JSON.parse(read(join(roots.material, 'dist/material-icons.json')));
    const materialDefinitions = Object.fromEntries(Object.entries(materialSource.iconDefinitions).map(([id, definition]) => {
      if (!/^\.\/\.\.\/icons\/[^/]+\.svg$/.test(definition.iconPath ?? '')) throw new Error(`Unsupported Material definition ${id}`);
      return [id, definition.iconPath.slice('./../'.length)];
    }));
    const atom = atomTheme(roots.atom);
    const themes = {
      material: generateTheme('material', materialSource, materialDefinitions, roots.material, 'material'),
      atom: generateTheme('atom', atom.theme, atom.definitions, roots.generator, 'generator', atomAssetAliases),
    };
    if (embeddedNotices.size !== 1) throw new Error(`Unexpected distinct Atom embedded notices: ${embeddedNotices.size}`);
    const notices = [
      ['Material Icon Theme — package LICENSE', read(join(roots.material, 'LICENSE'))],
      ['Atom Material Icons — extension LICENSE.md', read(join(roots.atom, 'LICENSE.md'))],
      ['Atom iconGenerator — root LICENSE', read(join(roots.generator, 'LICENSE'))],
      ['Atom SVG artwork — embedded MIT notice (all included Atom SVGs)', [...embeddedNotices][0]],
    ];
    const licenses = notices.map(([label, notice]) => `${label}\n${'='.repeat(label.length)}\n\n${notice.trim()}\n`).join('\n');
    const records = { inputs, atomActivePacks: atom.activePacks, atomAssetAliases, licenses: notices.map(([label, notice]) => ({ label, sha256: hash(notice.trim() + '\n') })), themes: Object.fromEntries(Object.entries(themes).map(([id, result]) => [id, { ...result, json: undefined }])) };
    const sourceRecord = sourceMarkdown(themes, atom.activePacks);
    mkdirSync(output, { recursive: true });
    for (const [id, result] of Object.entries(themes)) writeFileSync(join(output, `${id}.json`), result.json);
    writeFileSync(join(output, 'LICENSES.txt'), licenses);
    writeFileSync(join(output, 'sources.json'), JSON.stringify(records, null, 2) + '\n');
    writeFileSync(join(output, 'SOURCES.md'), sourceRecord);
    for (const [id, result] of Object.entries(themes)) console.log(id, JSON.stringify(result.counts));
  } finally {
    window.close();
    rmSync(temporary, { recursive: true, force: true });
  }
}

function sourceMarkdown(themes, packs) {
  const table = Object.entries(themes).map(([id, { counts: c }]) => `| ${id} | ${c.icons} | ${c.fileNames} | ${c.fileExtensions} | ${c.folderNames} | ${c.folderNamesExpanded} | ${c['light.fileNames']} / ${c['light.fileExtensions']} / ${c['light.folderNames']} / ${c['light.folderNamesExpanded']} | ${c.sourceSvgBytes} | ${c.bundledSvgBytes} | ${c.jsonBytes} |`).join('\n');
  const aliases = Object.entries(atomAssetAliases).map(([missing, replacement]) => `| \`${missing}\` | \`${replacement}\` |`).join('\n');
  return `# Bundled file icon theme sources

Generated by \`node scripts/generate-file-icons.mjs\` (Node.js 22+, pinned \`jsdom\` / \`svgo\` development dependencies, and \`tar\`). Optional \`--cache-dir DIRECTORY\` reuses downloaded archives after checksum verification. No upstream code is executed or installed. Output ordering, ID prefixes and contents are deterministic; there are no generation timestamps.

## Pinned primary inputs

${Object.entries(inputs).map(([id, input]) => `- **${id}**: [${input.revision}](${input.url}); archive SHA-256 \`${input.sha256}\`.`).join('\n')}

The Atom extension's \`.gitmodules\` points \`iconGenerator\` to \`https://github.com/mallowigi/iconGenerator.git\`. Its [pinned git tree](https://api.github.com/repos/AtomMaterialUI/a-file-icon-vscode/git/trees/${inputs.atom.revision}) records the exact generator gitlink above, not a floating branch.

Material's distributed \`dist/material-icons.json\` is consumed as data. Atom has no committed generated file-icon theme: its literal \`src/icons/files/**\` and \`folders/**\` constants are parsed without evaluating TypeScript. List order follows \`fileIcons.ts\` and \`folderIcons.ts\`. Atom uses its default specific folder theme and active packs \`${packs.join('`, `')}\`.

All active filename, extension and folder associations are retained, including parent-path keys. Inactive optional packs, VS Code language-ID-only maps, root-only folder icons, extension code, the product-icon font, previews and unreferenced assets are not bundled. Identical optimized SVGs share one named resource; source-to-runtime aliases remain in \`sources.json\`. Repeated closed/open folder associations share \`expandedIcons\` pairs, with exceptional keys retained explicitly. Light overrides identical to their base association are omitted.

## Counts and uncompressed bytes

| Theme | SVGs | Filenames | Extensions | Folders | Expanded folders | Light filenames / extensions / folders / expanded | Original SVG bytes | Bundled SVG bytes | Runtime JSON bytes |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |
${table}

Counts follow lowercase normalization and removal of leading dots from extension keys; association counts are effective coverage before redundant storage is removed. Runtime SVG counts: ${themes.material.counts.runtimeIcons} Material / ${themes.atom.counts.runtimeIcons} Atom. Exact normalized-key collisions, icon aliases, per-SVG source paths, SHA-256 digests and license coverage are retained in \`sources.json\`. Bytes are UTF-8 before production compression; production userscript growth must be measured from the actual build separately.

## Artwork and light variants

Only resources reachable from active maps/defaults, including light/open variants, are retained. The generator validates XML, allowlists SVG elements, and rejects scripts, event handlers, foreign namespaces/objects, external hrefs/URLs and CSS imports/escapes. SVGO 4.1.0 optimizes validated artwork at four-digit precision without arc fitting, transform baking or path merging, removes redundant attributes and unused IDs, then the output is validated again and local fragment IDs receive short, theme-scoped prefixes. Duplicate upstream IDs retain first-ID DOM semantics. Comments are consolidated into \`LICENSES.txt\`; a viewBox is preserved or derived from dimensions when upstream omitted it. JavaScript remains unminified; no binary encoding, decompression, remote images, stylesheets or fonts are introduced.

Material light/open variants follow its distributed map. Atom's \`_dark\` SVGs have light foregrounds for dark backgrounds; unsuffixed SVGs have dark foregrounds for light backgrounds. Its upstream file generator assigns \`_dark\` to both normal and light maps. This adapter retains the intended distinct artwork: normal uses \`_dark\`, light uses unsuffixed SVGs for associations marked \`light: true\`. Other associations retain upstream order and overwrite behavior.

Atom's \`assets/icons/files/denizen.svg\` (\`.dsc\`) contains its original D text glyph using Arial/sans-serif system fallback. This one system-text icon is preserved, not replaced, downloaded or converted into an embedded font; its appearance can vary with installed system fonts. No runtime font resource is requested or bundled.

## Repairs of defects in the pinned Atom inputs

The extension references these absent source paths. Existing same-theme artwork supplies explicit aliases/fallbacks; no filename/extension/folder key is removed:

| Missing source | Real source used |
| --- | --- |
${aliases}

The empty/profile/skeleton names are spelling aliases to actual matching plural-named artwork. There is no separate Q# dark variant or Plastic expanded variant in this pin, so the existing Q# and closed Plastic artwork is reused. Zod artwork is absent entirely; those keys use Atom's generic closed/open folders.

\`assets/icons/files/duc.svg\` has one dangling mask reference, \`#path-1-outside-1_2945_74563\`. SVG missing-mask semantics make that single path invisible. The generator omits that invisible branch and retains its duplicated visible unmasked paths; the exact operation is recorded in \`sources.json\`. Other unresolved references are rejected.

## License coverage

\`LICENSES.txt\` contains four complete, distinct MIT notices for the production userscript banner:

1. **Material package LICENSE** — Copyright (c) 2025 Material Extensions. Covers all ${themes.material.counts.icons} included Material SVGs and the distributed mappings.
2. **Atom extension LICENSE.md** — Copyright (c) 2023 Elior "Mallowigi" Boukhobza and Philipp "PKief" Kief. Covers extension mapping data. The source filename is \`LICENSE.md\`, not \`LICENSE\`.
3. **iconGenerator root LICENSE** — Copyright (c) 2017-2019 Elior Boukhobza. Retained for the pinned asset repository.
4. **SVG-level artwork notice** — Copyright (c) 2015-2024 Elior "Mallowigi" Boukhobza. Verified in **every one of the ${themes.atom.counts.embeddedLicenseCount} included Atom SVGs**, rather than assuming the extension license alone covers submodule artwork. Comment decoration is removed but the full notice text is retained once. No other asset-level copyright/license notice occurs in included resources.

No font or unrelated third-party asset is redistributed. Theme names and product logos remain the property of their respective owners; an artwork license does not confer trademark rights.
`;
}

await main();
