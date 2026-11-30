// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PRINT_OPEN_DEADLINE_MS } from '../lib/print';
import PrintAction from './PrintAction';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let el: HTMLElement;
let root: Root;
const button = () => el.querySelector<HTMLButtonElement>('button')!;
const status = () => el.querySelector('[role="status"]');
const ignored = () => undefined;
const opens = () => void window.dispatchEvent(new Event('beforeprint'));
const click = () => act(async () => button().click());
const passDeadline = () => act(async () => void (await vi.advanceTimersByTimeAsync(PRINT_OPEN_DEADLINE_MS)));

beforeEach(async () => {
  vi.useFakeTimers();
  el = document.createElement('div');
  document.body.appendChild(el);
  root = createRoot(el);
  await act(async () => root.render(<PrintAction />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  el.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('PrintAction', () => {
  it('stays in place and says what it is waiting for', async () => {
    vi.spyOn(window, 'print').mockImplementation(ignored);
    expect(button().textContent).toBe('Print');
    await click();
    expect(button().textContent).toBe('Opening print…');
    expect(button().getAttribute('aria-busy')).toBe('true');
    expect(button().disabled).toBe(true);
    await passDeadline();
    expect(button().textContent).toBe('Print');
    expect(button().disabled).toBe(false);
  });

  it('announces a refusal, and a later success clears it', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(ignored);
    await click();
    expect(status()).toBeNull();
    await passDeadline();
    expect(status()?.textContent).toContain('print dialog');
    print.mockImplementation(opens);
    await click();
    expect(status()).toBeNull();
    expect(button().textContent).toBe('Print');
  });

  it('shows a throwing print() as refused, and logs it', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(ignored);
    const boom = new Error('no printer');
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw boom;
    });
    await click();
    expect(status()).not.toBeNull();
    expect(logged).toHaveBeenCalledWith('grove: print() failed', boom);
  });
});
