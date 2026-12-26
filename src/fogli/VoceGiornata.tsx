/* UNA COSA DELLA GIORNATA: spuntala, dàlle un orario, una durata, un'area. */
import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { LM } from '../dati/dati';
import { ora as comeOra } from '../tipi/stato';
import type { Giorno } from '../tipi/stato';
import { Segno } from '../componenti/componenti';
import { SceltaArea } from '../componenti/aree';
import { CampoOra } from '../componenti/CampoOra';
import { chiudiSheet, titoloSheetModificabile } from '../app/fogli';
import { conAnnulla, feedbackSpunta, toast } from '../app/messaggi';
import { etichettaGiorno } from '../app/tempo';
import { render } from '../app/app';
import { DURATE, nodiGiorno } from '../app/viste/giornata';
import { apriDettaglioAbitudine } from '../app/viste/abitudini';

export interface PropVoceGiornata { k: Giorno; id: string; tipo: 'azione' | 'abitudine'; spuntabile: boolean }

export default function VoceGiornata({ k, id, tipo, spuntabile }: PropVoceGiornata) {
  const [, giro] = useState(0), az = tipo === 'azione', d = nodiGiorno(k), e = d.placed.concat(d.tray).find((x) => x.id === id);
  /* il nome si cambia toccandolo: è il titolo del foglio */
  useEffect(() => {
    titoloSheetModificabile(e ? e.testo || '' : '', (v) => { if (az) LM.modificaAzione(id, v); else LM.modificaAbitudine(id, { testo: v }); render(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!e) return null;
  const rifai = () => { giro((n) => n + 1); render(); }, chiudi = () => { chiudiSheet(); render(); };
  const ok = !!(az ? e.done : e.fatto), giorno = etichettaGiorno(k);
  const durata = (v: number | null) => { if (az) LM.setDurataAzione(id, v); else LM.modificaAbitudine(id, { durata: v }); };
  const spunta = (ev: MouseEvent<HTMLElement>) => {
    if (az) feedbackSpunta(ev, LM.completaAzione(id), 'Attività completata.', 'check');
    else feedbackSpunta(ev, LM.completaAbitudine(id, k), 'Abitudine completata.', 'flame');
    chiudi();
  };
  const senzaOra = (ev: MouseEvent) => {
    ev.preventDefault();
    const prima = e.ora;
    if (az) LM.setOraAzione(id, null); else LM.spostaAbitudineIlGiorno(id, k, '-');
    chiudi();
    toast(az ? 'Orario rimosso.' : 'Orario rimosso. L’attività resta in Oggi.', 0, 'clock', { eti: 'Annulla', fai: () => { if (az) LM.setOraAzione(id, prima || null); else LM.spostaAbitudineIlGiorno(id, k, null); render(); } });
  };
  const senzaDurata = (ev: MouseEvent) => {
    ev.preventDefault();
    const prima = e.dur;
    durata(null); chiudi();
    toast('Durata rimossa.', 0, 'durata', { eti: 'Annulla', fai: () => { durata(prima || null); render(); } });
  };
  return (
    <div className="ig-ed">
      <div className="abd-chi">
        <span>{az ? 'Attività' : <><Segno nome="refresh" dim={11} /> Abitudine</>} · {giorno}</span>
        {/* DA DOVE VIENE, detto con la parola: spostarla qui la sposta anche nel
            calendario */}
        {e.esterno ? <span><Segno nome="calendarioCollegato" dim={11} /> {e.esterno === 'google' ? 'Google' : 'Outlook'}</span> : null}
        {ok ? <span className="abd-fatta"><Segno nome="check" dim={13} /> Fatta</span> : null}
      </div>
      {spuntabile ? <button className={'btn btn-grande ' + (ok ? 'btn-ghost' : 'btn-ok') + ' ig-fatto'} onClick={spunta}><span className="ig-fatto-ico"><Segno nome={ok ? 'annulla' : 'check'} /></span>{ok ? 'Segna come da fare' : 'Fatto'}</button> : null}
      <div className="gr">
        {/* la «x» sta DENTRO la pillola del valore, e solo quando c'è qualcosa da
            togliere */}
        <label className="gr-riga" htmlFor="ig-ora"><span className="gr-eti">Ora</span><span className="gr-valori"><span className={'gr-pillola' + (e.ora ? ' piena' : '')}>
          <CampoOra id="ig-ora" className="gr-val" valore={e.ora || ''} onScelta={(v) => { const q = v ? comeOra(v) : null; if (az) LM.setOraAzione(id, q); else LM.modificaAbitudine(id, { ora: q }); rifai(); }} />
          {e.ora ? <button className="gr-svuota ig-noora" aria-label="Rimuovi orario" onClick={senzaOra}><Segno nome="x" dim={11} /></button> : null}</span></span></label>
        <label className="gr-riga" htmlFor="ig-dur"><span className="gr-eti">Durata</span><span className={'gr-pillola' + (e.dur ? ' piena' : '')}>
          <select className="gr-val" id="ig-dur" value={String(e.dur || '')} onChange={(x) => { durata(x.target.value ? +x.target.value : null); rifai(); }}>{DURATE.map((o) => <option value={String(o.v)} key={String(o.v)}>{o.t}</option>)}</select>
          {e.dur ? <button className="gr-svuota ig-nodur" aria-label="Rimuovi durata" onClick={senzaDurata}><Segno nome="x" dim={11} /></button> : null}</span></label>
        <label className="gr-riga" htmlFor="ig-area"><span className="gr-eti">Area</span><SceltaArea id="ig-area" area={e.areaId} piu="gr-val" onScegli={(a) => { if (az) LM.cambiaAreaAzione(id, a); else LM.modificaAbitudine(id, { areaId: a }); rifai(); }} /></label>
      </div>
      <div className="gr ig-azioni">
        {az ? <>
          <button className="gr-riga gr-agg ig-indietro" onClick={() => { LM.azioneInBacklog(id); toast(e.passoDi ? 'Passo rimosso dal giorno. Resta nel progetto.' : 'Attività spostata in «Da fare».', 0, 'lista'); chiudi(); }}><Segno nome="daFare" />{e.passoDi ? ' Rimuovi dal giorno' : ' Sposta in Da fare'}</button>
          <button className="gr-riga gr-agg gr-rosso ig-rimuovi" onClick={() => { conAnnulla('Attività rimossa da oggi.', 'trash', () => { LM.rimuoviAzione(id); }); chiudi(); }}><Segno nome="trash" /> Elimina</button>
        </> : <>
          <button className="gr-riga gr-agg ig-salta" onClick={() => { LM.saltaGiornoAbitudine(id, k); toast('Attività rimossa da questo giorno.', 0, 'x'); chiudi(); }}><Segno nome="salta" /> Salta {giorno.toLowerCase()}</button>
          <button className="gr-riga gr-agg gr-rosso ig-finequi" onClick={() => {
            const h = LM.load().abitudini.find((x) => x.id === id);
            LM.impostaPeriodoAbitudine(id, h ? h.da : null, k);
            toast('Abitudine terminata. I giorni completati restano nel Diario.', 0, 'fineperiodo'); chiudi();
          }}><Segno nome="fineperiodo" /> Termina abitudine</button>
          <button className="gr-riga gr-agg ig-vairituali" onClick={() => apriDettaglioAbitudine(id, render)}><Segno nome="arrowRight" /> Apri abitudine</button>
        </>}
      </div>
    </div>
  );
}
