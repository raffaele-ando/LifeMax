/* LA SPINA: niente scheda, la schermata è una colonna di tempo e questa cosa è il
   nodo grosso in mezzo. È una forma che non si sceglie più, ma chi l'aveva scelta
   la ritrova.
   IL TITOLO È A DUE TONI: la prima parola, quasi sempre il verbo, porta il peso. */
import type { NomeSegno } from '../../grafica/icone';
import type { ReactNode } from 'react';
import { LM } from '../../dati/dati';
import type { CosaAdesso, VoceAdesso } from '../../dati/dati';
import type { Azione } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { areaById } from '../../app/aree';
import { chiediMancata } from '../../app/viste/attivita';
import { fattoAdesso, nonAdesso, scegliFuoco, statoScena } from '../../app/viste/adesso';
import { apriConcentrazione, timerDiQuesta } from '../../app/viste/timer';
import { Quando, Tessere, avviaTimer, minutiTimer } from './Scheda';

function Nodo({ cls = '', children }: { cls?: string; children: ReactNode }) {
  return <div className={'spina-nodo ' + cls}><div className="spina-filo"><i /></div>{children}</div>;
}
function Riga({ a }: { a: Azione }) {
  return <div className="spina-min"><button className={'coda-riga' + (a.done ? ' coda-fatta' : '')} data-fa-fuoco={a.id} onClick={() => scegliFuoco(a.id)}><b>{a.testo}</b>{a.ora ? <span>{a.ora}</span> : null}</button></div>;
}

export function Spina({ a, q, fatte, restano }: { a: CosaAdesso; q: VoceAdesso; fatte: Azione[]; restano: Azione[] }) {
  const area = areaById(q.areaId), parti = q.testo.trim().split(/\s+/);
  return (
    <div className="spina">
      {fatte.map((x) => <Nodo cls="spina-gia" key={x.id}><Riga a={x} /></Nodo>)}
      <Nodo cls={'spina-ora st-' + statoScena(a, q).cls} key="qui">
        <div className="spina-qui">
          <div className="spina-area" style={{ color: LM.coloreArea(area) }}>{area.nome}</div>
          <div className="spina-tit"><b>{parti[0] || q.testo}</b>{parti.length > 1 ? <> <em>{parti.slice(1).join(' ')}</em></> : null}</div>
          <Tessere q={q} /><Quando testo={q.ifThen} />
        </div>
      </Nodo>
      {restano.map((x) => <Nodo key={x.id}><Riga a={x} /></Nodo>)}
    </div>
  );
}

/* LA FASCIA: i comandi in fondo allo schermo, dove arriva il pollice */
export function Fascia({ a, q }: { a: CosaAdesso; q: VoceAdesso }) {
  const dopo = a.stato === 'programmata', ab = q.tipo === 'abitudine';
  const slot = (id: string, eti: string, ico: NomeSegno, fai: (t: HTMLElement) => void, min?: number) => <button className="fascia-slot" id={id} key={id} data-min={min} aria-label={eti} onClick={(e) => fai(e.currentTarget)}><Segno nome={ico} dim={18} /></button>;
  return (
    <div className="fuoco-fascia">
      {/* «non completata» solo dove vuol dire qualcosa: su una cosa che aveva un tempo */}
      {!ab && (a.stato === 'corso' || a.stato === 'ritardo') ? <div className="fuoco-mancata"><button className="btn-mancata" id="btn-mancata" onClick={() => chiediMancata(q.id, q.testo)}>Non completata</button></div> : null}
      <div className={'fascia-barra fascia-' + (dopo ? 'dopo' : a.stato === 'ritardo' ? 'ritardo' : 'ora')}>
        {dopo ? <>
          <button className="fascia-primo" id="btn-adesso" onClick={() => scegliFuoco(q.id)}><Segno nome="target" dim={18} /><b>Inizia adesso</b></button>
          {slot('btn-fatto', 'Segna come fatta', 'check', (t) => fattoAdesso(q, t))}
        </> : <>
          <button className="fascia-primo" id="btn-fatto" onClick={(e) => fattoAdesso(q, e.currentTarget)}><Segno nome="check" dim={18} /><b>Fatto</b></button>
          {timerDiQuesta(q.id) ? slot('btn-concentra', 'Torna al timer', 'target', apriConcentrazione) : slot('btn-timer', 'Timer', 'play', avviaTimer(q), minutiTimer(q))}
        </>}
        {ab ? slot('btn-salta', 'Salta oggi', 'salta', () => nonAdesso(q)) : slot('btn-nonora', 'Rimanda a più tardi', 'rimanda', () => nonAdesso(q))}
      </div>
    </div>
  );
}
