/* LA TESTA DELLA CASA: che giorno è, a che punto sei, e il rituale dell'ora se non
   è ancora fatto — una porta sola, quella giusta. */
import type { NomeSegno } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import { Segno } from '../../componenti/componenti';
import { schermo } from '../../app/stato';
import { apriCheckinVeloce, ritualeDellOra, statoRituale } from '../../app/viste/rituali';

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/* gli stessi nomi che i rituali hanno nella loro pagina */
const RITI: Record<string, [NomeSegno, string, string]> = {
  mattina: ['sun', 'Piano del giorno', 'Circa 1 minuto'],
  checkin: ['polso', 'Check-in', 'Circa 10 secondi'],
  sera: ['moon', 'Fine giornata', 'Circa 2 minuti']
};

export function vaiAlRituale(id: string): void {
  if (id === 'checkin') { apriCheckinVeloce(); return; }
  schermo.sottoRituale = id; location.hash = '#/rituali';
}

export function Testata() {
  const d = new Date(), oggi = LM.azioniDiOggi(), tot = oggi.length, fatte = oggi.filter((a) => a.done).length, serie = LM.streak().corrente;
  const id = ritualeDellOra(), r = RITI[id];
  /* A GIORNATA VUOTA O FINITA IL TASTO PIENO È GIÀ UN RITUALE: se è lo stesso, qui
     lo ripeterebbe parola per parola */
  const gia = LM.azioneAdesso().azione ? '' : tot ? 'sera' : 'mattina';
  return <>
    <header className="casa-testa">
      <div className="casa-chi"><h1 className="casa-data">{GIORNI[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()]}</h1>
        {tot ? <div className="casa-passo" role="img" aria-label={fatte + ' di ' + tot + ' fatte oggi'}><div className="casa-barra"><i style={{ width: Math.round(fatte / tot * 100) + '%' }} /></div><b>{fatte} di {tot} fatte</b></div> : null}
      </div>
      <div className="casa-destra">
        {serie > 0 ? <span className="casa-serie" role="img" aria-label={serie + ' giorni di fila'} title="Giorni di fila"><Segno nome="flame" piu="fiamma" /><b>{serie}</b><small>giorni</small></span> : null}
      </div>
    </header>
    {r && id !== gia && !statoRituale(id).fatto ? (
      <button className="casa-rito" data-vai="rituali" data-sub={id} onClick={() => vaiAlRituale(id)}>
        <span className="casa-rito-ico"><Segno nome={r[0]} dim={18} /></span>
        <span className="casa-rito-testo"><b>{r[1]}</b><small>{r[2]}</small></span><Segno nome="arrowRight" />
      </button>
    ) : null}
  </>;
}
