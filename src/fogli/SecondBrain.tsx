/* SECOND BRAIN COLLEGATO. Tre domande, nell'ordine di chi apre: è collegato?
   che cosa passa? è andata? */
import { useEffect, useState } from 'react';
import { usaLM } from '../pezzi/usaLM';
import { collega, collegato, progetti, scambia, scollega, situazioneQui } from '../ponte/ponte';

function fa(ts: number): string {
  if (!ts) return 'non ancora';
  const m = Math.floor((Date.now() - ts) / 60000);
  return m < 1 ? 'adesso' : m < 60 ? m + ' min fa' : m < 1440 ? Math.floor(m / 60) + ' h fa' : Math.floor(m / 1440) + ' g fa';
}

export default function SecondBrain() {
  usaLM();
  const [, ridisegna] = useState(0);
  useEffect(() => {
    const via = () => ridisegna((n) => n + 1);
    window.addEventListener('lm:ponte', via);
    if (collegato()) void scambia();
    return () => window.removeEventListener('lm:ponte', via);
  }, []);
  const si = collegato(), q = situazioneQui(), n = progetti().length;
  return (<>
    <div className="gr" id="sb-stato">
      <div className="gr-riga"><span className="gr-eti">Stato</span><span className="gr-fisso">{si ? (q.ricollega ? 'Da ricollegare' : 'Collegato') : 'Da collegare'}</span></div>
      {si && !q.ricollega ? <div className="gr-riga"><span className="gr-eti">Aggiornato</span><span className="gr-fisso">{fa(q.ultimo)}</span></div> : null}
      {si && n ? <div className="gr-riga"><span className="gr-eti">Progetti</span><span className="gr-fisso">{n}</span></div> : null}
      {!si || q.ricollega ? <button type="button" className="gr-riga gr-agg cal-tasto" id="sb-collega" disabled={!q.accesso} onClick={() => { void collega(); }}>{si ? 'Ricollega' : 'Collega con Project ID'}</button> : null}
      {si ? <button type="button" className="gr-riga gr-agg gr-rosso cal-tasto" id="sb-scollega" onClick={() => { void scollega(); }}>Scollega</button> : null}
    </div>
    {q.errore ? <p className="gr-nota" role="status" id="sb-errore">{q.errore}</p> : null}
    {!q.accesso ? <p className="gr-nota">Prima accedi a LifeMax con Google, da Impostazioni.</p> : null}
    <div className="gr-titolo">Che cosa passa</div>
    <p className="gr-nota">Al second brain vanno le attività, le due righe della sera e della settimana, le ore del timer, le lezioni e gli esperimenti. Umore, energia, note e risultati degli esperimenti restano qui.</p>
    <p className="gr-nota">Da lì arrivano le cose che chiedi all’AI, già nel giorno giusto, e le righe del tuo diario. Proposte, compleanni e persone da risentire aspettano il tuo sì in «Da fare».</p>
    {si ? <p className="gr-nota">Se scolleghi, le attività arrivate restano.</p> : null}
  </>);
}
