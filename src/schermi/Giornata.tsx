/* LA GIORNATA — quattro scale di tempo: giorno, settimana, mese, anno.

   Due gradini della stessa famiglia: sopra si sceglie la SEZIONE della porta, qui
   un VALORE dentro la sezione. La differenza è la misura, non l'icona. */
import type { NomeSegno } from '../grafica/icone';
import { useEffect, useRef } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
import { schermo } from '../app/stato';
import type { Orizzonte } from '../app/stato';
import { animaIngresso } from '../app/fogli';
import { setOrizzonte } from '../app/viste/giornata';
import { Giorno } from './giornata/Giorno';
import { Settimana } from './giornata/Settimana';
import { Mese } from './giornata/Mese';
import { Anno } from './giornata/Anno';

const SCALE: { id: Orizzonte; ico: NomeSegno; eti: string }[] = [
  { id: 'giorno', ico: 'unGiorno', eti: 'Giorno' },
  { id: 'settimana', ico: 'unaSettimana', eti: 'Settimana' },
  { id: 'mese', ico: 'unMese', eti: 'Mese' },
  { id: 'anno', ico: 'unAnno', eti: 'Anno' }
];
/* si anima solo cambiando scala o giorno, non a ogni spunta */
let mostrato = '';

export default function Giornata() {
  usaLM();
  const quale = schermo.giornataOrizzonte, ancora = schermo.giornataAncora, corpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mostrato !== quale + '|' + ancora) animaIngresso(corpo.current);
    mostrato = quale + '|' + ancora;
  }, [quale, ancora]);
  return (<>
    <Testa titolo="La giornata" giaNellaNav />
    <div className="segmenti mini-seg sotto-seg" id="orizz-nav">
      {SCALE.map((x) => (
        <button key={x.id} data-orizz={x.id} className={quale === x.id ? 'attivo' : ''} onClick={() => setOrizzonte(x.id)}>
          <span className="seg-ico"><Segno nome={x.ico} dim={13} acceso={x.id === quale} /></span>
          <span className="seg-eti">{x.eti}</span>
        </button>
      ))}
    </div>
    <div id="orizz-corpo" ref={corpo}>
      {quale === 'giorno' ? <Giorno k={ancora} /> : quale === 'settimana' ? <Settimana /> : quale === 'mese' ? <Mese /> : <Anno />}
    </div>
  </>);
}
