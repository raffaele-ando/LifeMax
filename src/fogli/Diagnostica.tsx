/* REGISTRO TECNICO — quando qualcosa non torna.

   La domanda vera è una sola: i miei dati sono al sicuro? Qui la risposta si
   legge in chiaro, con la cronologia di cosa è successo e un tasto che copia
   tutto — perché il problema si vede sul telefono, dove non c'è nessuna
   console.

   Due cose stanno dove stanno per una ragione:
   · la nota sta SOPRA il registro. Sotto c'è un'area che scorre da sola, e
     quello che finisce là in fondo non lo legge nessuno.
   · la cornice sta FUORI dal riquadro che scorre. Erano la stessa scatola, e
     il filo del bordo è uno pseudo-elemento assoluto: dentro un contenitore
     che scorre se ne va a spasso col contenuto, e la cornice della console
     finiva in mezzo alle righe. */
import { useEffect, useRef, useState } from 'react';
import { Segno } from '../componenti/componenti';
import { LM } from '../dati/dati';
import { esc } from '../componenti/stringhe';
import { presa } from '../tipi/presa';
import { schermo } from '../app/stato';
import { statoSalvataggioSpiegato, righeLogHtml } from '../app/viste/impostazioni';
import { toast } from '../app/messaggi';
import { html } from '../componenti/grezzo';

/* LA RIGA DI STATO SI RIFÀ DA SÉ, ed è un pezzo suo per questo.
   Stava nel corpo grande, e l'ascoltatore del registro la riscriveva con
   `innerHTML`: ma quel `<b>` e quello `<span>` li disegna React, e
   riscriverli gli porta via due nodi che crede ancora di avere — lo stesso
   guasto della colonna degli stati nei Rituali, con la stessa faccia.
   Non basta far ridisegnare tutto il pannello, perché il registro qui sotto
   le righe se le infila a mano apposta: rifarlo vorrebbe dire riportare lo
   scorrimento in cima a ogni riga nuova. Un pezzo separato ridisegna
   soltanto sé stesso, che è precisamente quello che serve. */
function StatoSalvataggio() {
  const [, rifai] = useState(0);
  useEffect(() => {
    const f = (e: WindowEventMap['lm:log']) => { if (e.detail && e.detail.can === 'sync') rifai((n) => n + 1); };
    window.addEventListener('lm:log', f);
    return () => window.removeEventListener('lm:log', f);
  }, []);
  const st = statoSalvataggioSpiegato();
  return <div className={'diag-stato ' + st.cls}><b>{st.tit}</b><span>{st.txt.trim()}</span></div>;
}

