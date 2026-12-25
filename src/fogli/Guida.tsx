/* PRIMI PASSI — cosa fa l'app, in tre passaggi e poi il resto.

   Il testo di ogni voce porta dentro del markup (un <b>, un <kbd>): si mette
   com'è. Riscriverlo pezzo per pezzo in JSX vorrebbe dire due copie dello
   stesso paragrafo, ed è il tipo di doppione che poi diverge senza che
   nessuno se ne accorga. */
import { Segno } from '../componenti/componenti';

function Voce({ ico, tit, testo }: { ico: string; tit: string; testo: string }) {
  return (
    <div className="guida-voce">
      <span className="guida-ico"><Segno nome={ico} /></span>
      <div><b>{tit}</b><p dangerouslySetInnerHTML={{ __html: testo }} /></div>
    </div>
  );
}

const VOCI: [string, string, string][] = [
  ['bolt', '1. Aggiungi una nota', 'Tocca + (o premi <kbd>C</kbd>) e scrivi. La trovi in <b>Attività</b>, in «Da sistemare».'],
  ['lista', '2. Sistema le note', 'In <b>Attività</b> scegli per ogni nota: <b>Oggi</b>, <b>Da fare</b> o <b>Scarta</b>. Le attività in «Da fare» restano lì finché non le sposti in Oggi.'],
  ['target', '3. Completa un’attività alla volta', '<b>Oggi</b> mostra l’attività da fare adesso. Al mattino scegli le priorità in <b>Rituali</b>. La sera compila <b>Fine giornata</b>.'],
  ['giornata', 'La giornata', 'Mostra sonno, pasti, abitudini e attività con un orario. In alto scegli giorno, settimana, mese o anno.'],
  ['polso', 'Check-in', 'Dai un voto da 1 a 5 a energia, concentrazione e umore. L’andamento nei giorni conta più del valore di oggi.'],
  ['funziona', 'Scoperte', 'In <b>Scoperte</b> scrivi cosa funziona e cosa non funziona per te. Per ognuna indichi quanto è certa.'],
  ['flask', 'Esperimenti', 'Con un esperimento verifichi una scoperta. Provi una modifica, per esempio sport al mattino, e l’app confronta i dati prima e dopo.'],
  ['dashboard', 'Andamento e Diario', 'In <b>Andamento</b> vedi progressi e costanza. Nel <b>Diario</b>, dal Profilo, vedi quello che hai fatto giorno per giorno.'],
  ['dati', 'I dati', 'L’app crea backup automatici. Puoi esportare e importare i dati in un file. Con un account Google li trovi su tutti i dispositivi.']
];

export default function Guida() {
  return (<>
    <div className="imp-nota" style={{ marginTop: 0 }}>
      Usa LifeMax in tre passaggi: <b>annota</b> quello che ti viene in mente, <b>decidi</b> cosa farne, <b>completa</b> un’attività alla volta.
    </div>
    <div className="guida">
      {VOCI.map(([ico, tit, testo]) => <Voce key={tit} ico={ico} tit={tit} testo={testo} />)}
    </div>
  </>);
}
