/* ATTIVITÀ — i due lavori: svuotare la coda delle note appena scritte, e
   scegliere cosa fare da una lista. Le abitudini stanno accanto. */
import { Linguetta } from '../componenti/Tasto';
import { useEffect, useRef } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Testa } from '../componenti/componenti';
import { LM } from '../dati/dati';
import { schermo } from '../app/stato';
import { animaIngresso } from '../app/fogli';
import { render } from '../app/app';
import { DaSistemare } from './attivita/DaSistemare';
import { DaFare } from './attivita/DaFare';
import { Abitudini } from './attivita/Abitudini';

/* ---------------------------------------------------------------- LE LINGUETTE
   La prima esiste solo finché c'è una coda da svuotare: una destinazione
   sempre a zero è una parola in più da scartare ogni volta. */
type Tab = 'sistemare' | 'dafare' | 'abitudini';
const quante = (n: number) => (n ? <span className="att-badge">{n}</span> : null);

/* «Da sistemare» esiste solo con una coda da svuotare: se ci si stava dentro e la
   coda finisce, si scivola su «Da fare» */
function linguettaAperta(coda: number): Tab {
  const t = schermo.att.tab as Tab | undefined;
  return t && (t !== 'sistemare' || coda) ? t : coda ? 'sistemare' : 'dafare';
}
/* stanno nella riga in cima (cornice/TestaPorta.tsx) */
export function LingueAttivita() {
  const s = usaLM((lm) => lm.load()), n = s.inbox.length, quale = linguettaAperta(n);
  const vai = (t: Tab) => { schermo.att.tab = t; render(); };
  return (
    <div id="att-tabs" className={'segmenti sez-nav tabs-fisse' + (n ? '' : ' tabs-due') + ' att-tabs'}>
      {n ? <Linguetta data-att="sistemare" ico="inbox" attiva={quale === 'sistemare'} conta={quante(n)} onClick={() => vai('sistemare')}>Da sistemare</Linguetta> : null}
      <Linguetta data-att="dafare" ico="daFare" attiva={quale === 'dafare'} conta={quante(s.backlog.length)} onClick={() => vai('dafare')}>Da fare</Linguetta>
      <Linguetta data-att="abitudini" ico="refresh" attiva={quale === 'abitudini'} conta={quante(LM.abitudiniDiOggi().filter((h) => !h.fatti[LM.todayKey()]).length)} onClick={() => vai('abitudini')}>Abitudini</Linguetta>
    </div>
  );
}

/* ------------------------------------------------------------------ LA SCHERMATA */
export default function Attivita() {
  const s = usaLM((lm) => lm.load()), nInbox = s.inbox.length, quale = linguettaAperta(nInbox);
  useEffect(() => { schermo.att.tab = quale; }, [quale]);

  /* il corpo entra quando cambia linguetta */
  const corpo = useRef<HTMLDivElement>(null);
  const vistaPrima = useRef<Tab | null>(null);
  useEffect(() => {
    /* anche al primo disegno: nel codice di prima la linguetta mostrata
       partiva indefinita, quindi il corpo entrava. Saltarlo qui voleva dire
       che la prima apertura non si muoveva e tutte le altre sì — una
       differenza che si vede. */
    if (corpo.current && vistaPrima.current !== quale) animaIngresso(corpo.current);
    vistaPrima.current = quale;
  }, [quale]);

  return (
    <>
      <Testa titolo="Attività" giaNellaNav />
      <div id="att-corpo" ref={corpo}>
        {quale === 'sistemare' && nInbox ? <DaSistemare st={s} /> : null}
        {quale === 'dafare' ? <DaFare st={s} /> : null}
        {quale === 'abitudini' ? <Abitudini st={s} /> : null}
      </div>
    </>
  );
}
