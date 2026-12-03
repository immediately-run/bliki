// The sidebar tree's order (dibber docs, 2026-12-03): `order` first, then the label a row
// shows, with order-less entries after. The fixture is the dibber `docs/` bundle's shape:
// plain `.md` pages with `order`, and a `home.mdx` at `order: 0` that sorted by file name
// landed between "guide" and "install".
import { afterEach, describe, expect, it } from 'vitest';
import { APP_CONTENT_ROOT, setContentRoot } from './contentRoot';
import { sidebarQuery } from './queries';
import { buildSidebarTree, sortedChildKeys } from './sidebarTree';
import type { TreeNode } from './sidebarTree';

const ROOT = '/mnt/docs/';

const labels = (node: TreeNode): string[] => sortedChildKeys(node).map((k) => node.children[k].title || node.children[k].name);

describe('sortedChildKeys', () => {
  afterEach(() => setContentRoot(APP_CONTENT_ROOT));

  it('sorts by `order`, then title; entries without `order` follow, by title or name', () => {
    setContentRoot(ROOT);
    const fm = {
      [`${ROOT}checking.md`]: { title: 'Checking a store', order: 4 },
      [`${ROOT}current-state-field.md`]: { title: 'Keep where a ticket stands at the top', order: 3 },
      [`${ROOT}guide.md`]: { title: 'Guide', order: 1 },
      [`${ROOT}home.mdx`]: { title: 'Dibber', order: 0 },
      [`${ROOT}install.md`]: { title: 'Install', order: 2 },
      [`${ROOT}zebra.md`]: { title: 'Alpha, unordered' },
      [`${ROOT}aardvark.md`]: {},
      [`${ROOT}triage.md`]: { title: 'Triage', order: '5' }, // a string that is a number
      [`${ROOT}broken.md`]: { title: 'Broken order', order: 'soon' }, // no position
    };
    expect(labels(buildSidebarTree(sidebarQuery(fm)))).toEqual([
      'Dibber',
      'Guide',
      'Install',
      'Keep where a ticket stands at the top',
      'Checking a store',
      'Triage',
      'aardvark',
      'Alpha, unordered',
      'Broken order',
    ]);
  });

  it('ties on `order` fall back to the label, and a folder that is also an entry takes its order', () => {
    setContentRoot(ROOT);
    const fm = {
      [`${ROOT}b.md`]: { title: 'Beta', order: 1 },
      [`${ROOT}a.md`]: { title: 'Alpha', order: 1 },
      [`${ROOT}guide.md`]: { title: 'Guides', order: 0 },
      [`${ROOT}guide/one.md`]: { title: 'One' },
    };
    const tree = buildSidebarTree(sidebarQuery(fm));
    expect(sortedChildKeys(tree)).toEqual(['guide', 'a', 'b']);
  });
});