export default function Diagnostica() {
  const cons = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const filtro = useRef<HTMLDivElement>(null);

  const nProblemi = window.LMLog ? window.LMLog.righe().filter((x) => x.liv !== 'info').length : 0;
  const testoCompleto = () => (window.LMLog ? window.LMLog.testo() : '');
  /* TUTTI I DISPOSITIVI, IN CIMA (dicembre 2026): la salute di ognuno, i
     problemi raccolti e la cronologia insieme, letti dal cloud (vedi
     src/registro/rapporto.ts). Si calcola all'apertura del pannello: il
     registro qui sotto resta quello dal vivo di questo dispositivo. */
  const [tutti, setTutti] = useState('Caricamento degli eventi in corso…');
  useEffect(() => {
    let vivo = true;
    if (window.LMLog && window.LMLog.perAssistenza) {
      void window.LMLog.perAssistenza().then((t) => { if (vivo) setTutti(t.split('\nNDJSON (')[0] || t); }, () => { if (vivo) setTutti('Eventi non caricati. Riprova.'); });
    }
    return () => { vivo = false; };
  }, []);

  /* AGGIORNAMENTO DAL VIVO: si aggiunge una riga in cima, il resto non si
     muove. Guardare il registro mentre agisci è metà della diagnosi.
     Le righe si infilano a mano, come faceva il codice di prima: React non
     ridisegna questo riquadro (lo rifà solo quando cambi filtro), e una riga
     in più in cima non è uno stato — è quello che sta succedendo adesso. */
  useEffect(() => {
    const nuovaRiga = (e: WindowEventMap['lm:log']) => {
      const box = cons.current;
      const reg = window.LMLog;
      if (!box || !reg) return;
      const x = e.detail;
      if (!x) return;
      if (schermo.logSoloProblemi && x.liv === 'info') return;
      const vuoto = box.querySelector('.diag-vuoto');
      if (vuoto) vuoto.remove();
      const d = document.createElement('div');
      d.className = 'diag-riga liv-' + x.liv + ' diag-nuova';
      d.innerHTML = '<span class="diag-ora">' + reg.ora(x.t) + '</span><span class="diag-can">' + esc(x.can) +
        '</span><span class="diag-msg">' + esc(x.msg) + (x.dati ? '<i>' + esc(x.dati) + '</i>' : '') + '</span>';
      box.insertBefore(d, box.firstChild);
    };
    window.addEventListener('lm:log', nuovaRiga);
    return () => window.removeEventListener('lm:log', nuovaRiga);
  }, []);

  const copia = () => {
    if (!window.LMLog || !window.LMLog.perAssistenza) return;
    /* il testo si prepara prima (legge il cloud): su Safari la copia deve
       partire dal tocco, quindi se ci mette troppo si mostra da copiare */
    void window.LMLog.perAssistenza().then(copiaTesto, () => copiaTesto(testoCompleto()));
  };
  const copiaTesto = (t: string) => {
    const aMano = () => {
      /* niente clipboard (Safari in certi contesti): si mostra il testo già
         selezionato, così «copia» è comunque a un gesto di distanza */
      const a2 = presa(area.current);
      a2.classList.add('mostra');
      a2.value = t;
      a2.focus();
      a2.select();
      toast('Testo selezionato. Tieni premuto e scegli Copia.', 0, 'copy');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      void navigator.clipboard.writeText(t).then(() => toast('Registro copiato.', 0, 'copy'), aMano);
    } else aMano();
  };
  const scarica = () => {
    if (!window.LMLog || !window.LMLog.completo) return;
    void window.LMLog.completo().then((t) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([t], { type: 'application/x-ndjson' }));
      a.download = 'lifemax-registro-' + LM.todayKey() + '.ndjson';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  };

  const cambiaFiltro = (b: HTMLElement, solo: boolean) => {
    schermo.logSoloProblemi = solo;
    presa(filtro.current).querySelectorAll<HTMLElement>('[data-filtro]')
      .forEach((x) => x.classList.toggle('attivo', x === b));
    const box = presa(cons.current);
    box.innerHTML = righeLogHtml();
    box.scrollTop = 0;
  };

  return (<>
    <StatoSalvataggio />
    <div className="diag-barra">
      <button className="btn btn-mini btn-primario" id="diag-copia" onClick={copia}><Segno nome="copy" /> Copia per assistenza</button>
      <button className="btn btn-mini" id="diag-scarica" onClick={scarica}><Segno nome="download" /> Scarica registro completo</button>
      {navigator.share ? (
        <button className="btn btn-mini" id="diag-condividi" onClick={() => {
          const parti = window.LMLog && window.LMLog.perAssistenza ? window.LMLog.perAssistenza() : Promise.resolve(testoCompleto());
          void parti.then((t) => navigator.share({ title: 'LifeMax — registro diagnostico', text: t })).catch(() => { /* annullato */ });
        }}><Segno nome="share" /> Condividi</button>
      ) : null}
      <button className="btn btn-mini" id="diag-riprova" onClick={() => {
        LM.save();   /* forza un giro di salvataggio: rilancia anche il push sul cloud */
        if (window.LMLog) window.LMLog.info('registro', 'Salvataggio richiesto a mano dall’utente');
        toast('Salvataggio in corso…', 0, 'riprova');
      }}><Segno nome="riprova" /> Riprova</button>
      <button className="btn btn-mini btn-ghost" id="diag-svuota" onClick={() => {
        if (window.LMLog) window.LMLog.svuota();
        presa(cons.current).innerHTML = righeLogHtml();
      }}><Segno nome="trash" /> Svuota registro</button>
    </div>
    <div className="imp-nota diag-nota">Il registro elenca salvataggi, errori e modifiche su tutti i tuoi dispositivi, compresi i titoli delle attività. Password e codici di accesso sono nascosti. «Copia per assistenza» contiene le ultime 48 ore. «Scarica registro completo» contiene 15 giorni.</div>
    <div className="diag-rapporto" id="diag-rapporto" tabIndex={0} role="log" aria-label="Tutti i dispositivi"><pre>{tutti}</pre></div>
    <div className="segmenti diag-filtro" id="diag-filtro" ref={filtro}>
      <button data-filtro="tutto" className={schermo.logSoloProblemi ? '' : 'attivo'}
        onClick={(e) => cambiaFiltro(e.currentTarget, false)}>Tutto</button>
      <button data-filtro="problemi" className={schermo.logSoloProblemi ? 'attivo' : ''}
        onClick={(e) => cambiaFiltro(e.currentTarget, true)}>Solo problemi{nProblemi ? ' (' + nProblemi + ')' : ''}</button>
    </div>
    <div className="diag-cornice">
      <div className="diag-console" id="diag-console" tabIndex={0} role="log" aria-label="Registro diagnostico"
        ref={cons} {...html(righeLogHtml())} />
    </div>
    <textarea id="diag-testo" className="diag-testo" ref={area} readOnly aria-label="Testo del registro da copiare" />
  </>);
}
