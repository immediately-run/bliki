// Opening the browser's print dialog for this frame, and finding out whether it opened.
//
// A print started here prints Grove's own document. One started from the host page prints
// the host's, in which Grove is an iframe at its on-screen size.

/** How long `print()` may take to announce itself. `beforeprint` is dispatched before the
 *  dialog opens, so a frame that is allowed to print answers well inside this. */
export const PRINT_OPEN_DEADLINE_MS = 1_000;

export type PrintOutcome = 'opened' | 'refused';

/**
 * Print `win`. A sandboxed frame without `allow-modals` ignores `print()` without
 * throwing, so the `beforeprint` event is the only evidence that a dialog opened.
 */
export function requestPrint(win: Window): Promise<PrintOutcome> {
  return new Promise((resolve, reject) => {
    const settle = (finish: () => void) => {
      clearTimeout(timer);
      win.removeEventListener('beforeprint', onBeforePrint);
      finish();
    };
    const onBeforePrint = () => settle(() => resolve('opened'));
    const timer = setTimeout(() => settle(() => resolve('refused')), PRINT_OPEN_DEADLINE_MS);
    win.addEventListener('beforeprint', onBeforePrint);
    try {
      win.print();
    } catch (e) {
      settle(() => reject(e));
    }
  });
}
