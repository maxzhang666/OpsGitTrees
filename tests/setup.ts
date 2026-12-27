import { beforeEach, vi } from 'vitest';
import { resetGM } from './gm';
import { installIndexedDb } from './indexed-db';
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback(performance.now()), 0));
vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
const lockTails = new Map<string, Promise<unknown>>();
Object.defineProperty(navigator, 'locks', { configurable: true, value: {
  request(name: string, callback: () => Promise<unknown>) {
    const result = (lockTails.get(name) || Promise.resolve()).then(callback);
    lockTails.set(name, result.catch(() => undefined));
    return result;
  },
} });
beforeEach(() => {
  resetGM(); installIndexedDb(); document.body.replaceChildren(); document.head.replaceChildren(); history.replaceState(null, '', '/');
  for (const [dimension, size] of [['clientWidth', 280], ['clientHeight', 480]] as const) {
    const get = Object.getOwnPropertyDescriptor(Element.prototype, dimension)!.get!;
    vi.spyOn(Element.prototype, dimension, 'get').mockImplementation(function (this: Element) {
      const root = this.getRootNode();
      return this.classList.contains('viewport') && root instanceof ShadowRoot && root.host.id === 'opsgittrees' ? size : get.call(this);
    });
  }
});
Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, writable: true, value(this: HTMLElement, options: ScrollToOptions | number, y?: number) {
  if (typeof options === 'number') { this.scrollLeft = options; this.scrollTop = y || 0; }
  else { if (options.top !== undefined) this.scrollTop = options.top; if (options.left !== undefined) this.scrollLeft = options.left; }
  this.dispatchEvent(new Event('scroll'));
} });
