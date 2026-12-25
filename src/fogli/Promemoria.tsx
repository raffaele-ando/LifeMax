/* PROMEMORIA — la schermata dove si sceglie tutto. Qui si decide quando una
   macchina ha il permesso di interromperti, e quella decisione merita una
   schermata sola. Il permesso si chiede QUI, quando lo chiedi tu: chiederlo
   all'apertura è il modo più sicuro di farselo negare per sempre. */
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LM } from '../dati/dati';
import { ora as comeOra } from '../tipi/stato';
import { LM_PROMEMORIA as P } from '../promemoria/promemoria';
import { Segno } from '../componenti/componenti';
import { CampoOra } from '../componenti/CampoOra';
import { Interruttore } from '../componenti/Interruttore';
import type { RispostaProva, VoceProm } from '../app/stato';
import { toast } from '../app/messaggi';
import { render } from '../app/app';
import { statoPromemoria } from '../app/viste/promemoria';

const VOCI: [VoceProm, string][] = [['mattina', 'Piano del giorno'], ['checkin', 'Check-in'], ['mit', 'Priorità del giorno'], ['sera', 'Fine giornata'], ['abitudini', 'Abitudini con orario']];

/* dopo ogni cambiamento il piano va rimandato subito: aspettare il prossimo
   salvataggio vorrebbe dire che l'orario nuovo vale da domani */
function salva(patch: Parameters<typeof LM.impostaPromemoria>[0]): void { LM.impostaPromemoria(patch); void P.mandaPiano(true); }

function nota(stato: string): ReactNode {
  if (stato === 'non disponibili') return 'Questo browser non supporta le notifiche. Prova con un altro browser.';
  if (stato === 'da installare') return 'Su iPhone i promemoria funzionano solo dalla schermata Home. Tocca Condividi, poi «Aggiungi a schermata Home». Apri LifeMax da lì e torna in Promemoria.';
  if (stato === 'bloccati') return 'Per attivarle, apri le impostazioni del browser e consenti le notifiche di LifeMax.';
  if (stato === 'accesi') {
    if (!P.configurato()) return 'Notifiche consentite. Ora ricevi solo l’avviso di fine timer. Per gli altri promemoria collega il server delle notifiche.';
    const n = P.piano().filter((v) => v.id !== 'stato').length;
    return n ? <>Oggi ne restano <b>{n}</b>.</> : null;
  }
  return P.configurato() ? 'Ricevi promemoria per i rituali e per le abitudini con un orario.'
    : 'Se li accendi, ricevi l’avviso di fine timer. Per i promemoria a orario serve anche il server delle notifiche.';
}

/* in cima: come stanno, e il tasto per cambiarlo */
function Stato({ rifai }: { rifai: () => void }) {
  const [occupato, metti] = useState(false), st = statoPromemoria(), acceso = P.stato() === 'granted', testo = nota(st);
  const fine = () => { metti(false); rifai(); render(); };
  const accendi = () => {
    metti(true);
    void P.accendi().then((esito) => {
      if (esito === 'negato') toast('Notifiche non consentite. Puoi consentirle nelle impostazioni del browser.', 0, 'avviso');
      else if (esito === 'chiave') toast('Chiave pubblica non corretta. Controllala in «Server delle notifiche».', 0, 'avviso');
      else if (esito === 'server') toast('Il server delle notifiche non risponde. Riprova più tardi.', 0, 'avviso');
      else toast(P.configurato() ? 'Promemoria accesi.' : 'Notifiche attive.', 0, 'campana');
      fine();
    });
  };
  /* il permesso del browser non si può togliere da qui: si toglie l'iscrizione */
  const spegni = () => { metti(true); void P.spegni().then(() => { toast('Promemoria spenti.', 0, 'campanaOff'); fine(); }); };
  return (
    <div className={'prom-stato' + (acceso ? ' on' : st === 'bloccati' ? ' prom-bloccato' : '')} id="prom-stato">
      <span className="prom-stato-ico"><Segno nome={acceso ? 'campana' : 'campanaOff'} dim={26} /></span>
      <div className="prom-stato-testo"><b>{acceso ? 'Accesi' : st === 'bloccati' ? 'Notifiche bloccate' : st.charAt(0).toUpperCase() + st.slice(1)}</b>
        {testo ? <span>{testo}</span> : null}</div>
      {st === 'accesi' ? <button className="btn btn-mini" id="imp-prom-off" disabled={occupato} onClick={spegni}><Segno nome="campanaOff" /> Spegni</button> : null}
      {st === 'spenti' ? <button className="btn btn-mini btn-tinta" id="imp-prom-on" disabled={occupato} onClick={accendi}><Segno nome="campana" /> Accendi i promemoria</button> : null}
    </div>
  );
}

