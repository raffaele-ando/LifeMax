import { useLayoutEffect, useRef } from 'react';
import { mostraStato } from '../gesti/icone';
import { disegnoDi, gradino, tratto } from '../grafica/icone';
import type { NomeSegno } from '../grafica/icone';

/* L'ICONA, senza niente attorno: l'<svg> è figlio diretto di chi la contiene. È
   l'unico punto dell'app in cui entra dell'SVG già scritto. */
/* `acceso` si dà solo dove è uno stato vero (la voce della barra, la linguetta, un
   interruttore): l'icona allora resta accesa finché lo è. Negli altri posti si muove una
   volta quando la si tocca, e ci pensa `gesti/icone.ts`. */
export function Segno({ nome, dim = 15, piu, acceso }: { nome?: NomeSegno | undefined; dim?: number | undefined; piu?: string | undefined; acceso?: boolean | undefined }) {
  const io = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => { if (io.current && acceso !== undefined) mostraStato(io.current, acceso); }, [nome, acceso]);
  if (!nome) return null;
  const s = gradino(dim);
  return <svg key={nome} ref={io} data-n={nome} data-stato={acceso === undefined ? undefined : acceso ? 'acceso' : 'riposo'} className={'ico' + (piu ? ' ' + piu : '')} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tratto(s)}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={disegnoDi(nome)} />;
}
