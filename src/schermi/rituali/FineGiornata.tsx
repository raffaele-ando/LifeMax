/* FINE GIORNATA: un voto alle aree, che cosa è andato bene, che cosa ha
   ostacolato. Le aree toccate oggi stanno in cima. */
import { Tasto } from '../../componenti/Tasto';
import { segnoNoto } from '../../grafica/icone';
import { useState } from 'react';
import { LM } from '../../dati/dati';
import { Segno } from '../../componenti/componenti';
import { areeAttive } from '../../app/aree';
import { schermo } from '../../app/stato';
import { scordaBozza } from '../../app/bozze';
import { toast } from '../../app/messaggi';
import { festa } from '../../app/suoni';
import { render } from '../../app/app';
import { Campo } from './campi';

export function FineGiornata() {
  const t = LM.todayKey(), s = LM.load(), rev = s.reviewSera[t], voti = s.valutazioni[t] || {}, chiave = 'sera/' + t;
  const toccate = new Set(LM.azioniDiOggi().map((a) => a.areaId)), prima = (id: string) => (toccate.has(id) ? 0 : 1);
  const [testi] = useState<Record<string, string>>({}), [, rifai] = useState(0);
  const salva = () => {
    const xp = LM.salvaReviewSera({ vittoria: (testi['sera-vittoria'] || '').trim(), blocco: (testi['sera-blocco'] || '').trim(), shutdown: true });
    scordaBozza(chiave);
    toast('Fine giornata salvata', xp, 'moon');
    if (xp) { festa(); schermo.ritualiAperti = null; location.hash = '#/oggi'; }
    render();
  };
  return (
    <div className="card">
      <p className="rituale-intro">Circa 2 minuti.</p>
      <label className="campo">Che voto dai a ogni area? <span className="campo-nota"><span className="nowrap">1 è il minimo</span>, <span className="nowrap">5 il massimo</span></span></label>
      <div id="voti-aree">
        {areeAttive().slice().sort((a, b) => prima(a.id) - prima(b.id)).map((a) => (
          <div className="voto-area" data-area={a.id} style={{ '--c-area': LM.coloreArea(a) }} key={a.id}>
            <span className="nome"><Segno nome={segnoNoto(a.icona)} /> {a.nome}</span>
            <span className="stelline">{[1, 2, 3, 4, 5].map((v) => <button key={v} data-v={v} className={voti[a.id] === v ? 'sel' : ''}
              onClick={() => { LM.valutaArea(a.id, v); rifai((n) => n + 1); }}>{v}</button>)}</span>
          </div>
        ))}
      </div>
      <Campo id="sera-vittoria" chiave={chiave} eti="Cosa è andato bene oggi?" salvato={(rev && rev.vittoria) || ''} segnaposto="Per esempio: niente telefono" testi={testi}
        scoperta={{ id: 'sera-vitt-lez', verso: 'si', forza: 'notato' }} />
      <Campo id="sera-blocco" chiave={chiave} eti="Cosa ti ha ostacolato?" salvato={(rev && rev.blocco) || ''} segnaposto="Per esempio: troppe notifiche" testi={testi}
        scoperta={{ id: 'sera-blocco-lez', verso: 'no', forza: 'notato' }} />
      <div className="riga-flex mt">
        <Tasto tipo="pieno" misura="grande" id="btn-salva-sera" onClick={salva}>
          <Segno nome={rev ? 'save' : 'moon'} />{rev ? ' Aggiorna' : ' Salva'} <small>+{LM.XP_EVENTI.reviewSera} punti</small></Tasto>
      </div>
    </div>
  );
}
