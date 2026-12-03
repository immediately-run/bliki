// The bundles nested inside this one (R3-1406). The corpus scan finds them and leaves their
// files out of the index, so "not in the index" no longer means "does not exist": a surface
// that judges a path by the index asks here too.
import { createContext, useContext } from 'react';

const NONE: readonly string[] = [];

/** The scan's nested bundles: absolute directories, trailing slash. Empty in a fork. */
export const NestedBundlesContext = createContext<readonly string[]>(NONE);

/** The nested bundle `path` is, or lies in; null when it belongs to this bundle. */
export function nestedBundleOf(path: string, nested: readonly string[]): string | null {
  return nested.find((dir) => path === dir.slice(0, -1) || path.startsWith(dir)) ?? null;
}

/** {@link nestedBundleOf} against the running scan. */
export function useNestedBundleOf(path: string | null): string | null {
  const nested = useContext(NestedBundlesContext);
  return path === null ? null : nestedBundleOf(path, nested);
}
