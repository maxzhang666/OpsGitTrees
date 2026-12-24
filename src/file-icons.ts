import { GM } from '$';
import manifest from './file-icon-themes/manifest.json';
import { readBlob, writeBlob } from './blob-store';
import { svgIcon } from './icons';
import type { FileIconTheme, TreeEntry } from './types';
import { countPerformance, measureAsync, measureSync } from './performance-diagnostics';

interface Associations {
  file: string;
  folder: string;
  folderExpanded?: string;
  fileNames: Record<string, string>;
  fileExtensions: Record<string, string>;
  folderNames: Record<string, string>;
  folderNamesExpanded: Record<string, string>;
}
interface Theme extends Associations { icons: Record<string, string>; expandedIcons: Record<string, string>; light?: Partial<Associations> }
type ThemeName = Exclude<FileIconTheme, 'default'>;
const themes: Partial<Record<ThemeName, Theme>> = {};
const pendingThemes = new Map<ThemeName, Promise<boolean>>();
const templates = { material: new Map<string, SVGElement>(), atom: new Map<string, SVGElement>() };
const svgNamespace = 'http://www.w3.org/2000/svg';

async function verifiedTheme(text: unknown, theme: ThemeName): Promise<Theme | undefined> {
  if (typeof text !== 'string' || text.length > manifest.themes[theme].bytes) return;
  const bytes = measureSync('icons.theme.encode', text.length, () => new TextEncoder().encode(text)), expected = manifest.themes[theme];
  if (bytes.length !== expected.bytes) return;
  const digest = await measureAsync('icons.theme.digest', bytes.length, () => crypto.subtle.digest('SHA-256', bytes));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  if (hash !== expected.sha256) return;
  return measureSync('icons.theme.parse', text.length, () => JSON.parse(text) as Theme);
}

async function readTheme(theme: ThemeName): Promise<boolean> {
  const key = 'ogt:icons:v1:' + theme, expected = manifest.themes[theme];
  try {
    const cached = await measureAsync('icons.theme.cache.get', 0, () => readBlob<{ sha256?: unknown; text?: unknown }>(key));
    if (cached?.sha256 === expected.sha256) {
      const data = await verifiedTheme(cached.text, theme);
      if (data) { countPerformance('icons.theme.cache.hit'); themes[theme] = data; return true; }
    }
  } catch { /* Cache access is optional; the selected theme can still be downloaded. */ }
  countPerformance('icons.theme.cache.miss');
  const url = 'https://cdn.jsdelivr.net/gh/maxzhang666/OpsGitTrees@' + manifest.revision + '/src/file-icon-themes/' + theme + '.json';
  const response = await measureAsync('icons.theme.download', 0, () => GM.xmlHttpRequest({ method: 'GET', url, headers: { Accept: 'application/json' }, responseType: 'text', anonymous: true, redirect: 'error', timeout: 15000 }));
  if (response.status < 200 || response.status >= 300 || response.finalUrl !== url) return false;
  const data = await verifiedTheme(response.responseText, theme);
  if (!data) return false;
  themes[theme] = data;
  try { await writeBlob(key, { sha256: expected.sha256, text: response.responseText }); } catch { /* Verified artwork remains usable in memory when storage is unavailable. */ }
  return true;
}

export function loadFileIconTheme(theme: FileIconTheme): Promise<boolean> {
  if (theme === 'default' || themes[theme]) return Promise.resolve(true);
  let pending = pendingThemes.get(theme);
  if (!pending) {
    pending = readTheme(theme).catch(() => false).finally(() => pendingThemes.delete(theme));
    pendingThemes.set(theme, pending);
  }
  return pending;
}

