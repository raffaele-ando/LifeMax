/* Un interruttore: acceso o spento, e vale subito. */
import type { Nativo } from './Tasto';

export function Interruttore({ acceso, etichetta, piu, onCambia, ...resto }: Omit<Nativo, 'onClick' | 'children' | 'aria-label'> & {
  acceso: boolean; etichetta: string; piu?: string | undefined; onCambia: () => void;
}) {
  return <button {...resto} type="button" className={'interr' + (piu ? ' ' + piu : '') + (acceso ? ' on' : '')} role="switch" aria-checked={acceso} aria-label={etichetta} onClick={onCambia}><i /></button>;
}
