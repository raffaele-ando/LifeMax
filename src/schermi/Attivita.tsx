/* ATTIVITÀ — i due lavori: svuotare la coda delle note appena scritte, e
   scegliere cosa fare da una lista. Le abitudini stanno accanto. */
import type { NomeSegno } from '../grafica/icone';
import { useEffect, useRef } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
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
function Linguetta({ id, ico, eti, n, attiva, onScegli }: {
  id: Tab; ico: NomeSegno; eti: string; n: number; attiva: boolean; onScegli: (t: Tab) => void;
}) {
  return (
    <button data-att={id} className={attiva ? 'attivo' : ''} onClick={() => onScegli(id)}>
      <span className="seg-ico"><Segno nome={ico} acceso={attiva} /></span>
      <span className="seg-eti">{eti}</span>
      {n ? <span className="att-badge">{n}</span> : null}
    </button>
  );
}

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
      {n ? <Linguetta id="sistemare" ico="inbox" eti="Da sistemare" n={n} attiva={quale === 'sistemare'} onScegli={vai} /> : null}
      <Linguetta id="dafare" ico="daFare" eti="Da fare" n={s.backlog.length} attiva={quale === 'dafare'} onScegli={vai} />
      <Linguetta id="abitudini" ico="refresh" eti="Abitudini" n={LM.abitudiniDiOggi().filter((h) => !h.fatti[LM.todayKey()]).length} attiva={quale === 'abitudini'} onScegli={vai} />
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
