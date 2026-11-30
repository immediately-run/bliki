// @vitest-environment jsdom
// The window here is jsdom's own, so listeners and dispatch are real; only `print` is
// replaced, because jsdom has no print dialog.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRINT_OPEN_DEADLINE_MS, requestPrint } from './print';

let added: ReturnType<typeof vi.spyOn>;
let removed: ReturnType<typeof vi.spyOn>;
const count = (spy: ReturnType<typeof vi.spyOn>) => spy.mock.calls.filter((c: unknown[]) => c[0] === 'beforeprint').length;

beforeEach(() => {
  vi.useFakeTimers();
  added = vi.spyOn(window, 'addEventListener');
  removed = vi.spyOn(window, 'removeEventListener');
});
afterEach(() => {
  // Every path gives back its one listener and its timer.
  expect(count(added)).toBe(1);
  expect(count(removed)).toBe(1);
  expect(vi.getTimerCount()).toBe(0);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('requestPrint', () => {
  it('answers opened when print() announces itself', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => void window.dispatchEvent(new Event('beforeprint')));
    await expect(requestPrint(window)).resolves.toBe('opened');
  });

  it('answers opened when the announcement comes after print() returns', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const outcome = requestPrint(window);
    await vi.advanceTimersByTimeAsync(PRINT_OPEN_DEADLINE_MS - 1);
    window.dispatchEvent(new Event('beforeprint'));
    await expect(outcome).resolves.toBe('opened');
  });

  it('answers refused when print() is ignored, as in a frame without allow-modals', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const outcome = requestPrint(window);
    await vi.advanceTimersByTimeAsync(PRINT_OPEN_DEADLINE_MS);
    await expect(outcome).resolves.toBe('refused');
  });

  it('rejects when print() throws', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('no printer');
    });
    await expect(requestPrint(window)).rejects.toThrow('no printer');
  });
});
