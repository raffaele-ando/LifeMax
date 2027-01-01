/* IMPOSTAZIONI. Tre regole tengono in piedi la schermata:

   1. UNA FORMA PER OGNI TIPO DI COSA. Una riga con la freccetta APRE una
      schermata; senza freccetta FA una cosa adesso; un segmento cambia subito
      quello che si vede.
   2. IL VALORE SI VEDE DA FUORI. «Timer · chiedi sempre», «Backup · 4»: alla
      maggior parte delle domande si risponde senza aprire niente.
   3. In ordine di quanto servono, e quello che cancella sta in fondo, staccato e
      rosso: mai in fila con un comando innocuo. */
import { RigaSc, Riga } from '../componenti/righe';
import { Tasto } from '../componenti/Tasto';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { LM } from '../dati/dati';
import { Google } from '../grafica/Marchi';
import { Segno } from '../componenti/Segno';
import { Etichetta } from '../componenti/Testa';
import { Salvataggio, usaAccount } from '../componenti/Salvataggio';
import { usaLM } from '../componenti/usaLM';
import { applicaTema } from '../app/aspetto';
import { chiudiSheet } from '../app/fogli';
import { apriFoglio } from '../app/iscrizioni';
import { avviso, toast } from '../app/messaggi';
import { areaById, areeAttive } from '../app/aree';
import { render } from '../app/app';
import { apriAspetto, apriBackups, apriDiagnostica, apriEsempio, apriGuida, azzeraTutto, caricaDemo, esportaDati, senzaSpazio } from '../app/viste/impostazioni';
import { TIPI_TIMER } from '../app/viste/timer';

function Account() {
  const a = usaAccount();
  const esci = () => {
    chiudiSheet();
    void Promise.resolve(window.LMCloud ? window.LMCloud.signOut() : undefined).then((esito) => {
      location.hash = '#/oggi'; render();
      if (esito !== 'in-attesa') toast('Uscita completata. I dati restano nel tuo account.', 0, 'logout');
    });
  };
  if (a.user) return <>
    <div className="lista">
      <RigaSc eti={<><Segno nome="cloudCheck" /> Accesso come</>}><span className="sc-val">{a.user.name || a.user.email}</span></RigaSc>
      <Riga id="imp-esci" ico="logout" eti="Esci dall’account" onClick={esci} />
    </div><Salvataggio />
  </>;
  if (a.available) return <>
    <Tasto tipo="accedi" id="imp-accedi" style={{ width: '100%', justifyContent: 'center' }}
      onClick={() => { if (window.LMCloud && window.LMCloud.available) void window.LMCloud.signIn(); }}><Google /> Accedi con Google</Tasto>
    <p className="lista-nota">I dati sono su questo dispositivo. Accedi per averli su tutti.</p>
  </>;
  return <div className="lista"><RigaSc eti={<><Segno nome="soloQui" /> Sincronizzazione</>}><span className="sc-val">Su questo dispositivo</span></RigaSc></div>;
}

function leggiFile(f: File): void {
  const reader = new FileReader();
  reader.onload = function importa() {
    const r = LM.importJson(String(reader.result));
    if (!r.ok && r.spazio) { senzaSpazio('importare il file', importa); return; }
    if (!r.ok) { toast(r.err || 'Importazione non riuscita. Controlla che il file sia un’esportazione di LifeMax.', 0, 'avviso'); return; }
    chiudiSheet(); applicaTema(); render();
    /* QUANDO IL FILE È PIÙ VECCHIO DI UN'ELIMINAZIONE, va detto qui: «importati
       322 elementi» mentre ne sono entrati 91 è la bugia peggiore che l'app possa
       dire, perché toglie la voglia di controllare. */
    if (r.tagliati) avviso({
      titolo: 'Importazione parziale',
      testo: (r.tagliati === 1 ? '1 elemento non importato: è precedente' : r.tagliati + ' elementi non importati: sono precedenti') + ' all’ultima volta che hai eliminato tutti i dati.<br><br>I dati di prima dell’importazione sono in «Backup e ripristino».',
      azione: 'OK'
    });
    else toast(r.ricchezza === 1 ? 'Importato 1 elemento.' : 'Importati ' + r.ricchezza + ' elementi.', 0, 'upload');
  };
  reader.readAsText(f);
}

