/* UN'ORA CHE SI SALVA QUANDO È SCELTA, non a ogni cifra. Il valore che arriva da
   fuori entra nel campo solo se non ci si sta scrivendo: rifare il campo sotto al
   dito chiuderebbe l'orologio del telefono. */
import { useEffect, useRef } from 'react';
import { usaCambioNativo } from './nativo';

export function CampoOra({ valore, onScelta, ...resto }: {
  valore: string; onScelta: (ora: string, campo: HTMLInputElement) => void; id?: string; className: string; 'aria-label'?: string; [dato: `data-${string}`]: string | undefined;
}) {
  const rif = useRef<HTMLInputElement>(null), fai = useRef(onScelta);
  fai.current = onScelta;
  usaCambioNativo(rif, (n) => { const c = n as HTMLInputElement; fai.current(c.value, c); });
  useEffect(() => { const c = rif.current; if (c && c.value !== valore && c !== document.activeElement) c.value = valore; }, [valore]);
  return <input type="time" ref={rif} defaultValue={valore} {...resto} />;
}