function association(theme: Theme, light: Partial<Associations> | undefined, map: 'fileNames' | 'fileExtensions' | 'folderNames' | 'folderNamesExpanded', key: string): string | undefined {
  const override = light?.[map];
  if (override && Object.hasOwn(override, key)) return override[key];
  if (Object.hasOwn(theme[map], key)) return theme[map][key];
  if (map === 'folderNamesExpanded' && Object.hasOwn(theme.folderNames, key)) return theme.expandedIcons[theme.folderNames[key]!];
  return undefined;
}

function resolve(theme: Theme, entry: TreeEntry, expanded: boolean, light?: Partial<Associations>): string {
  const name = entry.name.toLowerCase();
  const slash = entry.path.lastIndexOf('/');
  const parent = slash < 0 ? '' : entry.path.slice(entry.path.lastIndexOf('/', slash - 1) + 1, slash).toLowerCase() + '/';
  if (entry.type === 'tree') {
    if (expanded) {
      const opened = (parent && association(theme, light, 'folderNamesExpanded', parent + name)) || association(theme, light, 'folderNamesExpanded', name);
      if (opened) return opened;
    }
    const folder = (parent && association(theme, light, 'folderNames', parent + name)) || association(theme, light, 'folderNames', name);
    return folder || (expanded && (light?.folderExpanded || theme.folderExpanded)) || light?.folder || theme.folder;
  }
  const filename = (parent && association(theme, light, 'fileNames', parent + name)) || association(theme, light, 'fileNames', name);
  if (filename) return filename;
  for (let pass = parent ? 0 : 1; pass < 2; pass++) {
    for (let dot = name.indexOf('.'); dot >= 0; dot = name.indexOf('.', dot + 1)) {
      const suffix = name.slice(dot + 1);
      const extension = association(theme, light, 'fileExtensions', pass === 0 ? parent + suffix : suffix);
      if (extension) return extension;
    }
  }
  return light?.file || theme.file;
}

export function fileIcon(entry: TreeEntry, theme: FileIconTheme, expanded = false): SVGElement {
  const folder = entry.type === 'tree';
  if (entry.type === 'commit' || entry.mode === '120000') return svgIcon('link', 'file-icon');
  const className = 'file-icon' + (folder ? ' folder-icon' : '');
  if (theme === 'default') return svgIcon(folder ? 'folder' : 'file', className);
  const data = themes[theme];
  if (!data) return svgIcon(folder ? 'folder' : 'file', className);
  const normalId = resolve(data, entry, expanded);
  const lightId = data.light ? resolve(data, entry, expanded, data.light) : normalId;
  const key = normalId + '\0' + lightId;
  let template = templates[theme].get(key);
  if (!template) {
    const fallback = folder ? data.folder : data.file;
    const normal = Object.hasOwn(data.icons, normalId) ? data.icons[normalId] : data.icons[fallback];
    if (!normal) return svgIcon(folder ? 'folder' : 'file', className);
    const parser = new DOMParser();
    template = document.importNode(parser.parseFromString(normal, 'image/svg+xml').documentElement, true) as unknown as SVGElement;
    const light = lightId !== normalId && Object.hasOwn(data.icons, lightId) ? data.icons[lightId] : undefined;
    if (light && light !== normal) {
      const pair = document.createElementNS(svgNamespace, 'svg');
      pair.setAttribute('viewBox', '0 0 24 24');
      const lightIcon = document.importNode(parser.parseFromString(light, 'image/svg+xml').documentElement, true) as unknown as SVGElement;
      template.classList.add('file-icon-normal'); lightIcon.classList.add('file-icon-light');
      for (const variant of [template, lightIcon]) {
        variant.setAttribute('width', '24'); variant.setAttribute('height', '24');
        variant.style.width = '100%'; variant.style.height = '100%';
      }
      pair.append(template, lightIcon); template = pair;
    }
    template.classList.add('file-icon');
    if (folder) template.classList.add('folder-icon');
    template.setAttribute('aria-hidden', 'true'); template.setAttribute('focusable', 'false');
    templates[theme].set(key, template);
  }
  return template.cloneNode(true) as SVGElement;
}
