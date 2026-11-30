import { useEffect, useRef, useState } from 'react';
import { requestPrint } from '../lib/print';

export type PrintActionState = 'idle' | 'opening' | 'refused';

/** The Print control's state, and the handler that drives it. */
export function usePrintAction(): { state: PrintActionState; print: () => void } {
  const [state, setState] = useState<PrintActionState>('idle');
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const print = () => {
    setState('opening');
    const settle = (next: PrintActionState) => {
      if (mounted.current) setState(next);
    };
    requestPrint(window).then(
      (outcome) => settle(outcome === 'opened' ? 'idle' : 'refused'),
      (e: unknown) => {
        console.error('grove: print() failed', e);
        settle('refused');
      },
    );
  };
  return { state, print };
}
