/* ATTIVITÀ — i due lavori: svuotare la coda delle note appena scritte, e
   scegliere cosa fare da una lista. Le abitudini stanno accanto. */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
import { LM } from '../dati/dati';
import { schermo } from '../app/stato';
import { animaIngresso } from '../app/fogli';
import { DaSistemare } from './attivita/DaSistemare';
import { DaFare } from './attivita/DaFare';
import { Abitudini } from './attivita/Abitudini';

/* ---------------------------------------------------------------- LE LINGUETTE
   La prima esiste solo finché c'è una coda da svuotare: una destinazione
   sempre a zero è una parola in più da scartare ogni volta. */
type Tab = 'sistemare' | 'dafare' | 'abitudini';
function Linguetta({ id, ico, eti, n, attiva, onScegli }: {
  id: Tab; ico: string; eti: string; n: number; attiva: boolean; onScegli: (t: Tab) => void;
}) {
  return (
    <button data-att={id} className={attiva ? 'attivo' : ''} onClick={() => onScegli(id)}>
      <span className="seg-ico"><Segno nome={ico} /></span>
      <span className="seg-eti">{eti}</span>
      {n ? <span className="att-badge">{n}</span> : null}
    </button>
  );
}

/* ------------------------------------------------------------------ LA SCHERMATA */
/* La fila delle linguette la crea il registro come figlia diretta di #vista,
   perché `sottoNav` la sposta appena dopo. Qui si dice solo com'è fatta.
   Il numero di note in coda decide fra tre linguette e due, e quello si sa
   solo leggendo i dati: per questo è una funzione. */
export const lingueAttivita = () => ({
  id: 'att-tabs',
  classi: 'segmenti sez-nav tabs-fisse' +
    (LM.load().inbox.length ? '' : ' tabs-due') + ' att-tabs'
});

export default function Attivita({ fila }: { fila: HTMLElement | null }) {
  const s = usaLM((lm) => lm.load());
  const nInbox = s.inbox.length;

  /* «Da sistemare» esiste solo con una coda da svuotare: se ci si stava
     dentro e la coda finisce, si scivola su «Da fare» invece di restare su
     una linguetta che non c'è più */
  const ammessi: Record<string, boolean> = { dafare: true, abitudini: true, sistemare: nInbox > 0 };
  const [tab, setTab] = useState<Tab>(() => {
    const t = schermo.att.tab;
    return (t && t !== 'sistemare' && ammessi[t]) || (t === 'sistemare' && nInbox)
      ? t as Tab
      : (nInbox ? 'sistemare' : 'dafare');
  });
  const quale: Tab = ammessi[tab] ? tab : (nInbox ? 'sistemare' : 'dafare');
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

  const nAb = LM.abitudiniDiOggi().filter((h) => !h.fatti[LM.todayKey()]).length;

  return (
    <>
      {/* le linguette vivono nel loro contenitore, ovunque sottoNav lo porti */}
      {fila && createPortal(<>
        {nInbox ? <Linguetta id="sistemare" ico="inbox" eti="Da sistemare" n={nInbox}
          attiva={quale === 'sistemare'} onScegli={setTab} /> : null}
        <Linguetta id="dafare" ico="lista" eti="Da fare" n={s.backlog.length}
          attiva={quale === 'dafare'} onScegli={setTab} />
        <Linguetta id="abitudini" ico="refresh" eti="Abitudini" n={nAb}
          attiva={quale === 'abitudini'} onScegli={setTab} />
      </>, fila)}
      <Testa titolo="Attività" giaNellaNav />
      <div id="att-corpo" ref={corpo}>
        {quale === 'sistemare' && nInbox ? <DaSistemare st={s} /> : null}
        {quale === 'dafare' ? <DaFare st={s} /> : null}
        {quale === 'abitudini' ? <Abitudini st={s} /> : null}
      </div>
    </>
  );
}
