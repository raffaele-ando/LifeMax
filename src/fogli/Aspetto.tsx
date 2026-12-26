/* ASPETTO: il tema e tre interruttori. Le scelte di prima (stile, forma di Oggi,
   barra, scorrimento) restano nei dati di chi le aveva fatte, ma non chiedono più
   niente a nessuno. */
import type { NomeSegno } from '../grafica/icone';
import { LM } from '../dati/dati';
import type { Stato } from '../tipi/stato';
import { Segno } from '../componenti/componenti';
import { Interruttore } from '../componenti/Interruttore';
import { usaLM } from '../componenti/usaLM';
import { setEffetti, setModo } from '../app/aspetto';
import { suona, vibra } from '../app/suoni';

const TEMI: [Stato['profilo']['modo'], NomeSegno, string][] = [['auto', 'automatico', 'Automatico'], ['light', 'sun', 'Chiaro'], ['dark', 'moon', 'Scuro']];

/* `stato`: l'icona ha una forma accesa e una spenta, e segue l'interruttore */
function Riga({ eti, ico, acceso, stato, onCambia }: { eti: string; ico: NomeSegno; acceso: boolean; stato?: boolean; onCambia: () => void }) {
  return <div className="lista-riga sc-riga int-riga"><span className="sc-eti"><Segno nome={ico} acceso={stato ? acceso : undefined} /> {eti}</span>
    <Interruttore acceso={acceso} etichetta={eti} onCambia={onCambia} /></div>;
}

export default function Aspetto() {
  usaLM();
  const p = LM.load().profilo, suono = (p.suono || 'si') === 'si', vibrazione = (p.vibra || 'si') === 'si', effetti = (p.effetti || 'pieni') !== 'minimi';
  /* si prova subito: un interruttore del suono che non fa sentire il suono che
     accende chiede di andare a cercarlo altrove */
  const scrivi = (k: 'suono' | 'vibra', si: boolean) => {
    LM.load().profilo[k] = si ? 'si' : 'no'; LM.save();
    if (si) (k === 'suono' ? suona : vibra)('leggero');
  };
  return (
    <div className="sc"><div className="lista">
      <div className="lista-riga sc-riga sc-riga-alta"><span className="sc-eti">Tema</span>
        <span className="sc-val"><span className="segmenti imp-seg" id="seg-modo">
          {TEMI.map(([v, ico, eti]) => <button key={v} data-modo={v} className={(p.modo || 'auto') === v ? 'attivo' : ''} onClick={() => setModo(v)}><Segno nome={ico} acceso={(p.modo || 'auto') === v} />{eti}</button>)}
        </span></span></div>
      <Riga eti="Suoni" ico="suoni" stato acceso={suono} onCambia={() => scrivi('suono', !suono)} />
      <Riga eti="Vibrazione" ico="vibrazione" acceso={vibrazione} onCambia={() => scrivi('vibra', !vibrazione)} />
      <Riga eti="Animazioni" ico="movimento" acceso={effetti} onCambia={() => setEffetti(effetti ? 'minimi' : 'pieni')} />
    </div></div>
  );
}