function RigaVoce({ id, nome, rifai }: { id: VoceProm; nome: string; rifai: () => void }) {
  const v = LM.promemoria().voci[id] || {};
  const cambia = () => { salva({ voci: { [id]: { on: !v.on } } }); rifai(); };
  const orario = (t: string, campo: HTMLInputElement) => {
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)) {
      /* un campo svuotato rimette l'ora di prima, invece di lasciare una voce che
         non partirebbe mai */
      campo.value = LM.promemoria().voci[id].ora || '';
      toast('Orario non riconosciuto. Usa il formato 09:30.', 0, 'avviso');
      return;
    }
    salva({ voci: { [id]: { on: LM.promemoria().voci[id].on, ora: comeOra(t) } } });
    toast('Promemoria alle ' + t + '.', 0, 'clock');
  };
  /* tutta la riga accende e spegne, come un'etichetta; il campo dell'ora no */
  return (
    <div className={'gr-riga prom-riga' + (v.on ? '' : ' spenta')} data-voce={id}
      onClick={(e) => { if (!(e.target as Element).closest('input, button')) cambia(); }}>
      <span className="gr-eti">{nome}</span>
      {v.ora != null && v.on ? <CampoOra className="gr-val prom-ora" data-ora={id} valore={v.ora} aria-label={'A che ora, ' + nome} onScelta={orario} /> : null}
      <Interruttore acceso={!!v.on} etichetta={nome} dati={{ 'data-int': id }} onCambia={cambia} />
    </div>
  );
}

function NonDisturbare({ rifai }: { rifai: () => void }) {
  const q = LM.promemoria().silenzio;
  const orario = (k: 'da' | 'a') => (t: string, campo: HTMLInputElement) => {
    const ora = LM.promemoria().silenzio;
    salva({ silenzio: { on: ora.on, da: k === 'da' ? comeOra(t) : ora.da, a: k === 'a' ? comeOra(t) : ora.a } });
    campo.value = LM.promemoria().silenzio[k];
  };
  return <>
    <div className="gr-titolo">Non disturbare</div>
    <div className="gr">
      <div className="gr-riga"><span className="gr-eti">Attivo</span><Interruttore id="prom-sil-int" acceso={!!q.on} etichetta="Non disturbare" onCambia={() => { salva({ silenzio: { on: !q.on } }); rifai(); }} /></div>
      {q.on ? <div className="gr-riga gr-sotto"><span className="gr-eti">Dalle</span><span className="gr-valori">
        <CampoOra className="gr-val prom-t" id="prom-sil-da" valore={q.da} aria-label="Non disturbare dalle" onScelta={orario('da')} />
        <span className="gr-tratto">alle</span>
        <CampoOra className="gr-val prom-t" id="prom-sil-a" valore={q.a} aria-label="Non disturbare fino alle" onScelta={orario('a')} /></span></div> : null}
    </div>
  </>;
}

/* LA NOTA FISSA. Si può: una notifica sola, che si riscrive al posto di quella di
   prima senza far rumore. Non si può: una che non si possa scartare — quella ce
   l'ha solo un'app installata dallo store. */
function NotaFissa({ rifai }: { rifai: () => void }) {
  if (P.stato() !== 'granted') return null;
  const accesa = P.fissaAccesa(), t = P.testoFissa();
  return <>
    <div className="gr-titolo">Notifica fissa</div>
    <div className="gr">
      <div className="gr-riga"><span className="gr-eti"><Segno nome="notaFissa" /> Attività rimaste oggi</span>
        <Interruttore id="imp-prom-fissa" acceso={accesa} etichetta="Notifica fissa" onCambia={() => { P.fissa(!accesa); void P.mandaPiano(true); rifai(); }} /></div>
      {accesa ? <div className="imp-anteprima"><Segno nome="campana" dim={13} /><span><b>{t.titolo}</b><br />{t.corpo}</span></div> : null}
    </div>
  </>;
}

