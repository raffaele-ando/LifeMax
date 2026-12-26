/* I DATI DI ESEMPIO, PRIMA DI TOGLIERLI: ogni cosa che se ne va, col giorno.
   Si guarda e basta, niente da scegliere: qui c'è solo quello che coincide con
   l'esempio (`trovaEsempio` in dati/esempio.ts). Chiedere «vuoi tenerlo?» di una cosa
   inventata faceva solo venire il dubbio che non lo fosse. */
import { maiuscola } from '../app/parole';
import { Tasto } from '../componenti/Tasto';
import { RigaGruppo } from '../componenti/righe';
import { useState } from 'react';
import { LM } from '../dati/dati';
import { chiudiSheet } from '../app/fogli';
import { render } from '../app/app';
import { senzaSpazio } from '../app/viste/impostazioni';
import { toast } from '../app/messaggi';

export default function Esempio() {
  /* fermo a quando si è aperto: l'elenco non cambia sotto le dita */
  const [d] = useState(() => LM.descriviEsempio());
  const giorni = d.gruppi.filter((g) => g.giorno && !g.titolo).length, altro = d.gruppi.length - giorni;
  const quando = d.caricato[0] ? LM.fmtShort(d.caricato[0]) : '';
  if (!d.gruppi.length) return <p className="gr-nota">Non ci sono dati di esempio.</p>;
  const cosa = [giorni ? giorni + (giorni === 1 ? ' giorno' : ' giorni') : '', altro ? altro + (altro === 1 ? ' altra voce' : ' altre voci') : ''].filter(Boolean).join(' e ');
  function togli() {
    if (LM.togliEsempio() < 0) { senzaSpazio('rimuovere i dati di esempio', togli); return; }
    chiudiSheet(); render();
    toast('Dati di esempio rimossi.', 0, 'sparkles');
  }
  return (<>
    <p className="gr-nota" id="es-nota">
      Questi dati sono inventati{quando ? ', caricati ' + (/^(8|11)\b/.test(quando) ? 'l’' : 'il ') + quando : ''}. I tuoi dati non sono in questo elenco e restano. I minuti indicano il tempo per area, i voti vengono da Fine giornata. Prima della rimozione si crea un backup.
    </p>
    {d.gruppi.map((g) => (
      <div className="gr es-gruppo" key={g.chiave} data-esempio={g.chiave}>
        <RigaGruppo><b>{g.titolo || (g.giorno ? LM.weekdayShort(g.giorno) + ' ' + LM.fmtShort(g.giorno) : '')}</b></RigaGruppo>
        <ul className="es-righe">
          {g.righe.map((r, i) => <li key={i} className={r.lungo ? 'es-lungo' : undefined}><span>{r.testo}</span>{r.valore ? <span className="gr-muto">{maiuscola(r.valore)}</span> : null}</li>)}
        </ul>
      </div>
    ))}
    <Tasto tipo="pieno" piu="gr-salva" id="es-rimuovi" onClick={togli}>Rimuovi {cosa}</Tasto>
  </>);
}
