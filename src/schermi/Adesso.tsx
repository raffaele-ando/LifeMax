/* ADESSO — la schermata che risponde a una domanda sola: cosa faccio in questo
   momento. È quella che si apre ogni mattina.

   In cima non c'è il conto delle cose rimaste: quanto un compito sembra pesante è
   fra i predittori più forti del rimandarlo (Steel 2007), e leggerlo proprio quando
   devi cominciare è il momento peggiore. */
import type { MouseEvent } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
import { SegnoArea } from '../componenti/aree';
import { RigaAggiunta } from '../componenti/RigaAggiunta';
import { Vuoto } from '../componenti/Vuoto';
import { LM } from '../dati/dati';
import type { Azione } from '../tipi/stato';
import { illoSole, illoTramonto } from '../grafica/illustrazioni';
import { areaById, areaNuova } from '../app/righe';
import { feedbackSpunta } from '../app/messaggi';
import { render } from '../app/app';
import { altreAperte, cosaAdesso, mostraAltre, scegliFuoco } from '../app/viste/adesso';
import { timerDiQuesta } from '../app/viste/timer';
import { Testata, vaiAlRituale } from './adesso/Testata';
import { Scheda } from './adesso/Scheda';
import { Fascia, Spina } from './adesso/Spina';

const spunta = (a: Azione) => (e: MouseEvent<HTMLElement>) => { feedbackSpunta(e, LM.completaAzione(a.id), 'Attività completata.', 'check'); render(); };
const Spunta = ({ a }: { a: Azione }) => <button className="lista-azione spunta" data-fa-fatto={a.id} aria-label="Segna come fatta" onClick={spunta(a)}><Segno nome="check" dim={13} /></button>;

/* A GIORNATA VUOTA O FINITA: un tasto pieno solo, ed è il passo da fare adesso.
   Tre inviti uguali quando non si è ancora cominciato sono il momento peggiore per
   chiedere di scegliere. */
function Vuota({ finita }: { finita: boolean }) {
  return <>
    {finita ? <Vuoto key="f" illo={illoTramonto} titolo="Hai completato tutte le attività di oggi." /> : <Vuoto key="v" illo={illoSole} titolo="Cosa fai oggi?" />}
    <div className="focus-azioni-riga">
      {finita ? <button className="btn btn-primario btn-grande" data-vai="rituali" data-sub="sera" onClick={() => vaiAlRituale('sera')}><Segno nome="moon" dim={18} /> Fine giornata</button> : <>
        <button className="btn btn-primario btn-grande" data-vai="rituali" data-sub="mattina" onClick={() => vaiAlRituale('mattina')}><Segno nome="sun" dim={18} /> Piano del giorno</button>
        <button className="btn btn-mini btn-ghost" data-vai="inbox" onClick={() => { location.hash = '#/inbox'; }}><Segno nome="inbox" /> Scegli dalle attività</button>
      </>}
    </div>
    <div className="focus-agg"><RigaAggiunta id="agg-rapida" segnaposto="Nuova attività" onInvio={(testo) => { LM.aggiungiAzione(testo, areaNuova(), { mit: LM.serveMit() }); render(); }} /></div>
  </>;
}

/* il resto di oggi, come un elenco che si spunta */
function Poi({ voci }: { voci: Azione[] }) {
  if (!voci.length) return null;
  return (
    <div className="casa-sez"><h2 className="casa-tit">Poi</h2><div className="lista">
      {voci.map((a) => { const ar = areaById(a.areaId); return (
        <div className="lista-riga casa-riga" key={a.id}><Spunta a={a} />
          <button className="lista-apri" data-fa-fuoco={a.id} onClick={() => scegliFuoco(a.id)}><span className="lista-corpo"><span className="lista-tit">{a.testo}</span>
            <span className="lista-sub"><SegnoArea area={ar} dim={11} piu="tit-area" />{ar.nome + (a.ora ? ' · ' + a.ora : '')}</span></span></button></div>
      ); })}
    </div></div>
  );
}

/* «Le altre di oggi», a un tocco: aperte sempre, riaprirebbero una scelta già
   fatta (Iyengar & Lepper 2000). Solo nella forma «scheda». */
function Altre({ voci }: { voci: Azione[] }) {
  if (!voci.length) return null;
  return (
    <div className="focus-altre">
      <button className="lista-eti lista-eti-btn" id="btn-altre" aria-expanded={altreAperte} onClick={mostraAltre}>{altreAperte ? 'Nascondi le altre' : 'Le altre di oggi'} <span>{voci.length}</span>
        <span className={'lista-chev' + (altreAperte ? ' aperta' : '')}><Segno nome="chevronGiu" /></span></button>
      {altreAperte ? <div className="lista">
        {voci.map((a) => <div className="lista-riga" key={a.id}><Spunta a={a} />
          <button className="lista-apri" data-fa-fuoco={a.id} aria-label={'Scegli come attività di adesso: ' + a.testo} onClick={() => scegliFuoco(a.id)}>
            <span className="lista-corpo"><span className="lista-tit"><SegnoArea area={areaById(a.areaId)} piu="tit-area" />{a.testo}{a.mit ? <> <Segno nome="star" dim={11} /></> : null}</span></span>
            {a.ora ? <span className="lista-val"><Segno nome="clock" dim={11} /> {a.ora}</span> : null}
            <span className="lista-chev"><Segno nome="chevronGiu" /></span></button></div>)}
      </div> : null}
    </div>
  );
}

export default function Adesso() {
  usaLM();
  const forma = LM.load().profilo.forma || 'poi', a = cosaAdesso(), q = a.azione, oggi = LM.azioniDiOggi();
  const restano = oggi.filter((x) => !x.done && (!q || x.id !== q.id)), inCoda = oggi.filter((x) => !x.done).length - (q ? 1 : 0);
  return (<>
    <Testa titolo="Oggi" giaNellaNav />
    <div className="casa"><Testata /></div>
    <div className={'focus-scena' + (q ? ' forma-' + forma + (timerDiQuesta(q.id) ? ' timer-attivo' : '') : '')}>
      {!q ? <Vuota finita={oggi.length > 0} />
        : forma === 'spina' ? <Spina a={a} q={q} fatte={oggi.filter((x) => x.done).slice(-2)} restano={restano} />
          : <Scheda key={q.id} a={a} q={q} casa={forma === 'poi'} inCoda={inCoda} altre={forma === 'poi' ? <Poi voci={restano} /> : <Altre voci={restano} />} />}
    </div>
    {/* LA FASCIA STA FUORI DALLA SCENA: su un telefono è `position: fixed`, e un
        elemento fisso si aggancia allo schermo solo se nessun antenato ha una
        `transform`. L'animazione d'ingresso ne mette una sulla scena. */}
    {q && forma === 'spina' ? <Fascia a={a} q={q} /> : null}
  </>);
}
