/* UNA DOMANDA IMPORTANTE. La fa l'app e non il browser: il titolo è la domanda, una
   riga spiega la conseguenza, i tasti nominano l'azione (linee guida Apple, Alerts). */
import { Tasto } from '../componenti/Tasto';
import { domanda, rispondi } from '../app/messaggi';

export function Avviso() {
  if (!domanda) return null;
  const { titolo, testo, azione, annulla, pericolo } = domanda;
  return (
    <div className="avviso" role="alertdialog" aria-modal="true" aria-labelledby="avv-tit" aria-describedby={testo ? 'avv-txt' : undefined} tabIndex={-1}>
      <h2 id="avv-tit">{titolo}</h2>
      {testo ? <p id="avv-txt">{testo}</p> : null}
      <div className="avviso-azioni">
        <Tasto misura="grande" piu="avv-no" onClick={() => rispondi(false)}>{annulla || 'Annulla'}</Tasto>
        <Tasto tipo={pericolo ? 'pericolo' : 'pieno'} misura="grande" piu="avv-si" onClick={() => rispondi(true)}>{azione || 'Continua'}</Tasto>
      </div>
    </div>
  );
}
