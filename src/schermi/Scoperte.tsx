/* SCOPERTE — due sezioni: il registro di quello che hai capito su di te, e gli
   esperimenti. */
import { Linguetta } from '../componenti/Tasto';
import { usaLM } from '../componenti/usaLM';
import { Testa } from '../componenti/componenti';
import { schermo } from '../app/stato';
import { render } from '../app/app';
import { Registro } from './scoperte/Registro';
import { Esperimenti } from './scoperte/Esperimenti';
import { areaNuova } from '../app/aree';

/* quante ce ne sono, accanto alla parola */
const quante = (n: number) => (n ? <> <span className="seg-n">{n}</span></> : null);

export default function Scoperte() {
  const s = usaLM((LM) => LM.load());
  /* chi arriva dalla scheda di una scoperta trova il modulo già scritto: il nome
     è la domanda, la modifica è la cosa stessa */
  const da = schermo.lezDaProvare;
  if (da) {
    schermo.lezDaProvare = null;
    schermo.formExp = { nome: '«' + da.testo + '» è confermata?', int: da.testo, area: da.areaId || areaNuova(), metrica: '', durata: '14-14', lez: da.id };
  }
  /* e un modulo aperto sta dalla parte degli esperimenti: aprire la pagina sul
     registro vorrebbe dire far sparire quello che si stava scrivendo */
  if (schermo.formExp) schermo.sezScoperte = 'esperimenti';
  const quale = schermo.sezScoperte;
  const scegli = (id: string) => { schermo.sezScoperte = id; render(); };

  return (<>
    <Testa titolo="Scoperte" giaNellaNav />
    <div className="segmenti mini-seg sotto-seg" id="sez-scoperte">
      <Linguetta data-scop="registro" ico="registro" dimIco={13} attiva={quale === 'registro'} onClick={() => scegli('registro')}>Registro{quante(s.lezioni.length)}</Linguetta>
      <Linguetta data-scop="esperimenti" ico="flask" dimIco={13} attiva={quale === 'esperimenti'} onClick={() => scegli('esperimenti')}>Esperimenti{quante(s.esperimenti.length)}</Linguetta>
    </div>
    <div id="scop-corpo">{quale === 'registro' ? <Registro /> : <Esperimenti />}</div>
  </>);
}
