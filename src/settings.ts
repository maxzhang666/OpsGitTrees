import { GM } from '$';
import type { Settings } from './types';

export const defaultSettings: Settings = { collapsed: false, width: 280, side: 'left', shortcutsEnabled: true, language: 'auto', iconTheme: 'default' };
const settingsKey = 'ogt:settings:v1';

function normalizeSettings(value?: Partial<Settings> | null): Settings {
  return { collapsed: typeof value?.collapsed === 'boolean' ? value.collapsed : false, width: typeof value?.width === 'number' && Number.isFinite(value.width) ? Math.max(200, Math.min(480, value.width)) : 280, side: value?.side === 'right' ? 'right' : 'left', shortcutsEnabled: value?.shortcutsEnabled !== false, language: value?.language === 'en' || value?.language === 'zh-CN' ? value.language : 'auto', iconTheme: value?.iconTheme === 'material' || value?.iconTheme === 'atom' ? value.iconTheme : 'default' };
}
export async function readSettings(): Promise<Settings> { return normalizeSettings(await GM.getValue<Partial<Settings>>(settingsKey, {})); }
export async function writeSettings(changes: Partial<Settings>): Promise<void> {
  await navigator.locks.request('opsgittrees:settings', async () => { await GM.setValue(settingsKey, { ...await readSettings(), ...changes }); });
}
export function observeSettings(listener: (settings: Settings) => void): () => void {
  let stopped = false;
  const registration = Promise.resolve(GM.addValueChangeListener<Partial<Settings>>(settingsKey, (_name, _old, value) => { if (!stopped) listener(normalizeSettings(value)); }));
  return () => { stopped = true; void registration.then(id => GM.removeValueChangeListener(id)); };
}
