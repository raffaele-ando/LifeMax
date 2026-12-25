/* LA COSA DI ADESSO, in una scheda coi suoi comandi. */
import type { ReactNode } from 'react';
import { LM } from '../../dati/dati';
import type { CosaAdesso, VoceAdesso } from '../../dati/dati';
import { Segno } from '../../componenti/componenti';
import { SegnoArea } from '../../componenti/aree';
import { areaById } from '../../app/righe';
import { chiediMancata } from '../../app/viste/attivita';
import { GIORNI_ORD } from '../../app/viste/abitudini';
import { fattoAdesso, nonAdesso, scegliFuoco, statoScena } from '../../app/viste/adesso';
import { apriConcentrazione, fmtCrono, scegliTimer, timerDiQuesta, timerOra, timerResta } from '../../app/viste/timer';

export const minutiTimer = (q: VoceAdesso) => Math.max(1, Math.min(180, +(q.durata || 0) || 25));
export const avviaTimer = (q: VoceAdesso) => () => scegliTimer(q.id, q.areaId, q.testo, minutiTimer(q));

/* la settimana dell'abitudine: i giorni in cui torna sono pieni, oggi ha il suo
   anello. È il segno che nessuna attività può avere. */
function Ripete({ q }: { q: VoceAdesso }) {
  const oggi = new Date().getDay(), giorni = q.giorni && q.giorni.length ? q.giorni : GIORNI_ORD, serie = q.serie || 0;
  return (
    <div className="focus-ripete" role="img" aria-label={'Abitudine' + (serie > 0 ? ', ' + serie + (serie === 1 ? ' giorno di fila' : ' giorni di fila') : '')}>
      <span className="fr-pips">{GIORNI_ORD.map((d) => <i key={d} className={(giorni.includes(d) ? 'on' : '') + (d === oggi ? ' oggi' : '')} />)}</span>
      {serie > 0 ? <span className="fr-serie"><Segno nome="flame" dim={13} piu="fiamma" /><b>{serie}</b></span> : null}
    </div>
  );
}

/* LE TESSERE: solo quello che c'è. E la settimana in parole, non a pallini: sei
   cerchi mezzi pieni sono un codice che va imparato, «Lun Mer Ven» no. */
const NOMI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
export function Tessere({ q }: { q: VoceAdesso }) {
  const h = q.tipo === 'abitudine' ? LM.load().abitudini.find((x) => x.id === q.id) : null, gg = (h && h.giorni) || [];
  if (q.tipo !== 'abitudine' && !q.durata) return null;
  return (
    <div className="spina-tessere">
      {q.tipo === 'abitudine' ? <span><Segno nome="refresh" dim={13} /><span>{(gg.length >= 7 ? 'Ogni giorno' : gg.map((i) => NOMI[i]).join(' ')) || 'Abitudine'}</span></span> : null}
      {q.durata ? <span><Segno nome="durata" dim={13} /><span>{q.durata} min</span></span> : null}
    </div>
  );
}
export function Quando({ testo }: { testo: string }) { return testo ? <div className="focus-ifthen"><Segno nome="ancora" /><span>{testo}</span></div> : null; }

/* UN'UNICA AZIONE DOMINANTE, il resto recede. Quando la cosa è PIÙ TARDI il tasto
   pieno non può dire «Fatto»: quello che uno vuole fare in quel momento è
   deciderlo. */
