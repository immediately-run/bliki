// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { usePrinting } from './usePrinting';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Probe() {
  return <i>{usePrinting() ? 'printing' : 'screen'}</i>;
}

const roots: Root[] = [];
async function mount(): Promise<{ text: () => string | null; root: Root }> {
  const el = document.createElement('div');
  const root = createRoot(el);
  roots.push(root);
  await act(async () => root.render(<Probe />));
  return { text: () => el.textContent, root };
}
afterEach(async () => {
  for (const r of roots.splice(0)) await act(async () => r.unmount());
});

describe('usePrinting', () => {
  it('has committed by the time the beforeprint listeners return', async () => {
    const a = await mount();
    expect(a.text()).toBe('screen');
    // Read between dispatch and act's flush: the browser lays out at this point.
    let during: string | null = null;
    act(() => {
      window.dispatchEvent(new Event('beforeprint'));
      during = a.text();
    });
    expect(during).toBe('printing');
    act(() => void window.dispatchEvent(new Event('afterprint')));
    expect(a.text()).toBe('screen');
  });

  it('serves two instances, and unmounting one leaves the other working', async () => {
    const a = await mount();
    const b = await mount();
    act(() => void window.dispatchEvent(new Event('beforeprint')));
    expect([a.text(), b.text()]).toEqual(['printing', 'printing']);
    act(() => void window.dispatchEvent(new Event('afterprint')));
    await act(async () => a.root.unmount());
    act(() => void window.dispatchEvent(new Event('beforeprint')));
    expect(b.text()).toBe('printing');
  });
});
