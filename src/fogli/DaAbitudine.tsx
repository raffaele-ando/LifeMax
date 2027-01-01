/* DA COSA-DA-FARE A ABITUDINE: si scelgono i giorni e, se serve, l'ora.

   spesso di una lasciata a «quando capita» — è la parte «quando e dove» delle
   intenzioni di attuazione — ma pretenderla qui vorrebbe dire due decisioni
   per una cosa che ne chiedeva zero. */
import { Tasto } from '../componenti/Tasto';
import { useRef, useState } from 'react';
import { Segno } from '../componenti/Segno';
import { Etichetta } from '../componenti/Testa';
import { LM } from '../dati/dati';
import { ora as comeOra } from '../tipi/stato';
import { Giorni, TUTTI_I_GIORNI } from '../componenti/Giorni';
import { DURATE } from '../app/viste/giornata';
import { chiudiSheet } from '../app/fogli';
import { aggiornaNav } from '../app/navigazione';
import { toast } from '../app/messaggi';
import { render } from '../app/app';

export default function DaAbitudine({ id }: { id: string }) {
  const b = LM.load().backlog.find((x) => x.id === id);
  const [giorni, mettiGiorni] = useState(TUTTI_I_GIORNI);
  const ora = useRef<HTMLInputElement>(null);
  const dur = useRef<HTMLSelectElement>(null);
  if (!b) { chiudiSheet(); return null; }
  const quella = b;

  const crea = () => {
    const scritta = ora.current ? ora.current.value : '';
    const o = scritta ? comeOra(scritta) : null;
    const d = dur.current ? dur.current.value : '';
    LM.backlogInAbitudine(quella.id, giorni, { ora: o, durata: d ? +d : null });
    toast('Abitudine creata.', 0, 'refresh');
    chiudiSheet(); aggiornaNav(); render();
  };

  return (
    <div className="sc">
      <Etichetta testo="In che giorni" ico="calendar" />
      <div className="sc-gruppo">
        <div id="ab-giorni"><Giorni scelti={giorni} onCambia={mettiGiorni} /></div>
        <label className="sc-campo"><span>A che ora</span>
          <input type="time" className="tl-time" id="ab-ora" ref={ora} /></label>
        <label className="sc-campo"><span>Quanto dura</span>
          <select className="tl-dur" id="ab-dur" ref={dur} defaultValue="">
            {DURATE.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.t}</option>)}
          </select></label>
        <div className="sc-nota">Ora e durata sono facoltative.</div>
      </div>
      <Tasto tipo="pieno" misura="grande" piu="sc-primaria" id="ab-crea" onClick={crea}>
        <Segno nome="plus" /> Crea abitudine
      </Tasto>
    </div>
  );
}
