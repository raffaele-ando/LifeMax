/* I DATI DI ESEMPIO, PRIMA DI TOGLIERLI. Dire «9 giorni» non basta per
   accorgersi di uno sbaglio: qui si vede ogni cosa che se ne va, col giorno, e
   quello che è tuo si tiene spegnendo il suo interruttore. */
import { useState } from 'react';
import { Tasto } from '../pezzi/pezzi';
import { LM } from '../dati/dati';
import { chiudiSheet, render, senzaSpazio, toast } from '../app/app';

export default function Esempio() {
  /* fermo a quando si è aperto: l'elenco non cambia sotto le dita */
  const [d] = useState(() => LM.descriviEsempio());
  const [tieni, setTieni] = useState<string[]>([]);
  const via = d.gruppi.filter((g) => !tieni.includes(g.chiave));
  const giorni = via.filter((g) => g.giorno && !g.titolo).length, altro = via.length - giorni;
  const quando = d.caricato[0];
  if (!d.gruppi.length) return <p className="gr-nota">Non ci sono dati di esempio.</p>;
  const cosa = [giorni ? giorni + (giorni === 1 ? ' giorno' : ' giorni') : '', altro ? altro + (altro === 1 ? ' altra cosa' : ' altre cose') : ''].filter(Boolean).join(' e ');
  function togli() {
    const n = LM.togliEsempio(tieni);
    if (n < 0) { senzaSpazio('togliere l’esempio', togli); return; }
    chiudiSheet(); render();
    toast('Tolti i dati di esempio.', 0, 'sparkles');
  }
  return (<>
    <p className="gr-nota" id="es-nota">
      Questi dati li ha inventati l’app{quando ? ', caricati ' + (/^(8|11)\b/.test(LM.fmtShort(quando)) ? 'l’' : 'il ') + LM.fmtShort(quando) : ''}: coincidono uno per uno con l’esempio. I minuti sono il tempo su un’area, il voto è quello di Fine giornata. Se riconosci qualcosa di tuo, spegni l’interruttore e resta. Prima di togliere faccio un backup.
    </p>
    {d.gruppi.map((g) => {
      const on = !tieni.includes(g.chiave), nome = g.titolo || (g.giorno ? LM.weekdayShort(g.giorno) + ' ' + LM.fmtShort(g.giorno) : '');
      return (
        <div className={'gr es-gruppo' + (on ? '' : ' es-resta')} key={g.chiave} data-esempio={g.chiave}>
          <div className="gr-riga">
            <span className="gr-eti"><b>{nome}</b><span className="gr-muto">{on ? 'va via' : 'resta'}</span></span>
            <button type="button" className={'interr' + (on ? ' on' : '')} role="switch" aria-checked={on ? 'true' : 'false'} aria-label={'Togli ' + nome}
              onClick={() => setTieni(on ? tieni.concat(g.chiave) : tieni.filter((k) => k !== g.chiave))}><i /></button>
          </div>
          <ul className="es-righe">
            {g.righe.map((r, i) => <li key={i} className={r.lungo ? 'es-lungo' : undefined}><span>{r.testo}</span>{r.valore ? <span className="gr-muto">{r.valore}</span> : null}</li>)}
          </ul>
        </div>
      );
    })}
    <Tasto id="es-rimuovi" piu="gr-salva" tipo="pieno" testo={via.length ? 'Rimuovi ' + cosa : 'Niente da rimuovere'} spento={!via.length} onClick={togli} />
  </>);
}
