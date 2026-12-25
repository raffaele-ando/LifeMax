/* L'ANNO: dodici mesi piccoli. Ogni giorno è un quadratino che si accende con
   quanto hai fatto; toccando un mese ci si entra. */
import { LM } from '../../dati/dati';
import { giorno as comeGiorno } from '../../tipi/stato';
import { presa } from '../../tipi/presa';
import { Segno } from '../../componenti/componenti';
import { SegnoArea } from '../../componenti/aree';
import { areaById } from '../../app/righe';
import { schermo } from '../../app/stato';
import { scadInfo } from '../../app/tempo';
import { setOrizzonte } from '../../app/viste/giornata';
import { Navigatore } from './Navigatore';

const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const due = (n: number) => ('0' + n).slice(-2);

export function Anno() {
  const anno = schermo.giornataAncora.slice(0, 4), s = LM.snapshot(), oggi = LM.todayKey();
  const mesi = MESI.map((_, m) => Array.from({ length: new Date(+anno, m + 1, 0).getDate() }, (_x, g) => comeGiorno(anno + '-' + due(m + 1) + '-' + due(g + 1))));
  const tutti = mesi.flat(), punti = tutti.map((k) => s.xpPerGiorno[k] || 0), max = Math.max(1, ...punti);
  const scad = s.backlog.filter((b) => b.scadenza && b.scadenza.slice(0, 4) === anno).sort((a, b) => ((a.scadenza || '') < (b.scadenza || '') ? -1 : 1));
  const livello = (xp: number) => (xp <= 0 ? 0 : Math.min(4, Math.ceil(xp / max * 4)));
  return <>
    <Navigatore orizz="anno" da={schermo.giornataAncora} testo={anno} />
    <div className="an-numeri">
      <span><b>{tutti.filter((k) => LM.giornoAttivo(k)).length}</b>giorni attivi</span>
      <span><b>{s.azioni.filter((a) => a.done && a.data.slice(0, 4) === anno).length}</b>attività fatte</span>
      <span><b>{punti.reduce((a, b) => a + b, 0)}</b>punti</span>
    </div>
    <div className="an-mesi">
      {mesi.map((giorni, m) => {
        const attivi = giorni.filter((k) => LM.giornoAttivo(k)).length, primo = presa(giorni[0]);
        return (
          <button className={'an-mese' + (oggi.slice(0, 7) === primo.slice(0, 7) ? ' ora' : '')} data-an-mese={m} key={m} onClick={() => setOrizzonte('mese', primo)}>
            <span className="an-mese-testa"><b>{MESI[m]}</b>{attivi ? <small>{attivi}</small> : null}</span>
            <span className="an-mese-griglia">
              {Array.from({ length: (new Date(+anno, m, 1).getDay() + 6) % 7 }, (_, i) => <i className="vuota" key={'v' + i} />)}
              {giorni.map((k) => <i key={k} className={'l' + livello(s.xpPerGiorno[k] || 0) + (k === oggi ? ' oggi' : '') + (k > oggi ? ' poi' : '')} />)}
            </span>
          </button>
        );
      })}
    </div>
    {scad.length ? <div className="card mt"><h2><Segno nome="scadenza" /> Scadenze</h2><div className="an-scad-lista mt-s">
      {scad.map((b) => { const k = presa(b.scadenza); return <div className="an-scad" key={b.id}><span className={'scad-badge ' + scadInfo(k).cls}>{LM.fmtShort(k)}</span><span className="scad-testo">{b.testo}</span><SegnoArea area={areaById(b.areaId)} piu="tl-tag" /></div>; })}
    </div></div> : null}
  </>;
}
