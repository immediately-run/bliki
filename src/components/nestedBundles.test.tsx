// @vitest-environment jsdom
// R3-1406 review, round 1: the index leaves a nested bundle's files out, so the two surfaces
// that judge a path by the index must not call them absent. The index is the real scan over
// the markers neumark/reports ships.
import { describe, it, expect, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { TinkerableContext } from '@immediately-run/sdk/TinkerableContext';
import { resetContentRoot, setContentRoot } from '../lib/contentRoot';
import { createCorpusScan, type ScanFs } from '../lib/corpusScan';
import { NestedBundlesContext } from '../lib/nestedBundles';
import { GroveShellContext, type GroveShell } from '../lib/shell';
import { EntryContext } from '../hooks/useEntryKey';
import PageView from './PageView';
import WikiLink from './WikiLink';

const { promises: nodeFs } = createRequire(import.meta.url)('node:fs') as typeof import('node:fs');
const ROOT = `${join(__dirname, '../lib/__fixtures__/nested-bundles')}/`;
const HOME = `${ROOT}home.mdx`;

async function render(node: ReactNode, via: 'repo-load' | 'task' = 'repo-load'): Promise<HTMLElement> {
  setContentRoot(ROOT, { via });
  const scan = createCorpusScan(ROOT, nodeFs as unknown as ScanFs, { flushMs: 0 });
  await scan.done;
  const { metadata, nestedBundles } = scan.snapshot();
  const value = {
    outerHref: 'https://immediately.run/present/github/o/r/main/',
    navigationState: { mode: 'present', namespace: 'o', provider: 'github', repository: 'r', ref: 'main', sandboxPath: '/', hash: '', search: '' },
    routingSpec: { routes: [] },
    filesMetadata: metadata,
  };
  const container = document.createElement('div');
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(
      <NestedBundlesContext value={nestedBundles}>
        <EntryContext.Provider value={{ entryKey: HOME }}>
          <TinkerableContext.Provider value={value as never}>{node}</TinkerableContext.Provider>
        </EntryContext.Provider>
      </NestedBundlesContext>,
    );
  });
  return container;
}

afterEach(() => resetContentRoot());

describe('a link into a nested bundle', () => {
  it.each(['./startup-credits/home.mdx', './startup-credits', '/startup-credits/home.mdx', './startup-credits/new.mdx'])(
    '%s stays live',
    async (href) => {
      const el = await render(<WikiLink href={href}>x</WikiLink>);
      expect(el.querySelector('a[data-state="ok"]')?.getAttribute('href')).toContain('/startup-credits');
      expect(el.querySelector('[data-state="broken"]')).toBeNull();
    },
  );

  it.each(['./startup-credits-old/home.mdx', './missing.mdx'])('%s is still broken', async (href) => {
    const el = await render(<WikiLink href={href}>x</WikiLink>);
    expect(el.querySelector('[data-state="broken"]')).not.toBeNull();
  });
});

describe('a page in a nested bundle', () => {
  const page = (entryKey: string, via?: 'repo-load' | 'task') =>
    render(
      <GroveShellContext.Provider
        value={{ entryKey, missing: true, writable: true, openEditor: () => {}, directory: { status: 'none' } } as unknown as GroveShell}
      >
        <PageView />
      </GroveShellContext.Provider>,
      via,
    );

  it('is named as another bundle\'s, with nothing offering to create it', async () => {
    const el = await page(`${ROOT}startup-credits/home.mdx`);
    expect(el.textContent).toContain('This page is in another bundle, /startup-credits/.');
    expect(el.textContent).not.toContain('Create it');
    expect(el.textContent).not.toContain('doesn’t exist');
  });

  it('offers a reload only where the host loaded the repo, never in a task callee', async () => {
    const inner = `${ROOT}startup-credits/home.mdx`;
    expect((await page(inner)).textContent).toContain('Reload to open that bundle.');
    expect((await page(inner, 'task')).textContent).not.toContain('Reload');
  });

  it('a page missing from this bundle keeps the 404', async () => {
    const el = await page(`${ROOT}missing.mdx`);
    expect(el.textContent).toContain('Create it');
  });
});
