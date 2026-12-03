import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * Whether the document is being printed, from `beforeprint` to `afterprint`.
 *
 * The browser lays the page out as soon as the `beforeprint` listeners return, so the
 * state is committed inside the listener; a batched update would land after the layout.
 */
export function usePrinting(): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => flushSync(() => setPrinting(false));
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return printing;
}
