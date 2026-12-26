/* SECOND BRAIN COLLEGATO. Tre domande, nell'ordine di chi apre: è collegato?
   che cosa passa? è andata? */
import { AzioneGruppo, RigaGruppo } from '../componenti/righe';
import { useEffect, useState } from 'react';
import { usaLM } from '../componenti/usaLM';
import { collega, collegato, progetti, scambia, scollega, situazioneQui } from '../ponte/ponte';

function fa(ts: number): string {
  if (!ts) return 'Mai';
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
      <RigaGruppo eti="Stato"><span className="gr-fisso">{si ? (q.ricollega ? 'Da ricollegare' : 'Collegato') : 'Da collegare'}</span></RigaGruppo>
      {si && !q.ricollega ? <RigaGruppo eti="Aggiornato"><span className="gr-fisso">{fa(q.ultimo)}</span></RigaGruppo> : null}
      {si && n ? <RigaGruppo eti="Progetti"><span className="gr-fisso">{n}</span></RigaGruppo> : null}
      {!si || q.ricollega ? <AzioneGruppo piu="cal-tasto" id="sb-collega" disabled={!q.accesso} onClick={() => { void collega(); }}>{si ? 'Ricollega' : 'Collega'}</AzioneGruppo> : null}
      {si ? <AzioneGruppo pericolo piu="cal-tasto" id="sb-scollega" onClick={() => { void scollega(); }}>Scollega</AzioneGruppo> : null}
    </div>
    {q.errore ? <p className="gr-nota" role="status" id="sb-errore">{q.errore}</p> : null}
    {!q.accesso ? <p className="gr-nota">Per collegare il second brain, accedi con Google da Impostazioni.</p> : null}
    <div className="gr-titolo">Dati condivisi</div>
    <p className="gr-nota">LifeMax invia al second brain attività, abitudini, check-in, giornate, ore, scoperte e note. L’intelligenza artificiale del second brain li analizza. LifeMax invia anche le attività nate dai calendari collegati e i compleanni. Non invia le impostazioni, gli altri eventi e i permessi dei calendari.</p>
    <p className="gr-nota">Le attività che chiedi all’intelligenza artificiale compaiono nel giorno indicato. Le sue proposte restano in «Da fare» finché non le accetti.</p>
    {si ? <p className="gr-nota">Se scolleghi il second brain, le attività ricevute restano.</p> : null}
  </>);
}
