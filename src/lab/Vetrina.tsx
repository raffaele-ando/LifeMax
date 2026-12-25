/* LA VETRINA DEL LABORATORIO: dieci interfacce normali per la stessa app.

   Cambia dove sta la navigazione, quanto è densa la lista, chiaro o scuro, una
   colonna o due, quanto è grande il tocco. Non cambia mai che c'è un titolo, UN
   pulsante pieno, e caselle vere. Il CONTENUTO è identico in tutte, così il
   confronto è onesto. Lo stile è annidato sotto #lab-demo e #lab-scelta: fuori da
   questa stanza non tocca niente. */
import { Fragment, useEffect, useRef, useState } from 'react';
import { presa } from '../tipi/presa';
import { Segno } from '../componenti/componenti';
import type { Interfaccia } from './contenuto';
import { Schede } from './interfacce/Schede';
import { ElencoCompatto } from './interfacce/ElencoCompatto';
import { Morbido } from './interfacce/Morbido';
import { Netto } from './interfacce/Netto';
import { DueColonne } from './interfacce/DueColonne';
import { TestataAColore } from './interfacce/TestataAColore';
import { Scuro } from './interfacce/Scuro';
import { TocchiGrandi } from './interfacce/TocchiGrandi';
import { AgendaAOre } from './interfacce/AgendaAOre';
import { Guidato } from './interfacce/Guidato';

const DESIGN: Interfaccia[] = [Schede, ElencoCompatto, Morbido, Netto, DueColonne, TestataAColore, Scuro, TocchiGrandi, AgendaAOre, Guidato];
const CHIAVE = 'lifemax.lab3';
const leggi = (k: string, dif: string) => { try { return localStorage.getItem(CHIAVE + '.' + k) ?? dif; } catch { return dif; } };
const scrivi = (k: string, v: string) => { try { localStorage.setItem(CHIAVE + '.' + k, v); } catch { /* ignora */ } };

export function Vetrina() {
  const [n, scegli] = useState(() => Math.min(10, Math.max(1, +leggi('n', '1') || 1)));
  const [schermo, mostra] = useState(() => (leggi('schermo', 'oggi') === 'attivita' ? 'attivita' as const : 'oggi' as const));
  const [largo, allarga] = useState(() => leggi('largo', 'si') !== 'no');
  const d = presa(DESIGN[n - 1]), scelta = useRef<HTMLButtonElement>(null), fuoco = useRef(false);
  useEffect(() => {
    scrivi('n', String(n)); scrivi('schermo', schermo); scrivi('largo', largo ? 'si' : 'no');
    if (scelta.current) { scelta.current.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (fuoco.current) scelta.current.focus({ preventScroll: true }); }
    fuoco.current = false;
  }, [n, schermo, largo]);
  const sposta = (di: number) => { fuoco.current = true; scegli((n - 1 + di + 10) % 10 + 1); };
  return <>
    <div id="lab-scelta">
      <p className="lab-guida">Dieci interfacce vere per la stessa app. In tutte c’è un titolo che dice dove sei, un solo pulsante pieno con la cosa che conviene fare, caselle da spuntare e voci fatte allo stesso modo. Cambia il resto: dove sta la navigazione, quanto è densa la lista, chiaro o scuro, una colonna o due, quanto è grande il tocco. I contenuti sono identici in tutte, così il confronto è onesto.</p>
      <div className="lab-rail" role="tablist" aria-label="Dieci interfacce" onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); sposta(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); sposta(-1); }
      }}>
        {DESIGN.map((x, i) => <button role="tab" key={x.id} className={'lab-tab' + (i + 1 === n ? ' on' : '')} data-d={i + 1} aria-selected={i + 1 === n} ref={i + 1 === n ? scelta : undefined} onClick={() => scegli(i + 1)}><em>{i + 1}</em><span>{x.nome}</span></button>)}
      </div>
      <div className="lab-riga">
        <div className="lab-titolo"><b id="lab-nome">{n}. {d.nome}</b><span id="lab-stanza">{d.stanza}</span></div>
        <div className="lab-comandi">
          <div className="lab-seg" id="lab-schermo" role="group" aria-label="Quale schermata">
            <button data-s="oggi" className={schermo === 'oggi' ? 'on' : ''} onClick={() => mostra('oggi')}>Oggi</button>
            <button data-s="attivita" className={schermo === 'attivita' ? 'on' : ''} onClick={() => mostra('attivita')}>Attività</button>
          </div>
          <div className="lab-seg" id="lab-largo" role="group" aria-label="Larghezza dello schermo">
            <button data-w="si" className={largo ? 'on' : ''} title="Larghezza da monitor" onClick={() => allarga(true)}><Segno nome="schermoGrande" /></button>
            <button data-w="no" className={largo ? '' : 'on'} title="Larghezza da telefono" onClick={() => allarga(false)}><Segno nome="schermoPiccolo" /></button>
          </div>
        </div>
      </div>
    </div>
    {/* i campi delle interfacce sono finti: premere Invio non deve ricaricare la pagina */}
    <div id="lab-demo" data-design={d.id} data-n={n} data-schermo={schermo} className={largo ? '' : 'stretto'} onSubmit={(e) => e.preventDefault()}>
      <div className="lab-telaio"><div className="lab-schermo" id="lab-schermo-corpo"><Fragment key={d.id + schermo}>{d[schermo]()}</Fragment></div></div>
    </div>
  </>;
}
