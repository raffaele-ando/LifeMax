/* AREE: una scheda per ogni area, coi voti e i minuti degli ultimi giorni. */
import { segnoNoto } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import { LineaPiccola, fmtNum } from '../../grafica/Grafici';
import { Segno } from '../../componenti/componenti';
import { areeAttive } from '../../app/aree';

export function Aree() {
  return (
    <div className="griglia griglia-aree" id="griglia-aree">
      {areeAttive().map((a, i) => {
        const media = LM.mediaValutazioneArea(a.id, 7);
        return (
          <div className="card card-area card-hover" key={a.id} style={{ '--i': i, '--c-area': LM.coloreArea(a) }}>
            <div className="testata"><span className="icona-area"><Segno nome={segnoNoto(a.icona)} /></span>{a.nome}</div>
            <LineaPiccola id={'spark-' + a.id} punti={LM.serieValutazioni(a.id, 14)} min={1} max={5} colore={LM.coloreArea(a)}
              titolo={'Voti di ' + a.nome + ' negli ultimi 14 giorni'} unita="/5" />
            <div className="area-metriche">
              <div><b>{media ? fmtNum(media) : '—'}</b><span>voto medio</span></div>
              <div><b>{LM.serieMinuti(a.id, 7).reduce((x, p) => x + p.valore, 0)}</b><span>minuti</span></div>
            </div>
            <p className="area-periodo">Ultimi 7 giorni</p>
            <div className="sistema-nota">{a.sistema}</div>
          </div>
        );
      })}
    </div>
  );
}
