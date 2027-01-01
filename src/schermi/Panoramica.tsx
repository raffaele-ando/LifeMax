/* ANDAMENTO — la scheda che risponde a una domanda sola, e quattro sezioni. */
import { useEffect, useRef } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno } from '../componenti/Segno';
import { Testa } from '../componenti/Testa';
import { schermo } from '../app/stato';
import { animaIngresso } from '../app/fogli';
import { render } from '../app/app';
import { Eroe } from './andamento/Eroe';
import { Riepilogo } from './andamento/Riepilogo';
import { Aree } from './andamento/Aree';
import { Tendenze } from './andamento/Tendenze';
import { Diario } from './andamento/Diario';

const TITOLO: Record<string, string> = { aree: 'Aree', diario: 'Diario', andamento: 'Grafici' };

/* l'ultima sezione mostrata, anche fra una visita e l'altra: l'ingresso si anima
   solo quando cambia */
let mostrata = '';

export default function Panoramica() {
  usaLM();
  const quale = schermo.sezPlancia, corpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mostrata !== quale) animaIngresso(corpo.current);
    mostrata = quale;
  }, [quale]);
  const indietro = () => {
    schermo.sezPlancia = 'riepilogo';
    if (quale === 'diario') location.hash = '#/profilo'; else render();
  };
  /* LE LINGUETTE STANNO SOPRA A QUELLO CHE COMANDANO, e la scheda in cima è del
     Riepilogo: ripetuta su tutte e quattro occupava i primi quattrocento pixel, e
     la sezione scelta cominciava sotto la piega. */
  return (<>
    <Testa titolo="Andamento" piu="t-plancia" giaNellaNav />
    {quale === 'riepilogo' ? <Eroe /> : <>
      <button className="rit-indietro" onClick={indietro}><Segno nome="chevronGiu" /> {quale === 'diario' ? 'Profilo' : 'Andamento'}</button>
      <h1 className="rit-titolo">{TITOLO[quale] || 'Grafici'}</h1>
    </>}
    <div id="sez-corpo" ref={corpo}>
      {quale === 'riepilogo' ? <Riepilogo /> : quale === 'diario' ? <Diario /> : quale === 'aree' ? <Aree /> : <Tendenze />}
    </div>
  </>);
}