const Gruppo = ({ children }: { children: ReactNode }) => <div className="lista">{children}</div>;

export default function Impostazioni() {
  usaLM();
  const file = useRef<HTMLInputElement>(null), p = LM.load().profilo;
  const backup = LM.listBackups().length, pred = (p.timer || {}).predefinito, musica = p.musica;
  const area = (v: string) => {
    if (v) p.areaNuova = v; else delete p.areaNuova;
    LM.save();
    toast(v === '-' ? 'Area predefinita: nessuna' : v ? 'Area predefinita: ' + areaById(v).nome : 'Area predefinita: automatica', 0, 'aree');
  };
  return (
    <div className="sc">
      <Etichetta testo="Account" ico="user" />
      <Account />
      <div className="lista mt-s">
        <RigaSc eti={<><Segno nome="aree" /> Area predefinita</>} htmlFor="imp-area-nuova">
          <span className="sc-val"><select id="imp-area-nuova" className="sc-inline" value={p.areaNuova || ''} onChange={(e) => area(e.target.value)}>
            <option value="">Automatica</option><option value="-">Nessuna</option>
            {areeAttive().map((a) => <option value={a.id} key={a.id}>{a.nome}</option>)}
          </select></span></RigaSc>
        <Riga mestiere="porta" id="imp-timer" ico="durata" eti="Timer" valore={pred ? TIPI_TIMER[pred].nome : 'Chiedi sempre'} onClick={() => apriFoglio('Timer', 'imp-timer', {})} />
        <Riga mestiere="porta" id="imp-musica" ico="cuffie" eti="Musica" valore={musica && (musica.predefinita || Object.keys(musica.aree || {}).length) ? 'Impostata' : 'Nessuna'} onClick={() => apriFoglio('Musica', 'musica', {})} />
        <Riga mestiere="porta" id="imp-aspetto" ico="palette" eti="Aspetto" valore={p.modo === 'dark' ? 'Scuro' : p.modo === 'light' ? 'Chiaro' : 'Automatico'} onClick={apriAspetto} />
      </div>
      <Etichetta testo="I tuoi dati" ico="dati" />
      <Gruppo>
        <Riga id="imp-esporta" ico="upload" eti="Esporta dati" onClick={esportaDati} />
        <Riga id="imp-importa" ico="download" eti="Importa dati" onClick={() => { if (file.current) file.current.click(); }} />
        <Riga mestiere="porta" id="imp-backup" ico="archivio" eti="Backup e ripristino" valore={backup ? String(backup) : 'Nessuno'} onClick={apriBackups} />
      </Gruppo>
      <input type="file" id="imp-file" ref={file} accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) leggiFile(f); }} />
      <Etichetta testo="Guida" ico="aiuto" />
      <Gruppo>
        <Riga mestiere="porta" id="imp-guida" ico="aiuto" eti="Primi passi" onClick={apriGuida} />
        <Riga mestiere="porta" id="imp-scienza" ico="atom" eti="Basi scientifiche" onClick={() => { chiudiSheet(); location.hash = '#/scienza'; }} />
        <Riga mestiere="porta" id="imp-diag" ico="terminale" eti="Registro tecnico" onClick={apriDiagnostica} />
      </Gruppo>
      <Etichetta testo="Dati di esempio" ico="sparkles" />
      <Gruppo>
        {LM.contaEsempio() ? <Riga id="imp-togli-esempio" ico="sparkles" eti="Rimuovi dati di esempio" onClick={apriEsempio} />
          : <Riga id="imp-demo" ico="sparkles" eti="Carica dati di esempio" onClick={caricaDemo} />}
      </Gruppo>
      <div className="lista mt"><Riga id="imp-azzera" ico="trash" eti="Elimina tutti i dati" piu="sc-pericolo" onClick={azzeraTutto} /></div>
    </div>
  );
}
