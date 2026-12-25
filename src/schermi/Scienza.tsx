/* PERCHÉ L'APP È FATTA COSÌ — la più semplice di tutte: si legge e basta,
   nessun comando. Serve a rodare il metodo prima delle schermate difficili. */
import type { CSSProperties } from 'react';
import { Segno, Testa } from '../componenti/componenti';
import { PRINCIPI } from '../app/viste/scienza';
import type { Principio } from '../app/viste/scienza';
import { html } from '../componenti/grezzo';

const CLASSE: Record<Principio['evidenza'], string> = {
  alta: 'evidenza-alta', media: 'evidenza-media', euristica: 'evidenza-euristica'
};
const ETICHETTA: Record<Principio['evidenza'], string> = {
  alta: 'Prove forti', media: 'Prove medie', euristica: 'Pratica clinica'
};

/* `--i` è il posto della card nella griglia: lo stile lo usa per far entrare
   le schede una dopo l'altra. In React una proprietà personalizzata non sta
   nel tipo di `style`, e non è un caso limite da aggirare con `any`: è
   davvero fuori dallo standard CSS, quindi la si dichiara qui. */
type StileConIndice = CSSProperties & { '--i': number };

export default function Scienza() {
  return (<>
    <Testa titolo="Basi scientifiche" sottotitolo="Le ricerche dietro ogni funzione, con le fonti." />
    <div className="card">
      <div className="sotto con-evidenza" style={{ margin: 0 }} {...html(
        '<span class="evidenza evidenza-alta">Prove forti</span> più studi di alta qualità.<br><span class="evidenza evidenza-media">Prove medie</span> studi solidi, non definitivi.<br><span class="evidenza evidenza-euristica">Pratica clinica</span> usata dagli esperti, non ancora dimostrata.<br>Per sapere cosa funziona per te, usa <b>Scoperte</b>.')} />
    </div>
    <div className="griglia griglia-2 mt">
      {PRINCIPI.map((p, i) => (
        <div className="card scienza-card" style={{ '--i': i } as StileConIndice} key={p.titolo}>
          <div className="riga-flex" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <h2 style={{ margin: 0 }} {...html(p.titolo)} />
            <span className={'evidenza ' + CLASSE[p.evidenza]}>{ETICHETTA[p.evidenza]}</span>
          </div>
          <p style={{ fontSize: 'var(--f-voce)', color: 'var(--inchiostro-2)' }} {...html(p.claim)} />
          <div className="uso" {...html('<b>Nell’app:</b> ' + p.uso)} />
          <div className="fonte"><Segno nome="fonte" /><span {...html(p.fonti)} /></div>
        </div>
      ))}
    </div>
  </>);
}
