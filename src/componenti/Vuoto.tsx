/* IL VUOTO, scritto una volta sola: disegno, che cos'è, che cosa farci e al
   massimo un tasto. Dire lo stato, insegnare qualcosa, dare la strada
   (Nielsen Norman Group). */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Disegno } from './componenti';

export function Vuoto({ illo, titolo, frase, tasto }: {
  illo: () => string; titolo: ReactNode; frase?: ReactNode; tasto?: ReactNode;
}) {
  /* ogni disegno ha il suo gradiente con un nome suo: si crea una volta sola */
  const [svg] = useState(illo);
  return (
    <div className="vuoto">
      <Disegno svg={svg} /><b>{titolo}</b>
      {frase ? <p>{frase}</p> : null}
      {tasto ? <div className="vuoto-azione">{tasto}</div> : null}
    </div>
  );
}
