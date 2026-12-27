import { GM_log } from '$';
type Timing = { calls: number; totalMs: number; maxMs: number; units: number };

const enabled = new URL(location.href).searchParams.get('opsgittrees_perf') === '1';
const timings = new Map<string, Timing>();
const counts = new Map<string, number>();
let lastFlush = performance.now();
let longTaskObserver: PerformanceObserver | undefined;

export function performanceDiagnosticsEnabled(): boolean { return enabled; }

export function countPerformance(name: string, amount = 1): void {
  if (!enabled || !amount) return;
  counts.set(name, (counts.get(name) || 0) + amount);
}

export function recordPerformanceTiming(name: string, durationMs: number, units = 0): void {
  if (!enabled) return;
  const timing = timings.get(name) || { calls: 0, totalMs: 0, maxMs: 0, units: 0 };
  timing.calls++;
  timing.totalMs += durationMs;
  timing.maxMs = Math.max(timing.maxMs, durationMs);
  timing.units += units;
  timings.set(name, timing);
}

export function measureSync<T>(name: string, units: number, operation: () => T): T {
  if (!enabled) return operation();
  const started = performance.now();
  try { return operation(); }
  finally { recordPerformanceTiming(name, performance.now() - started, units); }
}

export function measureAsync<T>(name: string, units: number, operation: () => Promise<T>): Promise<T> {
  if (!enabled) return operation();
  const started = performance.now();
  let pending: Promise<T>;
  try { pending = operation(); }
  catch (error) { recordPerformanceTiming(name, performance.now() - started, units); throw error; }
  return pending.then(
    value => { recordPerformanceTiming(name, performance.now() - started, units); return value; },
    error => { recordPerformanceTiming(name, performance.now() - started, units); throw error; },
  );
}

export function flushPerformanceDiagnostics(): void {
  if (!enabled || (!timings.size && !counts.size)) return;
  const now = performance.now();
  const rounded = (value: number) => Math.round(value * 100) / 100;
  const report = {
    intervalMs: rounded(now - lastFlush),
    timings: Object.fromEntries([...timings].map(([name, timing]) => [name, {
      calls: timing.calls,
      totalMs: rounded(timing.totalMs),
      maxMs: rounded(timing.maxMs),
      units: timing.units,
    }])),
    counts: Object.fromEntries(counts),
  };
  console.info('[OpsGitTrees perf]', report);
  GM_log('[OpsGitTrees perf] ' + JSON.stringify(report));
  timings.clear(); counts.clear(); lastFlush = now;
}

if (enabled) {
  if (typeof PerformanceObserver !== 'undefined') {
    try {
      longTaskObserver = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) recordPerformanceTiming('browser.longtask', entry.duration);
      });
      longTaskObserver.observe({ type: 'longtask', buffered: true });
    } catch { longTaskObserver = undefined; }
  }
  const interval = window.setInterval(flushPerformanceDiagnostics, 5000);
  const stop = window.setTimeout(() => window.clearInterval(interval), 60000);
  window.addEventListener('pagehide', () => {
    window.clearInterval(interval); window.clearTimeout(stop); longTaskObserver?.disconnect(); flushPerformanceDiagnostics();
  }, { once: true });
}
