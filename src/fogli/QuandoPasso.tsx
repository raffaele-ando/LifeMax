/* QUANDO FARE QUESTO PASSO — gli stessi tasti-giorno della scheda.

   «Ieri» sta fra le pastiglie perché è il giorno passato che si sceglie quasi
   sempre: serve a segnare una cosa che hai fatto e ti eri dimenticato di
   mettere in agenda. */
import { Pastiglia, Tasto } from '../componenti/Tasto';
import { useRef } from 'react';
import { Segno } from '../componenti/Segno';
import { Etichetta } from '../componenti/Testa';
import { usaCambioNativo } from '../componenti/nativo';
import { LM } from '../dati/dati';
import { giorno as comeGiorno } from '../tipi/stato';
import type { Giorno, Attivita, Passo } from '../tipi/stato';
import { etichettaGiorno } from '../app/tempo';
import { chiudiSheet } from '../app/fogli';
import { aggiornaNav } from '../app/navigazione';
import { toast } from '../app/messaggi';
import { render } from '../app/app';

export interface PropQuandoPasso { prog: Attivita; passo: Passo }

export default function QuandoPasso({ prog, passo }: PropQuandoPasso) {
  const oggi = LM.todayKey();
  const gia = LM.snapshot().azioni.find(
    (x) => !x.done && x.passoDi && x.passoDi.b === prog.id && x.passoDi.s === passo.id);

  const metti = (k: Giorno | '') => {
    if (!k) return;
    LM.pianificaPasso(prog.id, passo.id, k);
    toast('Passo pianificato ' + etichettaGiorno(k).toLowerCase() + '.', 0, 'calendar');
    chiudiSheet(); aggiornaNav(); render();
  };
  const chip = (k: Giorno, et: string) =>
    <Pastiglia scelta={!!gia && gia.data === k} data-qp={k}
      onClick={() => metti(k)}>{et}</Pastiglia>;

  const data = useRef<HTMLInputElement>(null);
  usaCambioNativo(data, (i) => metti(comeGiorno((i as HTMLInputElement).value)), [prog.id, passo.id]);

  /* «dopodomani» o il nome del giorno: `etichettaGiorno` dice «Mer 12», e qui
     serve solo la prima parola */
  const fraDue = LM.addDays(oggi, 2);
  const nomeFraDue = etichettaGiorno(fraDue).split(' ')[0] || 'Tra due giorni';

  return (
    <div className="sc">
      <Etichetta testo="Quando fare questo passo" ico="calendar" />
      <div className="sc-gruppo">
        <div className="q-chips">
          {chip(LM.addDays(oggi, -1), 'Ieri')}
          {chip(oggi, 'Oggi')}
          {chip(LM.addDays(oggi, 1), 'Domani')}
          {chip(fraDue, nomeFraDue)}
          {chip(LM.addDays(oggi, 7), 'Tra una settimana')}
        </div>
        <label className="sc-campo"><span>Un altro giorno</span>
          <input key={gia ? gia.data : 'nuovo'} type="date" id="qp-data" ref={data}
            defaultValue={gia ? gia.data : LM.addDays(oggi, 1)} /></label>
        {gia ? (
          <Tasto tipo="velato" misura="mini" id="qp-togli" onClick={() => {
            LM.azioneInBacklog(gia.id);
            toast('Passo rimosso dal giorno.', 0, 'daFare');
            chiudiSheet(); aggiornaNav(); render();
          }}><Segno nome="x" dim={13} /> Rimuovi dal giorno ({etichettaGiorno(gia.data).toLowerCase()})</Tasto>
        ) : null}
      </div>
    </div>
  );
}
