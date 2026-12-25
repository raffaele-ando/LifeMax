/* LA SCHEDA IN CIMA AD ANDAMENTO: giorni di fila, quanto ti riesce, la
   settimana. Risponde a una domanda sola. */
import { useEffect, useRef } from 'react';
import { LM } from '../../dati/dati';
import { countUp } from '../../gesti/animazioni';
import { IlloBarre } from '../../grafica/Illustrazioni';
import { Segno } from '../../componenti/componenti';
import { Vuoto } from '../../componenti/Vuoto';

const INIZIALI = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];

/* Il numero sale da zero la prima volta e quando cambia, non a ogni ridisegno.
   React scrive lo `0` una volta sola e poi quel testo non lo tocca più: da lì
   in avanti il nodo è dell'animazione. */
function Percento({ quanto }: { quanto: number }) {
  const rif = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const n = rif.current;
    if (n && n.textContent !== String(quanto)) countUp(n, quanto);
  }, [quanto]);
  return <span id="som-pct" ref={rif}>0</span>;
}

export function Eroe() {
  const bil = LM.bilancio(30);
  if (!bil.messe) {
    /* ANCORA PRESTO. Un «—» al posto di un numero fa sembrare l'app rotta, e uno
       zero è peggio: dice che hai fallito tutto quando non hai ancora avuto un
       giorno chiuso. Si dice quello che c'è, e quanto manca perché ci sia un
       conto. */
    const quante = LM.quanteFatte();
    return (
      <div className="card som">
        <Vuoto illo={IlloBarre} titolo="Dati non ancora sufficienti." frase={quante
          ? 'Hai completato ' + quante + ' attività. La percentuale compare dopo il primo giorno concluso.'
          : 'Aggiungi un’attività a un giorno. Da domani qui vedi i risultati.'} />
      </div>
    );
  }
  const fila = LM.streak().corrente, sett = LM.heatmapConsistenza(1), oggi = LM.todayKey();
  return (
    <div className="card som">
      <div className="som-testa">
        <span className="som-fiamma" role="img" aria-label={fila + ' giorni di fila'}><Segno nome="flame" dim={26} piu="fiamma" /><b>{fila}</b><small>{fila === 1 ? 'giorno di fila' : 'giorni di fila'}</small></span>
        <span className="som-quota"><b><Percento quanto={Math.round(bil.tasso * 100)} />%</b><small>{bil.fatte} fatte su {bil.messe} in 30 giorni</small></span>
      </div>
      <div className="som-sett">
        {sett.map((g) => {
          const fatto = LM.giornoAttivo(g.data);
          return <span key={g.data} className={'som-g' + (fatto ? ' fatto' : '') + (g.data === oggi ? ' oggi' : '')}>
            <i>{fatto ? <Segno nome="check" /> : null}</i><small>{INIZIALI[new Date(g.data + 'T12:00:00').getDay()]}</small>
          </span>;
        })}
      </div>
      {/* la serie regge un giorno vuoto: se nella striscia c'è un buco, si dice
          perché il numero non si è azzerato */}
      {fila > 1 && sett.some((g) => g.data !== oggi && !LM.giornoAttivo(g.data))
        ? <div className="som-nota">La serie si interrompe dopo due giorni vuoti di fila.</div> : null}
    </div>
  );
}
