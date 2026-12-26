/* PIANO DEL GIORNO: scegliere le priorità, e quando si comincia. Tre è il
   consiglio, non un muro: chi ha una giornata piena scrive quello che gli
   serve. */
import { Tasto } from '../../componenti/Tasto';
import { useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import { Segno } from '../../componenti/componenti';
import { SceltaArea, SegnoArea } from '../../componenti/aree';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { areaById, areaNuova } from '../../app/aree';
import { scordaBozza } from '../../app/bozze';
import { toast } from '../../app/messaggi';
import { render } from '../../app/app';
import { Campo } from './campi';

export function Piano() {
  const t = LM.todayKey(), piano = LM.load().pianoMattina[t], oggi = LM.azioniDiOggi(), chiave = 'piano/' + t;
  const base = areaNuova(), area = useRef(''), [testi] = useState<Record<string, string>>({});
  const aggiungi = (testo: string) => { LM.aggiungiAzione(testo, area.current || base, { mit: LM.serveMit() }); render(); };
  const salva = () => {
    const quando = (testi['piano-ifthen'] || '').trim();
    scordaBozza(chiave);
    const xp = LM.salvaPianoMattina(quando), prima = LM.azioniDiOggi().find((a) => a.mit);
    if (prima) { prima.ifThen = quando; LM.save(); }
    toast(xp ? 'Piano del giorno salvato' : 'Aggiornato', xp, 'sun');
    /* la prima volta del giorno il piano è appena nato: si va a farlo. Se lo stai
       solo aggiornando resti dove sei. */
    if (!piano) location.hash = '#/oggi'; else render();
  };
  return (
    <div className="card">
      <p className="rituale-intro">La prima priorità è la più importante.</p>
      <div className="lista-azioni" id="piano-lista">
        {oggi.length ? oggi.map((a) => (
          <div className={'riga-azione' + (a.done ? ' fatta' : '')} key={a.id}>
            <span className="testo">{a.testo}</span>
            {a.mit ? <span className="tag-mit"><Segno nome="star" dim={11} />Priorità</span> : null}
            <SegnoArea area={areaById(a.areaId)} dim={15} piu="tag-area" />
          </div>
        )) : <div className="vuoto">Nessuna priorità. La prima che aggiungi è la più importante.</div>}
      </div>
      <div className="mt-s">
        <RigaAggiunta id="agg-piano" segnaposto={oggi.length ? 'Altra priorità' : 'Priorità di oggi'} onInvio={aggiungi}>
          <label className="agg-area"><span className="agg-eti">in</span><SceltaArea id="agg-piano-area" area={base} onScegli={(a) => { area.current = a; }} /></label>
        </RigaAggiunta>
      </div>
      {oggi.length > 3 ? <div className="sotto" style={{ margin: '8px 0 0' }}>Hai {oggi.length} attività per oggi. Più di tre sono difficili da completare: in <i>La giornata</i> puoi spostarne alcune a domani.</div> : null}
      <Campo id="piano-ifthen" chiave={chiave} eti="Quando inizi?" salvato={piano ? piano.intenzione : ''} segnaposto="Per esempio: alle 9:00" testi={testi} />
      <div className="riga-flex mt">
        <Tasto tipo="pieno" misura="grande" id="btn-salva-piano" onClick={salva}><Segno nome="save" />{piano ? ' Aggiorna' : ' Salva'} <small>+{LM.XP_EVENTI.pianoMattina} punti</small></Tasto>
      </div>
    </div>
  );
}
