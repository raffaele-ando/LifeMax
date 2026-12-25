/* Le frecce per tornare indietro nel tempo, uguali per ogni grafico. */
import type { Giorno } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';

const mese = (k: string) => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1).toLocaleDateString('it-IT', { month: 'short' });

export function SfogliaTempo({ id, da, a, prima, dopo, onVai }: {
  id: string; da: Giorno; a: Giorno; prima: boolean; dopo: boolean; onVai: (verso: 1 | -1) => void;
}) {
  return (
    <div className="tempo-nav" id={id}>
      <button className="icona-btn" data-t="1" aria-label="Periodo precedente" disabled={!prima} onClick={() => onVai(1)}><Segno nome="chevronGiu" /></button>
      <span>{mese(da) + (da.slice(0, 4) !== a.slice(0, 4) ? ' ' + da.slice(0, 4) : '') + (da.slice(0, 7) !== a.slice(0, 7) ? ' – ' + mese(a) : '') + ' ' + a.slice(0, 4)}</span>
      <button className="icona-btn" data-t="-1" aria-label="Periodo successivo" disabled={!dopo} onClick={() => onVai(-1)}><Segno nome="chevronGiu" /></button>
    </div>
  );
}
