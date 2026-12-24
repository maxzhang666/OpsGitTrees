import { observeSettings, readSettings, writeSettings } from '../settings';
import type { Settings } from '../types';

export interface SettingsController {
  readonly current: Readonly<Settings>;
  change(next: Settings): void;
  flush(): void;
  whenSaved(): Promise<boolean>;
  stop(): void;
}

export async function createSettingsController(onChange: (settings: Readonly<Settings>) => void, onError: () => void): Promise<SettingsController> {
  let current = await readSettings();
  const pendingSettings: Partial<Settings> = {};
  let writingSettings = false, stopped = false;
  let settingsTimer: ReturnType<typeof setTimeout> | undefined, lastWriteFailed = false;
  const savedWaiters: ((ok: boolean) => void)[] = [];
  function apply(next: Settings): void { current = next; onChange(next); }
  function settle(): void {
    if (writingSettings || Object.keys(pendingSettings).length) return;
    const ok = !lastWriteFailed; lastWriteFailed = false;
    for (const resolve of savedWaiters.splice(0)) resolve(ok);
  }
  function flush(): void {
    clearTimeout(settingsTimer);
    if (writingSettings || !Object.keys(pendingSettings).length) { settle(); return; }
    const changes = { ...pendingSettings }; writingSettings = true; lastWriteFailed = false;
    void writeSettings(changes).catch(() => { lastWriteFailed = true; if (!stopped) onError(); }).finally(() => {
      for (const key of Object.keys(changes) as (keyof Settings)[]) if (pendingSettings[key] === changes[key]) delete pendingSettings[key];
      writingSettings = false; flush();
    });
  }
  const stopObserving = observeSettings(next => apply({ ...next, ...pendingSettings }));
  try { apply({ ...await readSettings(), ...pendingSettings }); }
  catch (error) { stopObserving(); throw error; }
  return {
    get current() { return current; },
    change(next) {
      const immediate = current.side !== next.side || current.shortcutsEnabled !== next.shortcutsEnabled || current.language !== next.language || current.iconTheme !== next.iconTheme;
      if (current.collapsed !== next.collapsed) pendingSettings.collapsed = next.collapsed;
      if (current.width !== next.width) pendingSettings.width = next.width;
      if (current.side !== next.side) pendingSettings.side = next.side;
      if (current.shortcutsEnabled !== next.shortcutsEnabled) pendingSettings.shortcutsEnabled = next.shortcutsEnabled;
      if (current.language !== next.language) pendingSettings.language = next.language;
      if (current.iconTheme !== next.iconTheme) pendingSettings.iconTheme = next.iconTheme;
      apply(next); clearTimeout(settingsTimer);
      if (immediate) flush(); else settingsTimer = setTimeout(flush, 300);
    },
    flush,
    whenSaved() {
      if (!writingSettings && !Object.keys(pendingSettings).length) return Promise.resolve(true);
      return new Promise(resolve => savedWaiters.push(resolve));
    },
    stop() { stopped = true; stopObserving(); flush(); },
  };
}