const inizio = (chiave: string) => <code>{chiave.slice(0, 12)}…</code>;

/* DA UN NUMERO A UNA COSA DA FARE. «Il server ha risposto: 502» è vero e inutile.
   Ogni codice ha una causa sola in pratica, e ognuna ha un gesto: qui si scrive
   quel gesto invece del numero. */
function spiegaProva(j: RispostaProva, stato: number): ReactNode {
  const s = j.stato || 0, chiave = P.cfg().chiave || '', n = <code>{s || stato}</code>;
  if (j.pubblica && chiave && j.pubblica !== chiave) {
    return <>Le chiavi non corrispondono ({n}). Nell’app la chiave inizia con {inizio(chiave)}, sul server con {inizio(j.pubblica)}. Copia nell’app la chiave del server e tocca «Collega».</>;
  }
  if (j.dove === 'firma') return <>Chiave privata non corretta sul server. Copiala di nuovo nel segreto <code>VAPID_PRIVATA</code>, senza spazi né a capo. (<code>{j.errore || ''}</code>)</>;
  const detto = j.detto ? <> Risposta: <code>{String(j.detto).slice(0, 160)}</code></> : null;
  if (s === 401 || s === 403) return <>Le chiavi del server sono cambiate ({n}). Per risolvere:<ol><li>Crea nuove chiavi.</li><li>Aggiorna i due segreti in Cloudflare.</li><li>Incolla qui la chiave pubblica e tocca «Collega».</li><li>Spegni e riaccendi i promemoria.</li></ol>{detto}</>;
  if (s === 400) return <>Richiesta non accettata (<code>400</code>). Controlla il segreto <code>VAPID_SOGGETTO</code>: deve essere <code>mailto:</code> seguito dal tuo indirizzo email reale.{detto}</>;
  if (s === 413) return <>Notifica troppo grande (<code>413</code>). È un errore di LifeMax: segnalalo.{detto}</>;
  if (s === 429) return <>Troppe richieste (<code>429</code>). Riprova tra un minuto.{detto}</>;
  if (s >= 500) return <>Il servizio di Apple o Google ha un problema ({n}). Riprova tra qualche minuto.{detto}</>;
  if (j.errore) return <>Errore del server: <code>{j.errore}</code></>;
  return <>Notifica non inviata. Codice di errore: {n}.{detto}</>;
}