function Comandi({ a, q }: { a: CosaAdesso; q: VoceAdesso }) {
  const dopo = a.stato === 'programmata';
  return <>
    <div className="focus-primaria">
      {dopo ? <button className="btn btn-primario btn-grande" id="btn-adesso" onClick={() => scegliFuoco(q.id)}><Segno nome="target" dim={18} /> Inizia adesso</button>
        : <button className="btn btn-ok btn-grande" id="btn-fatto" key="fatto" onClick={(e) => fattoAdesso(q, e.currentTarget)}><Segno nome="check" dim={18} /> Fatto</button>}
    </div>
    <div className="focus-secondarie">
      {dopo ? <button className="btn btn-mini" id="btn-fatto" key="fatto" onClick={(e) => fattoAdesso(q, e.currentTarget)}><Segno nome="check" /> Fatto</button>
        : timerDiQuesta(q.id) ? <button className="btn btn-mini" id="btn-concentra" key="torna" onClick={apriConcentrazione}><Segno nome="target" /> Torna al timer</button>
          : <button className="btn btn-mini" id="btn-timer" key="timer" data-min={minutiTimer(q)} onClick={avviaTimer(q)}><Segno nome="play" /> Timer</button>}
      {q.tipo === 'abitudine' ? <button className="btn btn-mini btn-ghost" id="btn-salta" onClick={() => nonAdesso(q)}>Salta oggi <Segno nome="salta" /></button> : <>
        <button className="btn btn-mini btn-ghost" id="btn-nonora" onClick={() => nonAdesso(q)}>Più tardi <Segno nome="rimanda" /></button>
        {/* IL TERZO ESITO: averci provato e non esserci riuscito. Va potuto dire in
            un tocco, e non va invitato. */}
        <button className="btn btn-mini btn-ghost btn-mancata" id="btn-mancata" onClick={() => chiediMancata(q.id, q.testo)}>Non completata</button>
      </>}
    </div>
  </>;
}

export function Scheda({ a, q, casa, inCoda, altre }: { a: CosaAdesso; q: VoceAdesso; casa: boolean; inCoda: number; altre?: ReactNode }) {
  const area = areaById(q.areaId), colore = { '--c-area': LM.coloreArea(area) }, st = statoScena(a, q), ab = q.tipo === 'abitudine', tipo = ab ? 'abitudine' : 'azione', conTimer = !!timerDiQuesta(q.id);
  return <>
    <div className={'focus-cuore ' + (casa ? 'casa-cuore ' : '') + 'st-' + st.cls + ' tipo-' + tipo} style={colore}>
      <div className={'focus-stato st-' + st.cls}>
        <div className={'fs-barra fs-b-' + st.barra} style={{ '--p': st.quota }} aria-hidden="true"><i /></div>
        <div className="fs-riga">
          <span className={'fs-tipo fs-tipo-' + tipo}>{ab ? <Segno nome="refresh" dim={13} /> : <SegnoArea area={area} />}</span>
          <span className="fs-tipo-nome solo-lettori">{ab ? 'Abitudine' : 'Attività'}</span>
          {st.ico ? <span className="fs-ico"><Segno nome={st.ico} dim={13} /></span> : null}
          {/* la parola resta per chi non vede la forma */}
          <span className="fs-parola solo-lettori">{st.parola}</span>
          {!casa || !/nessun orario|prima delle altre/i.test(st.dett) ? <span className="fs-dett">{st.dett}</span> : null}
        </div>
      </div>
      <div className={'focus-didascalia ' + st.cls} style={colore}>
        <SegnoArea area={area} dim={15} piu="fd-area" /><span className="fd-nome">{area.nome}</span>
        {a.stato === 'scelta' ? <><span className="fd-sep">·</span><span className="fd-perche"><button className="focus-torna" id="btn-torna-piano" onClick={() => scegliFuoco(null)}>Torna al programma</button></span></> : null}
      </div>
      {/* le cifre e l'anello li muove `passoTimer()` */}
      {conTimer ? <div className="timer-anello" data-timer-anello="" style={{ '--p': 0 }}><div className="timer-interno">
        <div className="timer-display" data-timer-cifre="">{fmtCrono(timerResta(timerOra()))}</div><div className="timer-eti">restano</div></div></div> : null}
      <div className="focus-azione">{q.testo}</div>
      {ab ? (casa ? <Tessere q={q} /> : <Ripete q={q} />) : null}
      {a.stato === 'programmata' && !casa ? <div className="focus-nota-dopo">Nessuna attività in programma adesso.</div> : null}
      <Quando testo={q.ifThen} />
      <Comandi a={a} q={q} />
      {inCoda > 0 ? null : <div className="focus-coda"><span>Ultima di oggi</span></div>}
    </div>
    {altre}
  </>;
}
