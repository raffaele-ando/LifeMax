/* RIEPILOGO: la costanza, dove ti riesce e dove no, e le porte verso il resto. */
import { useLayoutEffect, useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import { Costanza } from '../../grafica/Grafici';
import { Riga, Segno } from '../../componenti/componenti';
import { SegnoArea } from '../../componenti/aree';
import { areaById } from '../../app/aree';
import { schermo } from '../../app/stato';
import { fmtOre } from '../../app/tempo';
import { render } from '../../app/app';
import { apriArchivioReview } from '../../app/viste/attivita';
import { apriSessioni } from '../../app/viste/timer';
import { SfogliaTempo } from './SfogliaTempo';

function SchedaCostanza() {
  const dove = useRef<HTMLDivElement>(null);
  const [sett, mettiSett] = useState(0);
  const [indietro, vai] = useState(0);
  /* mezzo anno dove ci sta, tre mesi sul telefono */
  useLayoutEffect(() => { mettiSett(dove.current && dove.current.clientWidth >= 520 ? 26 : 12); });
  /* settimane intere, da lunedì: le colonne sono sempre quelle. Di qui oggi, di
     là periodi interi; si sfoglia fino al primo giorno */
  const oggiSett = (new Date().getDay() + 6) % 7 + 1;
  const fine = indietro ? LM.addDays(LM.todayKey(), -oggiSett - (indietro - 1) * sett * 7) : LM.todayKey();
  const giorni = sett ? LM.heatmapConsistenza(sett, fine).slice(indietro ? 0 : -((sett - 1) * 7 + oggiSett)) : [];
  const da = giorni[0] ? giorni[0].data : fine;
  /* una colonna: la costanza è larga per natura (una settimana, una colonna), e
     in mezza riga riempiva un terzo della sua scheda */
  return (
    <div className="card" style={{ '--i': 1 }}>
      <h2><Segno nome="costanza" /> Costanza</h2>
      <SfogliaTempo id="costanza-nav" da={da} a={fine} prima={da > LM.primoGiorno()} dopo={indietro > 0} onVai={(v) => vai(indietro + v)} />
      <div id="heatmap" ref={dove}>{sett ? <Costanza giorni={giorni} /> : null}</div>
    </div>
  );
}

/* DOVE TI RIESCE E DOVE NO

   È la scheda che dice cosa fare, e le altre due no. «Ti riesce il 64%» è una
   diagnosi senza indirizzo; «in Salute ne metti sei a settimana e ne fai una» è
   un indirizzo. Ordinate dalla PEGGIORE: le aree che vanno bene non chiedono
   niente, e metterle in cima vuol dire far scorrere per arrivare all'unica riga
   che conta.
   E sotto, le cose che non sono riuscite davvero, con il motivo più frequente:
   sono dati per rispondere a «cosa non funziona per me», non un promemoria dei
   fallimenti in mezzo al lavoro. */
function SchedaAree() {
  const bil = LM.bilancio(30), perse = LM.mancate(0), [primo, secondo] = LM.motiviMancate(0);
  const tutte = schermo.andamento.mancateTutte;
  /* senza un giorno chiuso la scheda in cima l'ha già detto: qui sarebbe la
     stessa frase una seconda volta */
  return (
    <div className="card" style={{ '--i': 2 }} hidden={!bil.aree.length && !LM.mancate(90).length}>
      <h2><Segno nome="aree" /> Per area</h2>
      {bil.aree.length ? (
        <div className="bil-aree">
          {bil.aree.map((a) => {
            const ar = areaById(a.areaId), pc = Math.round(a.tasso * 100) + '%';
            return <div className="bil-riga" key={a.areaId}>
              <span className="bil-nome"><SegnoArea area={ar} piu="tit-area" />{ar.nome}</span>
              <span className="bil-barra"><i style={{ width: pc, '--c-area': LM.coloreArea(ar) }} /></span>
              <span className="bil-num"><b>{pc}</b> <span>{a.fatte}/{a.messe}</span></span>
            </div>;
          })}
        </div>
      ) : <p className="lista-nota">Nessun giorno concluso da mostrare.</p>}
      {perse.length ? <>
        <div className="lista-eti mt">Non completata <span>{perse.length}</span></div>
        {primo ? <p className="lista-nota bil-motivo">{secondo ? 'Motivi più frequenti' : 'Motivo più frequente'}: <b>{primo.eti.toLowerCase()}</b>{secondo ? ', ' + secondo.eti.toLowerCase() : ''}.</p> : null}
        <div className="lista">
          {(tutte ? perse : perse.slice(0, 8)).map((a) => {
            const g = LM.QUANTO_FATTO.find((x) => x.id === (a.mancata ? a.mancata.quanto : ''));
            return <div className="lista-riga mancata-riga" key={a.id}>
              <span className="lista-azione mancata-segno"><Segno nome="annulla" /></span>
              <span className="lista-corpo">
                <span className="lista-tit"><SegnoArea area={areaById(a.areaId)} piu="tit-area" />{a.testo}</span>
                <span className="lista-sub">{g ? g.eti.toLowerCase() : 'non completata'}</span>
              </span>
            </div>;
          })}
        </div>
        {perse.length > 8 ? <button className="lista-altre" id="mancate-tutte" onClick={() => { schermo.andamento.mancateTutte = !tutte; render(); }}>
          {tutte ? 'Mostra solo le ultime' : 'Mostra tutte (' + perse.length + ')'}</button> : null}
      </> : null}
    </div>
  );
}

export function Riepilogo() {
  const riviste = LM.quanteReview();
  const minuti = LM.sessioniDi(LM.todayKey()).reduce((n, x) => n + (x.minuti || 0), 0);
  const apri = (sez: string) => () => { schermo.sezPlancia = sez; render(); window.scrollTo(0, 0); };
  return <>
    <div className="griglia"><SchedaCostanza /><SchedaAree /></div>
    {/* rileggere le riflessioni è guardare indietro, e guardare indietro si fa
        qui: in Rituali sarebbero una porta sul passato in mezzo alle cose da
        fare adesso */}
    <div className="lista mt">
      <Riga mestiere="porta" id="riep-review" ico="riflessioni" eti="Riflessioni passate" valore={riviste ? String(riviste) : ''} onClick={apriArchivioReview} />
      <Riga mestiere="porta" id="riep-tempo" ico="durata" eti="Sessioni del timer" valore={minuti ? fmtOre(minuti) + ' oggi' : ''} onClick={apriSessioni} />
      <Riga mestiere="porta" id="riep-aree" ico="aree" eti="Aree" onClick={apri('aree')} />
      <Riga mestiere="porta" id="riep-grafici" ico="trendUp" eti="Grafici" onClick={apri('andamento')} />
    </div>
  </>;
}
