// The sidebar's namespace tree, as pure functions: built from the sidebar query's records
// and sorted the way a reader expects a table of contents to read.
//
// Order: an entry's frontmatter `order` first (ascending), then everything without one,
// each group by its label — the title the row shows, else the file name. A folder that is
// also an entry (`guide.md` beside `guide/`) takes that entry's order and title. Sorting by
// raw file name put a `home.mdx` with `order: 0` between "guide" and "install".

import { contentDir } from './content';
import { plainLabel } from './queries';
import type { SidebarRecord } from './queries';

export interface TreeNode {
  name: string;
  key?: string; // leaf entry key
  title?: string;
  order?: number;
  children: Record<string, TreeNode>;
}

function insert(root: TreeNode, { path, title, order }: SidebarRecord) {
  const rel = path.replace(contentDir(), '').replace(/\.mdx?$/, '');
  const parts = rel.split('/');
  let node = root;
  parts.forEach((part, i) => {
    const leaf = i === parts.length - 1;
    node.children[part] = node.children[part] || { name: part, children: {} };
    node = node.children[part];
    if (leaf) {
      node.key = path;
      node.title = title;
      node.order = order;
    }
  });
}

/** The tree over every record. */
export function buildSidebarTree(rows: readonly SidebarRecord[]): TreeNode {
  const root: TreeNode = { name: '', children: {} };
  rows.forEach((r) => insert(root, r));
  return root;
}

/** What a row is sorted by after `order`: the plain title it shows, else its name. */
function sortLabel(node: TreeNode): string {
  return (node.title ? plainLabel(node.title) : '') || node.name;
}

/** A node's child keys in display order. */
export function sortedChildKeys(node: TreeNode): string[] {
  return Object.keys(node.children).sort((ka, kb) => {
    const a = node.children[ka];
    const b = node.children[kb];
    if (a.order !== undefined || b.order !== undefined) {
      if (a.order === undefined) return 1;
      if (b.order === undefined) return -1;
      if (a.order !== b.order) return a.order - b.order;
    }
    return sortLabel(a).localeCompare(sortLabel(b), undefined, { sensitivity: 'base', numeric: true }) || (ka < kb ? -1 : ka > kb ? 1 : 0);
  });
}
