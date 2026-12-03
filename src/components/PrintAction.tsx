import { usePrintAction } from '../hooks/usePrintAction';
import Icon from './Icon';

// The entry header's Print control. It prints the page Grove is showing.
export default function PrintAction() {
  const { state, print } = usePrintAction();
  const opening = state === 'opening';
  return (
    <>
      <button className="grove-print-affordance" type="button" disabled={opening} aria-busy={opening} onClick={print}>
        <Icon name="printer" />
        {opening ? 'Opening print…' : 'Print'}
      </button>
      {state === 'refused' ? (
        <span className="grove-print-refused" role="status">
          The browser didn’t open its print dialog for this page.
        </span>
      ) : null}
    </>
  );
}
