/* IL VUOTO, scritto una volta sola: disegno, che cos'è, che cosa farci e al
   massimo un tasto. Dire lo stato, insegnare qualcosa, dare la strada
   (Nielsen Norman Group). */
import type { ComponentType, ReactNode } from 'react';

export function Vuoto({ illo: Illo, titolo, frase, tasto }: { illo: ComponentType; titolo: ReactNode; frase?: ReactNode; tasto?: ReactNode }) {
  return (
    <div className="vuoto">
      <Illo /><b>{titolo}</b>
      {frase ? <p>{frase}</p> : null}
      {tasto ? <div className="vuoto-azione">{tasto}</div> : null}
    </div>
  );
}
