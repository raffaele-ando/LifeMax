/* Un interruttore: acceso o spento, e vale subito. */
export function Interruttore({ acceso, etichetta, id, dati, onCambia }: {
  acceso: boolean; etichetta: string; id?: string; dati?: Record<string, string>; onCambia: () => void;
}) {
  return <button className={'interr' + (acceso ? ' on' : '')} id={id} {...dati} role="switch" aria-checked={acceso} aria-label={etichetta} onClick={onCambia}><i /></button>;
}
