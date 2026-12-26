/* IL TEMPO COL TIMER, giorno per giorno, dalla prima all'ultima. Ogni pezzo si
   corregge: i minuti giusti (la pausa che non hai fatto, il timer lasciato
   andare a vuoto), l'area giusta, oppure via.

   Guardava solo gli ultimi quattordici giorni, senza dirlo: quelle più vecchie
   c'erano e sembravano perse. In fondo si cercano quelle rimaste nelle copie. */
import { Tasto } from '../componenti/Tasto';
import { RigaGruppo } from '../componenti/righe';
import { useState } from 'react';
import { LM } from '../dati/dati';
import type { Giorno, Sessione } from '../tipi/stato';
import { areaById, areeAttive } from '../app/aree';
import { etichettaGiorno, fmtOre } from '../app/tempo';
import { Segno } from '../componenti/componenti';
import { Vuoto } from '../componenti/Vuoto';
import { IlloTimer } from '../grafica/Illustrazioni';

const PEZZO = 14;

function ora(ms: number): string {
  const d = new Date(ms);
  return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}

/* le sessioni che una copia di sicurezza ha dentro e qui non ci sono */
function Ritrovate({ fatto }: { fatto: () => void }) {
  const [trovate, setTrovate] = useState<'no' | 'cerco' | Sessione[]>('no');
  const cerca = () => {
    setTrovate('cerco');
    const c = window.LMCloud;
    const dalCloud = c && c.available && c.statiDelleCopie ? c.statiDelleCopie() : Promise.resolve([]);
    void dalCloud.catch(() => []).then((st) => setTrovate(LM.sessioniNelleCopie(st)));
  };
  if (trovate === 'no') return <Tasto piu="mt" id="ses-cerca" onClick={cerca}><Segno nome="archivio" dim={15} /> Cerca sessioni nei backup</Tasto>;
  if (trovate === 'cerco') return <p className="lista-nota mt" role="status">Ricerca nei backup in corso…</p>;
  if (!trovate.length) return <p className="lista-nota mt" role="status">Nessun’altra sessione nei backup.</p>;
  return (<div id="ses-ritrovate">
    <div className="gr-titolo ses-titolo"><span>Trovate nei backup</span><span className="gr-muto">{trovate.length}</span></div>
    <div className="gr">
      {trovate.map((x) => (
        <RigaGruppo piu="ses-riga" key={x.id}>
          <span className="ses-cosa"><b>{x.testo || 'Concentrazione'}</b>
            <small>{etichettaGiorno(x.giorno)}, {ora(x.inizio)} · {x.daConfermare ? 'minuti da indicare' : x.minuti + ' min'}</small></span>
          <Tasto misura="mini" piu="ses-rimetti" onClick={() => { LM.riprendiSessione(x); setTrovate(trovate.filter((y) => y.id !== x.id)); fatto(); }}>Ripristina</Tasto>
        </RigaGruppo>
      ))}
    </div>
  </div>);
}

export default function Sessioni() {
  const [, ridisegna] = useState(0);
  const [quanti, setQuanti] = useState(PEZZO);
  const rifai = () => ridisegna((n) => n + 1);
  const giorni: Giorno[] = LM.giorniConTempo();
  return (
    <div className="sc">
      {giorni.length ? null : <div><Vuoto illo={IlloTimer} titolo="Nessuna sessione." frase="Avvia un timer da Oggi. Qui trovi le sessioni e i minuti." /></div>}
      {giorni.slice(0, quanti).map((g) => {
        const lista = LM.sessioniDi(g), prima = LM.minutiDiPrima(g);
        const tot = Object.values(LM.minutiDi(g)).reduce((n, x) => n + x, 0) + lista.reduce((n, x) => n + (x.areaId ? 0 : x.minuti || 0), 0);
        return (
          <div key={g}>
            <div className="gr-titolo ses-titolo"><span>{etichettaGiorno(g)}</span><span className="gr-muto">{fmtOre(tot)}</span></div>
            <div className="gr">
              {lista.map((x) => (
                <RigaGruppo piu="ses-riga" key={x.id}>
                  <span className="ses-cosa">
                    <b>{x.testo || 'Concentrazione'}</b>
                    <span className="ses-sotto">{ora(x.inizio)}
                      <select className="ses-area" aria-label="Area" value={x.areaId || ''}
                        onChange={(e) => { LM.modificaSessione(x.id, { areaId: e.target.value || null }); rifai(); }}>
                        <option value="">Nessuna area</option>
                        {areeAttive().map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                      </select></span>
                    {x.daConfermare ? <small>Il timer non è stato fermato. Quanti minuti hai lavorato?</small> : null}
                  </span>
                  <input type="number" className="gr-val ses-min" min={0} max={600} inputMode="numeric" placeholder="?"
                    key={x.id + ':' + x.minuti} defaultValue={x.daConfermare ? '' : x.minuti} aria-label="Minuti"
                    onBlur={(e) => { const v = +e.target.value; if (e.target.value !== '' && !isNaN(v) && v !== x.minuti) { LM.modificaSessione(x.id, { minuti: v }); rifai(); } }} />
                  <span className="ses-u" aria-hidden="true">min</span>
                  <button className="gr-via" aria-label="Elimina sessione"
                    onClick={() => { LM.togliSessione(x.id); rifai(); }}><Segno nome="x" dim={13} /></button>
                </RigaGruppo>
              ))}
              {/* la prima versione teneva solo il totale del giorno per area */}
              {Object.keys(prima).filter((a) => (prima[a] || 0) > 0).map((a) => (
                <RigaGruppo piu="ses-riga" key={'prima-' + a}>
                  <span className="ses-cosa"><b>{areaById(a).nome}</b><small>Totale del giorno</small></span>
                  <span className="ses-fisso">{prima[a]} min</span>
                </RigaGruppo>
              ))}
            </div>
          </div>
        );
      })}
      {giorni.length > quanti ? <button className="lista-altre" id="ses-altre" onClick={() => setQuanti(quanti + 30)}>Mostra altre ({giorni.length - quanti} giorni)</button> : null}
      <Ritrovate fatto={rifai} />
    </div>
  );
}
