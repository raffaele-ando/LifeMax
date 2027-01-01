/* PERCHÉ L'APP È FATTA COSÌ — la più semplice di tutte: si legge e basta,
   nessun comando. Serve a rodare il metodo prima delle schermate difficili. */
import { Segno } from '../componenti/Segno';
import { Testa } from '../componenti/Testa';
import { PRINCIPI } from '../app/viste/scienza';
import type { Principio } from '../app/viste/scienza';

const CLASSE: Record<Principio['evidenza'], string> = {
  alta: 'evidenza-alta', media: 'evidenza-media', euristica: 'evidenza-euristica'
};
const ETICHETTA: Record<Principio['evidenza'], string> = {
  alta: 'Prove forti', media: 'Prove medie', euristica: 'Pratica clinica'
};

export default function Scienza() {
  return (<>
    <Testa titolo="Basi scientifiche" sottotitolo="Le ricerche dietro ogni funzione, con le fonti." />
    <div className="card">
      <div className="sotto con-evidenza" style={{ margin: 0 }}>
        <span className="evidenza evidenza-alta">Prove forti</span> più studi di alta qualità.<br />
        <span className="evidenza evidenza-media">Prove medie</span> studi solidi, non definitivi.<br />
        <span className="evidenza evidenza-euristica">Pratica clinica</span> usata dagli esperti, non ancora dimostrata.<br />
        Per sapere cosa funziona per te, usa <b>Scoperte</b>.
      </div>
    </div>
    <div className="griglia griglia-2 mt">
      {PRINCIPI.map((p, i) => (
        <div className="card scienza-card" style={{ '--i': i }} key={p.titolo}>
          <div className="riga-flex" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <h2 style={{ margin: 0 }}>{p.titolo}</h2>
            <span className={'evidenza ' + CLASSE[p.evidenza]}>{ETICHETTA[p.evidenza]}</span>
          </div>
          <p style={{ fontSize: 'var(--f-voce)', color: 'var(--inchiostro-2)' }}>{p.claim}</p>
          <div className="uso"><b>Nell’app:</b> {p.uso}</div>
          <div className="fonte"><Segno nome="fonte" /><span>{p.fonti}</span></div>
        </div>
      ))}
    </div>
  </>);
}
