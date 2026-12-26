/* BILANCIO DELLA SETTIMANA: quello che si è ripetuto, e che cosa cambiare. */
import { Tasto } from '../../componenti/Tasto';
import { useState } from 'react';
import { LM } from '../../dati/dati';
import { Segno } from '../../componenti/componenti';
import { schermo } from '../../app/stato';
import { scordaBozza } from '../../app/bozze';
import { toast } from '../../app/messaggi';
import { festa } from '../../app/suoni';
import { render } from '../../app/app';
import { Campo } from './campi';

export function Settimana() {
  const s = LM.load(), wk = LM.weekKey(LM.todayKey()), rev = s.reviewSettimana[wk], giorni = LM.lastNDays(7), chiave = 'settimana/' + wk;
  const [testi] = useState<Record<string, string>>({}), detto = (k: string) => (testi[k] || '').trim();
  const numeri: [string | number, string][] = [
    [giorni.reduce((x, k) => x + (s.xpPerGiorno[k] || 0), 0), 'punti ottenuti'],
    [s.azioni.filter((a) => giorni.includes(a.data) && a.done).length, 'attività fatte'],
    [giorni.filter((k) => LM.giornoAttivo(k)).length + '/7', 'giorni attivi']
  ];
  const salva = () => {
    const xp = LM.salvaReviewSettimana({ vittorie: detto('w-vittorie'), blocchi: detto('w-blocchi'), imparato: detto('w-imparato'), prossima: detto('w-prossima') });
    scordaBozza(chiave);
    toast('Bilancio della settimana salvato', xp, 'bilancio');
    if (xp) { festa(); schermo.ritualiAperti = null; location.hash = '#/oggi'; }
    render();
  };
  const comune = { chiave, testi, largo: true };
  return (
    <div className="card">
      <p className="rituale-intro">Circa 10 minuti.</p>
      <div className="stat-periodo">Ultimi 7 giorni</div>
      <div className="eroe-statistiche" style={{ justifyContent: 'center', marginBottom: '16px' }}>
        {numeri.map(([v, eti]) => <div className="stat" key={eti}><span className="stat-val">{v}</span><span className="stat-eti">{eti}</span></div>)}
      </div>
      {/* qui si parla di quello che si è RIPETUTO: la scoperta che ne nasce vale
          più di un'osservazione di un giorno */}
      <Campo {...comune} id="w-vittorie" eti="Cosa ha funzionato questa settimana?" salvato={(rev && rev.vittorie) || ''} scoperta={{ id: 'w-vitt-lez', verso: 'si', forza: 'ripetuto' }} />
      <Campo {...comune} id="w-blocchi" eti="Cosa ti ha ostacolato?" salvato={(rev && rev.blocchi) || ''} scoperta={{ id: 'w-blocchi-lez', verso: 'no', forza: 'ripetuto' }} />
      <Campo {...comune} id="w-imparato" eti="Cosa hai imparato?" salvato={(rev && rev.imparato) || ''} />
      <Campo {...comune} id="w-prossima" eti="Cosa cambi la prossima settimana?" salvato={(rev && rev.prossima) || ''} />
      <div className="riga-flex mt">
        <Tasto tipo="pieno" misura="grande" id="btn-salva-sett" onClick={salva}><Segno nome="save" />{rev ? ' Aggiorna' : ' Salva'} <small>+{LM.XP_EVENTI.reviewSettimana} punti</small></Tasto>
        <Tasto tipo="velato" data-vai="esperimenti" onClick={() => { location.hash = '#/esperimenti'; }}><Segno nome="flask" /> Apri Scoperte</Tasto>
      </div>
    </div>
  );
}
