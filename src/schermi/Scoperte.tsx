/* SCOPERTE — due sezioni: il registro di quello che hai capito su di te, e gli
   esperimenti. */
import type { NomeSegno } from '../grafica/icone';
import type { ReactNode } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
import { schermo } from '../app/stato';
import { render } from '../app/app';
import { Registro } from './scoperte/Registro';
import { Esperimenti } from './scoperte/Esperimenti';
import { areaNuova } from '../app/aree';

function Linguetta({ id, ico, eti, quanti, attiva, onScegli }: {
  id: string; ico: NomeSegno; eti: ReactNode; quanti: number | null;
  attiva: boolean; onScegli: (id: string) => void;
}) {
  return (
    <button data-scop={id} className={attiva ? 'attivo' : ''} onClick={() => onScegli(id)}>
      <span className="seg-ico"><Segno nome={ico} dim={13} acceso={attiva} /></span>
      <span className="seg-eti">{eti}{quanti ? <> <span className="seg-n">{quanti}</span></> : null}</span>
    </button>
  );
}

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
      <Linguetta id="registro" ico="registro" eti="Registro"
        quanti={s.lezioni.length || null} attiva={quale === 'registro'} onScegli={scegli} />
      <Linguetta id="esperimenti" ico="flask" eti="Esperimenti"
        quanti={s.esperimenti.length || null} attiva={quale === 'esperimenti'} onScegli={scegli} />
    </div>
    <div id="scop-corpo">{quale === 'registro' ? <Registro /> : <Esperimenti />}</div>
  </>);
}
