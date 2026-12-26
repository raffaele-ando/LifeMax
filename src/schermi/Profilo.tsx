/* PROFILO — tu, i tuoi numeri, e le impostazioni in righe.
   Qui quello che si tocca spesso; il resto sta in «Impostazioni», che è l'ultima
   riga. */
import { maiuscola } from '../app/parole';
import { Riga } from '../componenti/righe';
import { usaLM } from '../componenti/usaLM';
import { Testa } from '../componenti/componenti';
import { LM } from '../dati/dati';
import { collegato as ponteCollegato, disponibile as ponteDisponibile } from '../ponte/ponte';
import { schermo } from '../app/stato';
import { apriFoglio } from '../app/iscrizioni';
import { apriAree, apriImpostazioni } from '../app/viste/impostazioni';
import { apriPromemoria, statoPromemoria } from '../app/viste/promemoria';
import { apriRitmo } from '../app/viste/giornata';
import { nomeMio } from '../app/account';
import { render } from '../app/app';

export default function Profilo() {
  usaLM();
  const s = LM.load();
  const nome = (s.profilo.nome || '').trim();
  const r = s.profilo.ritmo, pasti = (r.pasti || []).length, cal = s.profilo.calendari || {};
  /* i nomi dei servizi collegati, o «nessuno»: si legge senza aprire */
  const collegati = ([['google', 'Google'], ['microsoft', 'Outlook']] as const).filter(([k]) => { const a = cal[k]; return !!a && a.collegato; }).map((x) => x[1]);

  const bil = LM.bilancio(30);
  const numeri: [string, string, string][] = [
    ['flame', String(LM.streak().corrente), 'giorni di fila'],
    ['check', String(LM.quanteFatte()), 'attività fatte in tutto'],
    ['costanza', bil.messe ? Math.round(bil.tasso * 100) + '%' : '—', 'fatte negli ultimi 30 giorni']
  ];

  return (<>
    <Testa titolo="Profilo" giaNellaNav />
    <section className="prof-testa">
      <div className="prof-avatar" aria-hidden="true">{(nomeMio() || 'Tu').charAt(0).toUpperCase()}</div>
      {/* nome e obiettivo si cambiano toccandoli, dove si leggono */}
      <div className="prof-chi">
        <input key={'n' + nome} className="prof-nome nome-in-linea" type="text" defaultValue={s.profilo.nome || ''}
          placeholder="Il tuo nome" aria-label="Il tuo nome"
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          onBlur={(e) => { const st = LM.load(); const v = e.target.value.trim(); if (v !== (st.profilo.nome || '')) { st.profilo.nome = v; LM.save(); render(); } }} />
        <textarea key={'v' + (s.profilo.visione || '')} className="prof-visione nome-in-linea" rows={2} defaultValue={s.profilo.visione || ''}
          placeholder="Il tuo obiettivo" aria-label="Il tuo obiettivo"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
          onBlur={(e) => { const st = LM.load(); const v = e.target.value.trim(); if (v !== (st.profilo.visione || '')) { st.profilo.visione = v; LM.save(); render(); } }} />
      </div>
    </section>
    <div className="prof-numeri">
      {numeri.map((n) => (
        <span className="prof-numero" key={n[2]}><b>{n[1]}</b><span>{n[2]}</span></span>
      ))}
    </div>
    <div className="prof-righe"><div className="sc">
      <div className="lista">
        <Riga mestiere="porta" id="imp-aree" ico="aree" eti="Aree" valore={(s.areeAttive || []).length + ' attive'} onClick={apriAree} />
        <Riga mestiere="porta" id="imp-ritmo" ico="ritmo" eti="Sonno e pasti" valore={(r.sonno || '—') + '–' + (r.sveglia || '—') + (pasti ? ' · ' + pasti + ' pasti' : '')} onClick={apriRitmo} />
        <Riga mestiere="porta" id="imp-prom-come" ico="campana" eti="Promemoria" valore={maiuscola(statoPromemoria())} onClick={apriPromemoria} />
        <Riga mestiere="porta" id="imp-calendari" ico="calendarioCollegato" eti="Calendari collegati" valore={collegati.join(', ') || 'Nessuno'} onClick={() => apriFoglio('Calendari collegati', 'calendari', {})} />
        {ponteDisponibile() ? <Riga mestiere="porta" id="imp-second-brain" ico="cervello" eti="Second brain" valore={ponteCollegato() ? 'Collegato' : 'Da collegare'} onClick={() => apriFoglio('Second brain', 'second-brain', {})} /> : null}
      </div>
      <div className="lista mt-s">
        <Riga mestiere="porta" id="imp-diario" ico="quaderno" eti="Diario" onClick={() => { schermo.sezPlancia = 'diario'; location.hash = '#/plancia'; window.scrollTo(0, 0); }} />
        <Riga mestiere="porta" id="imp-tutte" ico="ingranaggio" eti="Impostazioni" onClick={apriImpostazioni} />
      </div>
    </div></div>
  </>);
}
