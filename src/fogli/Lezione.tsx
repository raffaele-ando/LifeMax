/* UNA COSA CHE HAI CAPITO — la scheda di una riga del registro.

   L'«evidenza» dice quanto è solida questa riga, non quanto vali tu: serve a
   poterla scrivere anche dopo averla vista una volta sola. Senza quel campo
   l'unico posto dove mettere una cosa capita sarebbe un esperimento — due
   settimane di base e due di intervento — e allora non la scrive nessuno. */
import { maiuscola } from '../app/parole';
import { Riga, RigaSc } from '../componenti/righe';
import { Pastiglia } from '../componenti/Tasto';
import { useRef, useState } from 'react';
import { Segno } from '../componenti/Segno';
import { Etichetta } from '../componenti/Testa';
import { LM } from '../dati/dati';
import { schermo } from '../app/stato';
import { chiudiSheet } from '../app/fogli';
import { conAnnulla } from '../app/messaggi';
import { render } from '../app/app';
import { SceltaArea } from '../componenti/aree';

export default function Lezione({ id }: { id: string }) {
  const [, bump] = useState(0);
  const l = LM.trovaLezione(id);
  const testo = useRef<HTMLTextAreaElement>(null);

  if (!l) { chiudiSheet(); render(); return null; }
  const riga = l;
  const esp = riga.espId ? LM.load().esperimenti.find((x) => x.id === riga.espId) : null;
  /* la schermata sotto si aggiorna da sé: ascolta i dati */
  const ridisegna = () => { bump((n) => n + 1); };

  return (
    <div className="sc">
      <label className="campo" htmlFor="lez-testo">Cosa hai capito</label>
      {/* si salva uscendo dal campo, come le altre schede: un tasto «salva»
          per una riga di testo è un tasto che si dimentica di premere */}
      <textarea key={riga.testo} id="lez-testo" rows={2} ref={testo} defaultValue={riga.testo}
        onBlur={() => {
          const v = (testo.current ? testo.current.value : '').trim();
          const adesso = LM.trovaLezione(id);
          if (v && adesso && v !== adesso.testo) { LM.modificaLezione(id, { testo: v }); }
        }} />

      <Etichetta testo="Quanto è certa" ico="confronto" />
      <div className="q-chips">
        {LM.FORZE_LEZIONE.map((f) => (
          <Pastiglia key={f.id} scelta={f.id === riga.forza} data-forza={f.id}
            onClick={() => { LM.modificaLezione(id, { forza: f.id }); ridisegna(); }}>{maiuscola(f.eti)}</Pastiglia>
        ))}
      </div>

      <Etichetta testo="Dettagli" />
      <div className="lista">
        <RigaSc eti="Esito" piu="sc-riga-alta">
          <span className="sc-val q-chips">
            <Pastiglia scelta={riga.verso === 'si'} data-verso="si"
              onClick={() => { LM.modificaLezione(id, { verso: 'si' }); ridisegna(); }}>
              <Segno nome="funziona" dim={13} /> Funziona</Pastiglia>
            <Pastiglia scelta={riga.verso === 'no'} data-verso="no"
              onClick={() => { LM.modificaLezione(id, { verso: 'no' }); ridisegna(); }}>
              <Segno nome="nonFunziona" dim={13} /> Non funziona</Pastiglia>
          </span>
        </RigaSc>
        <RigaSc eti="Area">
          <span className="sc-val"><SceltaArea id="lez-area" area={riga.areaId} nessuna piu="sc-inline" onScegli={(a) => { LM.modificaLezione(id, { areaId: a || null }); }} /></span>
        </RigaSc>
        {esp ? <RigaSc eti="Misurato con"><span className="sc-val">{esp.nome}</span></RigaSc> : null}
        <RigaSc eti="Aggiunta"><span className="sc-val">{LM.fmtShort(LM.dayKey(new Date(riga.creata)))}</span></RigaSc>
      </div>

      <div className="lista mt">
        {/* Il modulo dell'esperimento si apre già scritto con la riga di qui:
            chi vuole verificare una cosa che ha già capito non deve ribatterla.
            Si passa per una variabile e non per una chiamata a caldo — la
            vista si ridisegna da zero, e un timeout che va a cercare il modulo
            dopo sessanta millesimi funziona o no a seconda di cos'altro sta
            succedendo. Così è il disegno stesso che lo apre. */}
        <Riga mestiere="porta" ico="flask" eti="Verifica con un esperimento" id="lez-esp" onClick={() => {
          schermo.lezDaProvare = LM.trovaLezione(id);
          chiudiSheet();
          window.location.hash = '#/esperimenti';
          render();
        }} />
        <Riga ico="trash" eti="Elimina" piu="sc-pericolo" id="lez-del" onClick={() => {
          conAnnulla('Scoperta eliminata.', 'trash', () => { LM.rimuoviLezione(id); });
          chiudiSheet();
        }} />
      </div>
    </div>
  );
}