/* il server: si imposta una volta, quindi sta chiuso in fondo */
function Server({ rifai }: { rifai: () => void }) {
  const c = LM.promemoria(), collegato = P.configurato();
  const indirizzo = useRef<HTMLInputElement>(null), chiave = useRef<HTMLInputElement>(null);
  const [esito, metti] = useState<{ testo: ReactNode; cls: string }>({ testo: null, cls: '' }), [occupato, occupa] = useState(false);
  const dillo = (testo: ReactNode, cls = '') => metti({ testo, cls: cls ? ' ' + cls : '' });
  const male = (testo: ReactNode) => { occupa(false); dillo(testo, 'sync-errore'); };

  const collega = async () => {
    const srv = (indirizzo.current ? indirizzo.current.value : '').trim().replace(/\/+$/, ''), kk = (chiave.current ? chiave.current.value : '').trim();
    /* si controlla PRIMA di salvare: due campi sbagliati salvati zitti danno «non
       arriva niente» e nessun indizio su quale dei due */
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(srv)) return male(<>L’indirizzo deve iniziare con <code>https://</code>. Lo trovi in Cloudflare, nella pagina del Worker.</>);
    if (!/^[A-Za-z0-9_-]{80,90}$/.test(kk)) return male('Chiave pubblica non corretta: deve avere 87 caratteri, questa ne ha ' + kk.length + '. Controlla di non aver incollato la chiave privata.');
    occupa(true); dillo('Connessione in corso…');
    try {
      const j = await (await fetch(srv + '/salute')).json() as RispostaProva;
      if (!j || !j.ok) throw new Error('risposta strana');
      LM.impostaPromemoria({ server: srv, chiave: kk });
      if (!j.vapid) return male(<>Mancano le chiavi sul server. In Cloudflare aggiungi i segreti <code>VAPID_PUBBLICA</code> e <code>VAPID_PRIVATA</code>.</>);
      /* IL CONFRONTO. È l'errore numero uno di chi installa da sé: si genera la
         coppia due volte, e nell'app finisce la pubblica di una mentre sul Worker
         c'è l'altra. Il servizio push risponde 403 e non spiega niente. */
      if (j.pubblica && j.pubblica !== kk) return male(<>Le chiavi non corrispondono. Nell’app la chiave inizia con {inizio(kk)}, sul server con {inizio(j.pubblica)}. Copia qui la chiave del server e tocca «Collega».</>);
      dillo('Collegato.', 'sync-ok');
      const com = await P.accendi();
      if (com === 'chiave') return male('Il browser non accetta la chiave pubblica. Tocca «Crea le chiavi» per averne una nuova coppia e aggiorna i due segreti in Cloudflare.');
      if (com === 'negato') return male('Il server è collegato, ma le notifiche sono bloccate. Consentile nelle impostazioni del browser.');
      occupa(false); rifai();
    } catch { male(<>Il server non risponde. Controlla l’indirizzo. Per provarlo, aprilo nel browser con <code>/salute</code> alla fine: deve comparire <code>{'{"ok":true}'}</code>.</>); }
  };
  const prova = async () => {
    occupa(true); dillo('Invio in corso…');
    try {
      /* il piano prima: se l'iscrizione è nuova, sul server non c'è ancora niente a
         cui mandare la prova */
      await P.mandaPiano(true);
      const r = await fetch(P.cfg().server + '/prova', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: P.idDispositivo() }) });
      const j = await r.json() as RispostaProva;
      if (r.status === 404 || r.status === 410) return male('Promemoria non attivi su questo dispositivo. Spegnili e riaccendili.');
      if (!r.ok) return male(spiegaProva(j || {}, r.status));
      occupa(false);
      dillo('Notifica inviata. Se non compare entro qualche secondo, controlla le notifiche di LifeMax nelle impostazioni del telefono.', 'sync-ok');
    } catch { male('Prova non completata: il server non risponde. Riprova più tardi.'); }
  };
  return (
    <details className="gr gr-dettagli">
      <summary className="gr-riga"><span className="gr-eti"><Segno nome="cloudCheck" /> Server delle notifiche</span><span className="gr-fisso">{collegato ? 'collegato' : 'da collegare'}</span></summary>
      <div className="gr-dentro">
        <label className="campo" htmlFor="prom-server">Indirizzo</label>
        <input type="url" id="prom-server" ref={indirizzo} inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://….workers.dev" defaultValue={c.server} />
        <label className="campo mt-s" htmlFor="prom-chiave">Chiave pubblica</label>
        <input type="text" id="prom-chiave" ref={chiave} autoCapitalize="off" spellCheck={false} placeholder="B…" defaultValue={c.chiave} />
        <div className="imp-azioni mt-s">
          <button className="btn btn-mini btn-primario" id="prom-collega" disabled={occupato} onClick={() => { void collega(); }}>Collega</button>
          {collegato ? <button className="btn btn-mini" id="prom-prova" disabled={occupato} onClick={() => { void prova(); }}>Prova</button> : null}
          <a className="sp-link" id="prom-fai-chiavi" href="promemoria/chiavi.html" target="_blank" rel="noopener">Crea le chiavi</a>
        </div>
        <div className={'imp-nota' + esito.cls} id="prom-esito">{esito.testo}</div>
      </div>
    </details>
  );
}

export default function Promemoria() {
  const [, giro] = useState(0), rifai = () => giro((n) => n + 1);
  return <>
    <Stato rifai={rifai} />
    {/* con le notifiche bloccate gli interruttori non possono fare niente: si
        vedono spenti e non si toccano, invece di sembrare accesi */}
    <div className="gr-titolo">Notifiche</div>
    <div className={'gr' + (statoPromemoria() === 'bloccati' ? ' gr-spento' : '')}>
      {VOCI.map(([id, nome]) => <RigaVoce id={id} nome={nome} rifai={rifai} key={id} />)}
    </div>
    <NonDisturbare rifai={rifai} />
    <NotaFissa rifai={rifai} />
    <Server rifai={rifai} />
  </>;
}
