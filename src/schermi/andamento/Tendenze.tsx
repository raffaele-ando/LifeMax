/* GRAFICI: i check-in nel tempo e i minuti per area, sullo stesso periodo. */
import { Linguetta } from '../../componenti/Tasto';
import { segnoNoto } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import { Barre, PiuLinee } from '../../grafica/Grafici';
import { Segno } from '../../componenti/componenti';
import { schermo } from '../../app/stato';
import { render } from '../../app/app';
import { SfogliaTempo } from './SfogliaTempo';

const PERIODI: [number, string][] = [[14, '14 giorni'], [30, '30 giorni'], [90, '3 mesi'], [365, 'Anno']];

export function Tendenze() {
  const { periodo, indietro } = schermo.andamento;
  const fine = LM.addDays(LM.todayKey(), -indietro * periodo), da = LM.addDays(fine, 1 - periodo);
  const cambia = (p: number, i: number) => { schermo.andamento.periodo = p; schermo.andamento.indietro = i; render(); };
  return <>
    <div className="card" style={{ '--i': 0 }}>
      <div className="card-testa">
        <h2><Segno nome="polso" /> Energia, concentrazione e umore</h2>
        <div className="segmenti mini-seg" id="seg-periodo">
          {PERIODI.map(([g, eti]) => <Linguetta key={g} data-g={g} attiva={periodo === g} onClick={() => cambia(g, 0)}>{eti}</Linguetta>)}
        </div>
      </div>
      <SfogliaTempo id="trend-nav" da={da} a={fine} prima={da > LM.primoGiorno()} dopo={indietro > 0} onVai={(v) => cambia(periodo, indietro + v)} />
      {/* i colori delle tre linee sono i dati del sistema (token.css, `--dato-*`):
          oro, blu e inchiostro, che si distinguono anche per luminosità */}
      <PiuLinee id="trend-checkin" min={1} max={5} titolo="Andamento di energia, concentrazione e umore" serie={[
        { nome: 'Energia', colore: 'var(--dato-1)', punti: LM.serieCheckin('energia', periodo, fine) },
        { nome: 'Concentrazione', colore: 'var(--dato-2)', punti: LM.serieCheckin('focus', periodo, fine) },
        { nome: 'Umore', colore: 'var(--dato-3)', punti: LM.serieCheckin('umore', periodo, fine) }
      ]} />
    </div>
    <div className="card mt" style={{ '--i': 1 }}>
      <h2><Segno nome="tempospeso" /> Tempo per area</h2>
      <Barre id="hbar-minuti" unita="min" voci={LM.minutiSettimanaPerArea(periodo, fine).sort((a, b) => b.minuti - a.minuti)
        .map((r) => ({ nome: r.area.nome, valore: r.minuti, colore: LM.coloreArea(r.area), icona: <Segno nome={segnoNoto(r.area.icona)} /> }))} />
    </div>
  </>;
}
