import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  history.replaceState(null, '', '/');
});
afterEach(() => vi.useRealTimers());

// Import after changing the URL: diagnostics snapshots the opt-in flag at module initialization.
it('keeps timing collection off unless the diagnostic query flag is present', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  const diagnostics = await import('../src/performance-diagnostics');
  expect(diagnostics.measureSync('tree.index.add', 1, () => 42)).toBe(42);
  diagnostics.flushPerformanceDiagnostics();
  expect(log).not.toHaveBeenCalled();
});

it('aggregates measured phases and counters for an explicitly enabled session', async () => {
  history.replaceState(null, '', '/?opsgittrees_perf=1');
  vi.useFakeTimers();
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  const diagnostics = await import('../src/performance-diagnostics');

  expect(diagnostics.measureSync('tree.index.add', 3, () => 'indexed')).toBe('indexed');
  await expect(diagnostics.measureAsync('cache.read', 5, async () => 'cached')).resolves.toBe('cached');
  diagnostics.countPerformance('cache.hit', 2);
  diagnostics.flushPerformanceDiagnostics();

  const report = log.mock.calls[0]?.[1] as { timings: Record<string, { calls: number; units: number; maxMs: number }>; counts: Record<string, number> };
  expect(report.timings['tree.index.add']).toMatchObject({ calls: 1, units: 3 });
  expect(report.timings['cache.read']).toMatchObject({ calls: 1, units: 5 });
  expect(report.timings['tree.index.add']!.maxMs).toBeGreaterThanOrEqual(0);
  expect(report.counts['cache.hit']).toBe(2);
  window.dispatchEvent(new Event('pagehide'));
});

it('samples browser long tasks when the Long Tasks API is available', async () => {
  history.replaceState(null, '', '/?opsgittrees_perf=1');
  let callback!: PerformanceObserverCallback;
  const observe = vi.fn(), disconnect = vi.fn();
  const original = globalThis.PerformanceObserver;
  vi.stubGlobal('PerformanceObserver', class {
    constructor(next: PerformanceObserverCallback) { callback = next; }
    observe = observe;
    disconnect = disconnect;
  });
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  try {
    const diagnostics = await import('../src/performance-diagnostics');
    callback({ getEntries: () => [{ duration: 87 } as PerformanceEntry] } as PerformanceObserverEntryList, {} as PerformanceObserver);
    diagnostics.flushPerformanceDiagnostics();
    const report = log.mock.calls[0]?.[1] as { timings: Record<string, { calls: number; maxMs: number }> };
    expect(report.timings['browser.longtask']).toMatchObject({ calls: 1, maxMs: 87 });
    expect(observe).toHaveBeenCalledWith({ type: 'longtask', buffered: true });
    window.dispatchEvent(new Event('pagehide'));
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    if (original) vi.stubGlobal('PerformanceObserver', original);
    else Reflect.deleteProperty(globalThis, 'PerformanceObserver');
  }
});
