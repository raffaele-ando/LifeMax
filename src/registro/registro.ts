/* ============================================================
   LifeMax — registro diagnostico
   Una console interna che scrive tutto quello che succede sotto il
   cofano: salvataggi, cloud, accesso, rete, errori JavaScript.

   Perché esiste: quando l'app dice "Salvataggio…" e non cambia più,
   dall'esterno non si capisce se il dato è al sicuro o perso. Una
   riga di stato non basta; serve la cronologia. E siccome il
   problema si vede sul telefono — dove non c'è nessuna console per
   sviluppatori — il registro deve stare dentro l'app, con un
   pulsante che copia tutto in un colpo.

   VA IMPORTATO PRIMO, prima di ogni altro modulo, così cattura anche
   gli errori di quelli che si caricano dopo. Nel sito di prima era il
   primo `<script>` della pagina; qui è la prima riga di `main.tsx`, e
   la ragione è la stessa.
   ============================================================ */

/* ---------------------------------------------------------------- i tipi
   `dati` è sempre una STRINGA, mai l'oggetto che gli hai passato: `pulisci`
   lo serializza e lo tronca subito. Sembra un dettaglio e invece è la
   ragione per cui un registro da cinquecento righe non tiene in vita
   mezza app in memoria. */
import { rapporto, ndjson, unisciEventi } from './rapporto';
import type { Evento } from './rapporto';
export type { Evento, Cambio } from './rapporto';

export type Livello = 'info' | 'avviso' | 'errore';

export interface Riga {
  t: number;      /* quando, in millisecondi dall'epoca */
  ms: number;     /* da quanto è aperta l'app */
  liv: Livello;
  can: string;    /* il canale: 'sync', 'js', 'dati'… */
  msg: string;
  dati: string;
}

const MAX = 500;            /* righe tenute in memoria */
const MAX_SALVATE = 150;    /* righe che sopravvivono a un ricaricamento */
const TETTO_BYTE = 24000;   /* tetto duro: il registro non deve mai rubare spazio ai dati */
const CHIAVE = 'lifemax.log.v1';
const T0 = Date.now();

/* ==================================================================
   GLI EVENTI, DA OGNI DISPOSITIVO (dicembre 2026)
   ==================================================================
   Il registro di prima era una cronologia di frasi, di un dispositivo
   solo, tenuta in localStorage: incollato in una chat diceva cosa era
   successo QUI, e niente di quello che era successo sul telefono — dove
   spesso era nato il guasto. Adesso ogni cosa è un EVENTO: un record con
   l'ora, il dispositivo (lo stesso id dei dati e un nome che si legge), la
   sessione, la versione, un codice di tipo e i numeri che servono; le
   fusioni e i salvataggi dicono COSA è cambiato (vedi `cambiDa` in
   dati/stato.ts). Gli eventi stanno in un IndexedDB a giro (`MAX_EVENTI`, qualche
   MB, mai in localStorage), salgono nel cloud dell'utente a lotti (vedi
   `caricaRegistro` in nuvola.ts) e da lì li legge qualunque dispositivo:
   «Copia per assistenza» mette insieme tutti (src/registro/rapporto.ts).
   È l'app personale di chi la usa: i titoli e i valori ci stanno, perché
   senza non si capisce niente. Si coprono soltanto i SEGRETI (`segreti`):
   gettoni, chiavi, codici di accesso, biscotti. E i corpi delle richieste
   di Firestore restano fuori comunque (vedi `taglia`). */
function idDispositivo(): string {
  /* lo stesso di dati/orologio.ts (`idDispositivo`): il registro parte prima */
  try {
    let v = localStorage.getItem('lm-dispositivo');
    if (!v) { v = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('lm-dispositivo', v); }
    return v;
  } catch { return 'd-senza-memoria'; }
}
function etichetta(): string {
  const ua = navigator.userAgent || '';
  const so = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) ? 'iPad' :
    /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Android' : 'Tablet Android') : /Windows/.test(ua) ? 'PC' : /Macintosh|Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Dispositivo';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'browser';
  const sis = /Windows/.test(ua) ? ' Windows' : /Macintosh/.test(ua) && so === 'Mac' ? ' macOS' : '';
  const nav = navigator as Navigator & { standalone?: boolean };
  let app = false;
  try { app = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || nav.standalone === true; } catch { app = false; }
  return so + ' ' + br + sis + (app ? ' app' : '');
}
const DEV = idDispositivo();
const DE = etichetta();
const SES = 's' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
let seq = 0;
/* LA VERSIONE: il nome del pacco (porta l'impronta del contenuto, quindi
   È la versione) e la data in cui la pagina è stata pubblicata */
let versioneNota = '';
function versione(): string {
  if (versioneNota) return versioneNota;
  const s = document.querySelector('script[src*="pacco/index-"]') as HTMLScriptElement | null;
  const nome = s ? (s.getAttribute('src') || '').replace(/^.*pacco\//, '').replace(/\.js$/, '') : '';
  let data = '';
  try { const d = new Date(document.lastModified); if (!isNaN(d.getTime())) data = d.toISOString().slice(0, 16).replace('T', ' '); } catch { data = ''; }
  if (nome) versioneNota = nome + (data ? ' (' + data + ')' : '');
  return nome ? versioneNota : 'sviluppo';
}

/* I SEGRETI. Il resto resta com'è. */
const SEGRETI: [RegExp, string][] = [
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 [segreto]'],
  [/\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{4,}/g, '[gettone]'],
  [/\bya29\.[A-Za-z0-9._-]{8,}/g, '[gettone]'],
  [/\b1\/\/0[A-Za-z0-9_-]{16,}/g, '[gettone]'],
  [/\bEw[A-Za-z0-9+/]{30,}={0,2}/g, '[gettone]'],
  [/\bAIza[0-9A-Za-z_-]{20,}/g, '[chiave]'],
  [/([?&#](?:code|state|access_token|id_token|refresh_token|client_secret|code_verifier|key|token|oobCode|apiKey)=)[^&\s"'#]+/gi, '$1[segreto]'],
  [/("(?:access_token|refresh_token|id_token|idToken|refreshToken|accessToken|client_secret|apiKey|api_key|password|gettone|token)"\s*:\s*")[^"]{6,}"/g, '$1[segreto]"'],
  [/\b(authorization|cookie|set-cookie|x-goog-api-key)(\s*[:=]\s*)[^\n"]{4,}/gi, '$1$2[segreto]']
];
function segreti(s: string): string {
  let v = s;
  for (const [re, con] of SEGRETI) v = v.replace(re, con);
  return v;
}
/* ogni stringa dentro un evento: senza segreti e non enorme */
function pulisciCampi(v: unknown, prof: number): unknown {
  if (typeof v === 'string') { const x = segreti(v); return x.length > 400 ? x.slice(0, 400) + '…' : x; }
  if (v === null || typeof v !== 'object') return v;
  if (prof > 4) return '[…]';
  if (Array.isArray(v)) return v.slice(0, 80).map(function (x) { return pulisciCampi(x, prof + 1); });
  const o: Record<string, unknown> = {};
  Object.keys(v as Record<string, unknown>).slice(0, 60).forEach(function (k) { o[k] = pulisciCampi((v as Record<string, unknown>)[k], prof + 1); });
  return o;
}

let righe: Riga[] = [];
let salvaTimer: ReturnType<typeof setTimeout> | null = null;
let soloMemoria = false;    /* se lo spazio è agli sgoccioli si smette di scrivere su disco */

/* i dati allegati devono essere sempre serializzabili e mai enormi */
function pulisci(d: unknown): string {
  if (d === undefined || d === null) return '';
  if (typeof d === 'string') return taglia(d);
  if (typeof d === 'number' || typeof d === 'boolean') return String(d);
  try {
    const s = JSON.stringify(d, function (_k, v) {
      if (typeof v === 'string' && v.length > 200) return v.slice(0, 200) + '…';
      return v;
    });
    return s && s.length > 600 ? s.slice(0, 600) + '…' : (s || '');
  } catch { return '[non serializzabile]'; }
}

/* IL MESSAGGIO HA UN TETTO, E I CORPI DELLE RICHIESTE NON ENTRANO
   (dicembre 2026, un registro vero). Il messaggio passava intero: solo i
   `dati` avevano il loro taglio. E il messaggio, per le righe prese dalla
   console, è quello che l'SDK di Firestore scrive quando una richiesta non
   riesce — «RPC 'Commit' failed with error: {"code":"unavailable"} url: …
   request: {…}», dove `{…}` è il CORPO della richiesta: lo stato intero
   che si stava scrivendo, 190 KB di attività, calendario, diario e
   indirizzi. Finiva nel registro, sul disco, e nel testo che si copia per
   chiedere aiuto.
   Adesso ogni messaggio perde quello che viene dopo «request:» (la parte
   utile — quale chiamata, quale codice — sta prima) e si taglia a 600
   caratteri come i dati. Vale anche per le righe lette dal disco, scritte
   dalle versioni di prima: alla prima apertura il corpo se ne va anche da lì. */
const MSG_MAX = 600;
const CORPO = /\b((?:sending )?request):?\s*[\[{"][\s\S]*$/i;
function taglia(m: string): string {
  let s = segreti(m.replace(CORPO, '$1: [corpo omesso]'));
  if (s.length > MSG_MAX) s = s.slice(0, MSG_MAX) + '…';
  return s;
}

function riga(livello: Livello, canale: string, msg: unknown, dati?: unknown): Riga {
  return {
    t: Date.now(), ms: Date.now() - T0, liv: livello, can: canale,
    msg: taglia(String(msg == null ? '' : msg)), dati: pulisci(dati)
  };
}

function salvaDopo(): void {
  if (soloMemoria || salvaTimer) return;
  salvaTimer = setTimeout(function () {
    salvaTimer = null;
    if (soloMemoria) return;
    try {
      let n = MAX_SALVATE, testoDaSalvare = JSON.stringify(righe.slice(-n));
      /* sotto il tetto a forza di dimezzare: meglio un registro corto che un
         salvataggio dei dati che non entra più.
         FINO IN FONDO, NON FINO A VENTI. Il giro si fermava a venti righe e
         scriveva quelle, comunque grandi: una riga sola da 190 KB (vedi
         `taglia`) passava sopra al tetto, e con qualche cloud muto il
         registro arrivava a pesare quanto i dati. Adesso si dimezza fino a
         una riga, e se nemmeno quella sta sotto il tetto non si scrive. */
      while (testoDaSalvare.length > TETTO_BYTE && n > 1) {
        n = Math.floor(n / 2);
        testoDaSalvare = JSON.stringify(righe.slice(-n));
      }
      if (testoDaSalvare.length > TETTO_BYTE) { localStorage.removeItem(CHIAVE); return; }
      localStorage.setItem(CHIAVE, testoDaSalvare);
    } catch { soloMemoria = true; }
  }, 600);
}

function aggiungi(livello: Livello, canale: string, msg: unknown, dati?: unknown, ev?: { tipo: string; campi?: Record<string, unknown> }): Riga {
  const r = riga(livello, canale, msg, dati);
  daRiga(r, ev);
  righe.push(r);
  if (righe.length > MAX) righe.splice(0, righe.length - MAX);
  salvaDopo();
  try { window.dispatchEvent(new CustomEvent('lm:log', { detail: r })); } catch { /* ignora */ }
  return r;
}


/* ------------------------------------------------ l'IndexedDB a giro */
const MAX_EVENTI = 12000;
const GIORNI_TENUTI = 15;
interface EventoSalvato extends Evento { k?: number }
let dbP: Promise<IDBDatabase | null> | null = null;
function db(): Promise<IDBDatabase | null> {
  if (dbP) return dbP;
  dbP = new Promise(function (ok) {
    try {
      if (typeof indexedDB === 'undefined') { ok(null); return; }
      const q = indexedDB.open('lifemax-registro', 1);
      q.onupgradeneeded = function () { const d = q.result; if (!d.objectStoreNames.contains('ev')) d.createObjectStore('ev', { keyPath: 'k', autoIncrement: true }); };
      q.onsuccess = function () { ok(q.result); };
      q.onerror = function () { ok(null); };
      q.onblocked = function () { ok(null); };
    } catch { ok(null); }
  });
  return dbP;
}
let coda: Evento[] = [];
let codaTimer: ReturnType<typeof setTimeout> | null = null;
let scritti = 0;
let scrittura: Promise<void> = Promise.resolve();
function scriviCoda(): Promise<void> {
  if (codaTimer) { clearTimeout(codaTimer); codaTimer = null; }
  const lotto = coda; coda = [];
  if (!lotto.length) return scrittura;
  scrittura = scrittura.then(function () {
    return db().then(function (d) {
      if (!d) return;
      return new Promise<void>(function (ok) {
        try {
          const tx = d.transaction('ev', 'readwrite');
          const st = tx.objectStore('ev');
          lotto.forEach(function (e) { st.add(e); });
          tx.oncomplete = function () { ok(); };
          tx.onerror = function () { ok(); };
          tx.onabort = function () { ok(); };
        } catch { ok(); }
      }).then(function () {
        scritti += lotto.length;
        if (scritti > 300) { scritti = 0; return pota(d); }
        return undefined;
      });
    });
  });
  return scrittura;
}
/* il giro: oltre `MAX_EVENTI`, oltre `MAX_BYTE`, o più vecchi di quindici
   giorni, via dal più vecchio. Si conta dal più nuovo all'indietro, e dove
   si sfora tutto quello che sta prima se ne va in un colpo. */
const MAX_BYTE = 6000000;
function pota(d: IDBDatabase): Promise<void> {
  return new Promise(function (ok) {
    try {
      const tx = d.transaction('ev', 'readwrite'), st = tx.objectStore('ev');
      const limite = Date.now() - GIORNI_TENUTI * 86400000;
      let n = 0, peso = 0;
      const c = st.openCursor(null, 'prev');
      c.onsuccess = function () {
        const cur = c.result; if (!cur) return;
        const e = cur.value as Evento;
        n++; peso += JSON.stringify(e).length;
        if (n > MAX_EVENTI || peso > MAX_BYTE || (e && (e.t2 || e.t) < limite)) { st.delete(IDBKeyRange.upperBound(cur.key)); return; }
        cur.continue();
      };
      tx.oncomplete = function () { ok(); }; tx.onerror = function () { ok(); }; tx.onabort = function () { ok(); };
    } catch { ok(); }
  });
}
function leggiDb(da: IDBKeyRange | null, filtro: (e: EventoSalvato) => boolean, max: number): Promise<EventoSalvato[]> {
  return scriviCoda().then(function () { return db(); }).then(function (d) {
    if (!d) return [];
    return new Promise<EventoSalvato[]>(function (ok) {
      const out: EventoSalvato[] = []; let peso = 0;
      try {
        const c = d.transaction('ev', 'readonly').objectStore('ev').openCursor(da);
        c.onsuccess = function () {
          const cur = c.result;
          if (!cur) { ok(out); return; }
          const e = cur.value as EventoSalvato;
          if (filtro(e)) { out.push(e); peso += JSON.stringify(e).length; if (peso > max) { ok(out); return; } }
          cur.continue();
        };
        c.onerror = function () { ok(out); };
      } catch { ok(out); }
    });
  });
}

/* IL RUMORE DEL TRASPORTO SI CONTA, NON SI RIPETE. Sette minuti di cloud
   irraggiungibile erano centinaia di righe uguali («transport errored»,
   «failed with error … unavailable»): adesso la stessa frase (tolti numeri
   e indirizzi) entro due minuti dalla precedente fa crescere il conto `n` e
   l'ora `t2` dello stesso evento, che si scrive quando la raffica finisce. */
const aperti = new Map<string, { e: Evento; timer: ReturnType<typeof setTimeout> }>();
function chiaveRumore(e: Evento): string { return e.tipo + '|' + String(e.msg || '').replace(/0x[0-9a-f]+|\[[^\]]*\]|https?:\/\/\S+|\d+/gi, '#').slice(0, 200); }
function chiudiAperto(k: string): void {
  const a = aperti.get(k); if (!a) return;
  clearTimeout(a.timer); aperti.delete(k);
  metti(a.e);
}
function metti(e: Evento): void {
  coda.push(e);
  if (!codaTimer) codaTimer = setTimeout(function () { void scriviCoda(); }, 800);
}
const RUMORE = /^(fs\.warn|net\.|cloud\.rumore)/;

/* UN EVENTO. `campi`: i numeri e i codici del tipo (vedi rapporto.ts);
   `msg`: la frase, facoltativa. Torna l'evento, già pulito. */
function evento(tipo: string, campi?: Record<string, unknown>, msg?: string, liv?: Livello): Evento {
  const e: Evento = Object.assign({}, (pulisciCampi(campi || {}, 0) as Record<string, unknown>), {
    id: ++seq, t: Date.now(), dev: DEV, de: DE, ses: SES, b: versione(), tipo: tipo, liv: liv || 'info'
  }) as Evento;
  if (campi && typeof campi['t'] === 'number') e.t = campi['t'] as number;   /* le prove datano eventi nel passato */
  if (msg) e.msg = taglia(msg);
  if (RUMORE.test(tipo)) {
    const k = chiaveRumore(e);
    const a = aperti.get(k);
    if (a && e.t - (a.e.t2 || a.e.t) < 120000) {
      a.e.n = (a.e.n || 1) + 1; a.e.t2 = e.t;
      clearTimeout(a.timer);
      a.timer = setTimeout(function () { chiudiAperto(k); }, 120000);
      return a.e;
    }
    if (a) chiudiAperto(k);
    aperti.set(k, { e: e, timer: setTimeout(function () { chiudiAperto(k); }, 120000) });
    return e;
  }
  metti(e);
  return e;
}
/* una riga di prima (le frasi di `aggiungi`) diventa anche un evento */
function daRiga(r: Riga, ev?: { tipo: string; campi?: Record<string, unknown> }): void {
  let tipo = ev ? ev.tipo : 'log.' + r.can;
  if (!ev) {
    if (r.can === 'console') tipo = /firebase|firestore|webchannel/i.test(r.msg) ? 'fs.warn' : 'console';
    else if (r.can === 'js' || r.can === 'promessa') tipo = 'js.error';
    else if (r.can === 'risorsa') tipo = 'net.risorsa';
    else if (r.can === 'locale') tipo = 'save.error';
    else if (r.can === 'rete') tipo = 'net.' + (/assente/.test(r.msg) ? 'offline' : 'online');
  }
  const campi: Record<string, unknown> = Object.assign({}, (ev && ev.campi) || {});
  if (r.dati) campi['dati'] = r.dati;
  try { evento(tipo, campi, r.msg, r.liv); } catch { /* il registro non fa cadere nessuno */ }
}
/* tutto quello che è ancora in memoria va sul disco (la pagina si nasconde) */
function chiudiTutto(): Promise<void> {
  Array.from(aperti.keys()).forEach(chiudiAperto);
  return scriviCoda();
}
document.addEventListener('visibilitychange', function () { if (document.hidden) void chiudiTutto(); });
window.addEventListener('pagehide', function () { void chiudiTutto(); });

/* gli eventi di questo dispositivo dal momento `da` */
function eventiLocali(da: number): Promise<Evento[]> {
  return chiudiTutto().then(function () { return leggiDb(null, function (e) { return (e.t2 || e.t) >= da; }, 40e6); }).then(function (arr) {
    return arr.map(function (e) { const c = Object.assign({}, e); delete c.k; return c as Evento; });
  });
}
/* quelli dopo il numero `dopo` (la chiave dell'IndexedDB), fino a `max`
   caratteri: per caricarli nel cloud a lotti */
function daCaricare(dopo: number, max: number): Promise<{ ev: Evento[]; ultimo: number }> {
  let range: IDBKeyRange | null = null;
  try { range = dopo > 0 ? IDBKeyRange.lowerBound(dopo, true) : null; } catch { range = null; }
  return leggiDb(range, function () { return true; }, max).then(function (arr) {
    let ultimo = dopo;
    const ev = arr.map(function (e) { if ((e.k || 0) > ultimo) ultimo = e.k || 0; const c = Object.assign({}, e); delete c.k; return c as Evento; });
    return { ev: ev, ultimo: ultimo };
  });
}

/* LA FOTOGRAFIA: quanti elementi per raccolta, chi pesa quanto nella
   memoria, l'IndexedDB, i calendari. La scatta la nuvola alla fine di ogni
   giro e a ogni errore, con quello che sa lei (in sospeso, l'ascolto). */
function fotografia(): Promise<Record<string, unknown>> {
  const f: Record<string, unknown> = {};
  try {
    const s = window.LM && window.LM.load() as unknown as Record<string, unknown>;
    if (s) {
      const conti: Record<string, number> = {};
      Object.keys(s).forEach(function (k) {
        const v = s[k];
        if (Array.isArray(v)) conti[k] = v.length;
        else if (v && typeof v === 'object' && k !== 'profilo' && k !== 'orologi') conti[k] = Object.keys(v).length;
      });
      conti['orologi'] = Object.keys((s['orologi'] as Record<string, unknown>) || {}).length;
      f['conti'] = conti;
      const cal = (s['profilo'] as { calendari?: Record<string, unknown> } | undefined)?.calendari;
      if (cal) {
        const c: Record<string, unknown> = {};
        (['google', 'microsoft'] as const).forEach(function (p) {
          const a = cal[p] as { collegato?: boolean; calendari?: Record<string, { on?: boolean }> } | undefined;
          if (a) c[p] = { collegato: !!a.collegato, accesi: Object.keys(a.calendari || {}).filter(function (k) { return a.calendari && a.calendari[k] && a.calendari[k].on; }).length };
        });
        if (cal['esito']) c['esito'] = cal['esito'];
        f['calendari'] = c;
      }
    }
    if (window.LM && window.LM.spazio) {
      const sp = window.LM.spazio();
      f['spazio'] = Math.round(sp.mio / 1024) + ' KB: ' + sp.chiavi.slice(0, 6).map(function (x) { return x.k.replace(/^(lifemax\.(?:annulla\.p|recupero|daparte|lab3))\..*$/, '$1.*') + ' ' + Math.round(x.n / 1024) + 'K'; }).join(', ');
    }
    f['pacco'] = versione();
  } catch { /* quello che c'è */ }
  const st = navigator.storage as (StorageManager | undefined);
  if (!st || !st.estimate) return Promise.resolve(f);
  return st.estimate().then(function (x) {
    f['idb'] = Math.round((x.usage || 0) / 1024) + ' KB usati di ' + Math.round((x.quota || 0) / 1048576) + ' MB';
    return f;
  }, function () { return f; });
}

/* ---------------------------------------- quello che si copia e si scarica */
function tutti(giorni: number): Promise<{ ev: Evento[]; nota: string }> {
  const da = Date.now() - giorni * 86400000;
  const cloud = window.LMCloud && window.LMCloud.registro ? window.LMCloud.registro(giorni).then(function (x) { return x; }, function () { return null; }) : Promise.resolve(null);
  return Promise.all([eventiLocali(da), cloud]).then(function (r) {
    const loro = r[1];
    const nota = loro === null ? 'gli altri dispositivi non si leggono (cloud non raggiungibile o nessun account)' : '';
    return { ev: unisciEventi([r[0], (loro || []).filter(function (e) { return (e.t2 || e.t) >= da; })]), nota: nota };
  });
}
function perAssistenza(): Promise<string> {
  return tutti(2).then(function (x) {
    return rapporto(x.ev, { ora: Date.now(), qui: { dev: DEV, de: DE, b: versione() }, ore: 48, nota: x.nota, ambiente: ambiente() });
  });
}
function completo(): Promise<string> {
  return tutti(14).then(function (x) { return ndjson(x.ev); });
}

/* Se il salvataggio dei DATI non entra più, il registro si fa da parte
   subito: è uno strumento di servizio, non può essere la causa del guasto
   che dovrebbe aiutare a capire. */
function cedilPosto(): void {
  soloMemoria = true;
  try { localStorage.removeItem(CHIAVE); } catch { /* ignora */ }
  aggiungi('avviso', 'registro', 'Spazio agli sgoccioli: il registro resta solo in memoria e non occupa più disco');
}

/* ---------- persistenza ----------
   Il registro serve soprattutto DOPO: "prima si era piantato".
   Se sparisse a ogni ricaricamento sarebbe inutile proprio nel
   momento in cui serve. Lo teniamo in localStorage, troncato. */
try {
  const vecchie: unknown = JSON.parse(localStorage.getItem(CHIAVE) || '[]');
  if (Array.isArray(vecchie)) {
    righe = (vecchie as Riga[]).slice(-MAX_SALVATE).filter(function (r) { return !!r && typeof r === 'object'; }).map(function (r) {
      /* le righe delle versioni di prima passano dallo stesso taglio */
      return { t: Number(r.t) || 0, ms: Number(r.ms) || 0, liv: r.liv, can: String(r.can || ''),
        msg: taglia(String(r.msg == null ? '' : r.msg)), dati: pulisci(r.dati) };
    });
    /* e se c'era qualcosa da togliere, il disco si riscrive subito */
    salvaDopo();
    if (righe.length) righe.push(riga('info', 'sessione', '— nuova sessione: righe sopra da una sessione precedente —'));
  }
} catch { righe = []; }

/* ---------- formattazione ---------- */

function ora(t: number): string {
  const d = new Date(t);
  function p(n: number, l?: number) { return String(n).padStart(l || 2, '0'); }
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + p(d.getMilliseconds(), 3);
}

function mascheraEmail(e: string | null | undefined): string {
  if (!e || e.indexOf('@') < 0) return e || '';
  const p = e.split('@');
  return (p[0] || '').slice(0, 2) + '***@' + (p[1] || '');
}

/* Fotografia dell'ambiente: metà delle segnalazioni si risolvono
   qui (modalità app installata, spazio localStorage, offline…). */
function ambiente(): string {
  const a: string[] = [];
  function add(k: string, v: string) { a.push(k + ': ' + v); }
  add('quando', new Date().toString());
  add('url', location.href);
  add('userAgent', navigator.userAgent);
  add('lingua', navigator.language || '?');
  add('fuso', (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return '?'; } })());
  add('schermo', window.innerWidth + '×' + window.innerHeight + ' @' + (window.devicePixelRatio || 1) + 'x');
  add('online', String(navigator.onLine));
  /* `navigator.standalone` è di Safari e non sta in nessun tipo standard:
     è la sola via per sapere se l'app è stata installata da un iPhone */
  const nav = navigator as Navigator & { standalone?: boolean };
  add('installata (standalone)', String(
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || nav.standalone === true
  ));
  add('puntatore', (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 'tocco' : 'preciso');
  add('cookie/storage abilitati', String(navigator.cookieEnabled));
  /* solo nell'app Android: quanto ci mette a rispondere (nativa/piattaforma/tempi.ts) */
  if (window.LM_TEMPI) add('velocità', '\n' + window.LM_TEMPI());
  try {
    let tot = 0, mio = 0;
    /* CHI PESA QUANTO (dicembre 2026). Il registro diceva «5013 KB di
       LifeMax» e basta: la memoria era piena, e non si sapeva di cosa. Adesso
       le chiavi più grosse, raggruppate dove il nome cambia ogni volta (i
       punti dell'annulla, le copie da parte — il cui nome porta l'account, e
       qui non deve stare). Caratteri / 1024, come il totale. */
    const per: Record<string, { n: number; quante: number }> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '', v = localStorage.getItem(k) || '';
      tot += k.length + v.length;
      if (k.indexOf('lifemax') !== 0 && k.indexOf('lm-') !== 0) continue;
      mio += k.length + v.length;
      const g = k.indexOf('lm-') === 0 ? 'lm-*' : k.replace(/^(lifemax\.(?:annulla\.p|recupero|daparte|lab3))\..*$/, '$1.*');
      const x = per[g] || (per[g] = { n: 0, quante: 0 });
      x.n += k.length + v.length; x.quante++;
    }
    add('localStorage', Math.round(tot / 1024) + ' KB in totale, ' + Math.round(mio / 1024) + ' KB di LifeMax' +
      (window.LM && window.LM.spazio ? ' (budget ' + Math.round(window.LM.spazio().budget / 1024) + ' KB)' : ''));
    add('localStorage, le chiavi più grosse', Object.keys(per).sort(function (a, b) { return (per[b]?.n || 0) - (per[a]?.n || 0); }).slice(0, 8).map(function (g) {
      const x = per[g]; if (!x) return '';
      return g + ' ' + Math.round(x.n / 1024) + ' KB' + (x.quante > 1 ? ' (' + x.quante + ')' : '');
    }).join(' · '));
  } catch (e) { add('localStorage', 'non accessibile (' + (e instanceof Error ? e.message : '') + ')'); }
  try {
    const s = window.LM && window.LM.load();
    if (s) {
      /* `misure` NON ESISTE, e non è mai esistito. Questa riga scriveva
         «misure 0» in ogni registro tecnico da mesi: `s.misure || {}` su un
         campo che non c'è dà sempre zero, e zero in un rapporto diagnostico
         non si legge come «questo campo non esiste», si legge come «non hai
         misurato niente». L'ha trovato il tipo di `Stato`.
         Al suo posto le due cose che si misurano davvero, e che hanno una
         chiave per giorno: i voti alle aree e i minuti. */
      add('dati', 'inbox ' + (s.inbox || []).length + ' · azioni ' + (s.azioni || []).length +
        ' · abitudini ' + (s.abitudini || []).length + ' · backlog ' + (s.backlog || []).length +
        ' · giorni con voti ' + Object.keys(s.valutazioni || {}).length +
        ' · giorni con minuti ' + Object.keys(s.minuti || {}).length);
      add('ultima modifica locale', s.updatedAt ? new Date(s.updatedAt).toLocaleString('it-IT') : 'mai');
    }
  } catch { /* ignora */ }
  const au = window.LM_AUTH;
  add('cloud disponibile', String(!!(au && au.available)));
  add('account', au && au.user ? mascheraEmail(au.user.email) : 'non connesso');
  const sy = window.LM_SYNC;
  add('stato sync', (sy && sy.state) || 'sconosciuto');
  if (sy && sy.error) add('ultimo errore sync', sy.error);
  if (sy && sy.at) add('ultima conferma dal cloud', new Date(sy.at).toLocaleString('it-IT'));
  return a.join('\n');
}

function testo(): string {
  const corpo = righe.map(function (r) {
    return ora(r.t) + '  +' + String(Math.round(r.ms / 100) / 10) + 's  [' + r.liv.toUpperCase() + '] ' +
      r.can + ' — ' + r.msg + (r.dati ? '  ' + r.dati : '');
  }).join('\n');
  return 'LifeMax — registro diagnostico\n' +
    '================================\n' + ambiente() +
    '\n\nCRONOLOGIA (' + righe.length + ' righe)\n' +
    '--------------------------------\n' + (corpo || '(vuoto)') + '\n';
}

/* ---------- cattura automatica ---------- */

window.addEventListener('error', function (e) {
  /* un `<img>` o uno `<script>` che non si carica alza `error` sull'ELEMENTO,
     e quell'evento risale fino a qui: si distingue dal bersaglio */
  const bersaglio = e.target as (Element & { src?: string; href?: string }) | null;
  if (bersaglio && (bersaglio as unknown) !== window && bersaglio.tagName) {
    aggiungi('errore', 'risorsa', 'Risorsa non caricata: ' + (bersaglio.src || bersaglio.href || bersaglio.tagName));
    return;
  }
  aggiungi('errore', 'js', (e && e.message) || 'Errore sconosciuto',
    e && e.filename ? (e.filename.split('/').pop() + ':' + e.lineno + ':' + e.colno) : '');
}, true);

window.addEventListener('unhandledrejection', function (e) {
  const r = e && (e.reason as { message?: string; code?: string; stack?: string } | undefined);
  aggiungi('errore', 'promessa', (r && (r.message || r.code)) || String(r), r && r.stack ? String(r.stack).split('\n')[1] : '');
});

/* Anche i console.warn/error passano dal registro: molti moduli
   (Firebase compreso) parlano solo attraverso la console.
   QUELLO CHE VIENE DOPO «request:» NON SI GUARDA NEMMENO: l'SDK di Firestore
   passa il corpo della richiesta come argomento a sé, subito dopo la parola
   «request:», e qui diventava una stringa da 190 KB (vedi `taglia`). Gli
   altri oggetti si scrivono come i `dati`: stringhe corte, testo corto. */
(['warn', 'error'] as const).forEach(function (m) {
  const orig = console[m];
  console[m] = function (...argomenti: unknown[]) {
    try {
      let corpo = false;
      const parti = argomenti.map(function (x) {
        if (corpo) { corpo = false; return '[corpo omesso]'; }
        if (typeof x === 'string') {
          if (/\brequest:?\s*$/i.test(x)) corpo = true;
          return x.length > MSG_MAX ? x.slice(0, MSG_MAX) : x;
        }
        if (x instanceof Error) return x.message;
        return pulisci(x);
      });
      aggiungi(m === 'error' ? 'errore' : 'avviso', 'console', parti.join(' '));
    } catch { /* mai far fallire una console.log */ }
    return orig.apply(console, argomenti);
  };
});

window.addEventListener('online', function () { aggiungi('info', 'rete', 'Rete tornata disponibile'); });
window.addEventListener('offline', function () { aggiungi('avviso', 'rete', 'Rete assente'); });

window.addEventListener('lm:sync', function (e) {
  const d = ((e as CustomEvent).detail || {}) as { state?: string; error?: string };
  aggiungi(d.state === 'error' || d.state === 'muto' ? 'errore' : (d.state === 'attesa' ? 'avviso' : 'info'),
    'sync', 'stato → ' + d.state + (d.error ? ' — ' + d.error : ''));
});

window.addEventListener('lm:auth', function () {
  const a = window.LM_AUTH;
  aggiungi('info', 'account', a && a.user ? ('connesso come ' + mascheraEmail(a.user.email)) :
    (a && a.available ? 'non connesso (cloud disponibile)' : 'cloud non disponibile'));
});

window.addEventListener('lm:remote', function () { aggiungi('info', 'cloud', 'Ricevuto aggiornamento da un altro dispositivo'); });

document.addEventListener('lm:errore-salvataggio', function () {
  aggiungi('errore', 'locale', 'Salvataggio su questo dispositivo non riuscito (spazio esaurito?)');
  if (!soloMemoria) cedilPosto();
});

let nCambi = 0;
let cambiTimer: ReturnType<typeof setTimeout> | undefined;
document.addEventListener('lm:change', function (e) {
  /* QUELLO CHE ARRIVA DA FUORI NON È UNA MODIFICA DI QUI. Una fusione dal
     cloud, da un'altra scheda o una rilettura manda anche lei `lm:change`
     (col suo `detail`), e qui diventava «Modifica salvata sul dispositivo»
     un secondo dopo ogni «Ricevuto aggiornamento da un altro dispositivo»:
     sembrava un'eco che tornava su, e non lo era (la nuvola le riconosce e
     non le rimanda: vedi `applyingRemote` in nuvola.ts). Lo dice già la
     riga del cloud. */
  const d = (e as CustomEvent<unknown>).detail;
  if (d === 'remoto' || d === 'altra-finestra' || d === 'ricarica') return;
  nCambi++;
  clearTimeout(cambiTimer);
  /* le modifiche arrivano a raffica: le raggruppiamo, altrimenti il
     registro diventa illeggibile proprio quando serve leggerlo */
  cambiTimer = setTimeout(function () {
    aggiungi('info', 'dati', nCambi === 1 ? 'Modifica salvata sul dispositivo' : nCambi + ' modifiche salvate sul dispositivo');
    nCambi = 0;
  }, 500);
});

window.addEventListener('hashchange', function () { aggiungi('info', 'navigazione', location.hash || '#/'); });

document.addEventListener('visibilitychange', function () {
  aggiungi('info', 'app', document.hidden ? 'in secondo piano' : 'in primo piano');
});

window.addEventListener('load', function () {
  try {
    const n = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined : null;
    aggiungi('info', 'app', 'Pagina caricata' + (n ? ' in ' + Math.round(n.duration) + ' ms (' + n.type + ')' : ''));
  } catch { aggiungi('info', 'app', 'Pagina caricata'); }
});

/* l'inizio di una sessione: nella cronologia di tutti, il separatore */
aggiungi('info', 'app', 'Registro avviato', undefined, { tipo: 'app.avvio', campi: {
  url: location.pathname + location.hash, online: navigator.onLine, visibile: !document.hidden,
  schermo: window.innerWidth + '×' + window.innerHeight, lingua: navigator.language || '', ua: navigator.userAgent } });

export const LMLog = {
  add: aggiungi,
  /* l'evento strutturato; con `msg` è anche una riga del registro di qui */
  evento: function (tipo: string, campi?: Record<string, unknown>, msg?: string, liv?: Livello) {
    if (msg) return aggiungi(liv || 'info', tipo.split('.')[0] || 'app', msg, undefined, { tipo: tipo, campi: campi || {} });
    evento(tipo, campi, undefined, liv);
    return null;
  },
  dispositivo: function () { return { dev: DEV, de: DE, ses: SES, b: versione() }; },
  fotografia: fotografia,
  daCaricare: daCaricare,
  eventiLocali: eventiLocali,
  perAssistenza: perAssistenza,
  completo: completo,
  segreti: segreti,
  info: function (c: string, m: unknown, d?: unknown) { return aggiungi('info', c, m, d); },
  avviso: function (c: string, m: unknown, d?: unknown) { return aggiungi('avviso', c, m, d); },
  errore: function (c: string, m: unknown, d?: unknown) { return aggiungi('errore', c, m, d); },
  righe: function () { return righe.slice(); },
  ora: ora,
  ambiente: ambiente,
  testo: testo,
  svuota: function () {
    righe = [aggiungi('info', 'registro', 'Registro svuotato dall’utente')];
    try { localStorage.setItem(CHIAVE, JSON.stringify(righe)); } catch { /* ignora */ }
  }
};

export type Registro = typeof LMLog;

/* SU `window` PERCHÉ LO LEGGONO LE PROVE, e non perché serva all'app: dentro
   a `src/` chi ha bisogno del registro se lo importa. Da fuori invece un
   modulo non si raggiunge — un pacco costruito non esporta niente — e
   `prove/cloud/firebase-finto.ts` e `prove/design/impronte.ts` il registro lo leggono davvero: è
   l'unico posto dove si vede se l'ascolto degli altri dispositivi è caduto e
   quante volte si è riattaccato, cose che sullo schermo non lasciano traccia.
   Le chiamate qui dentro restano scritte `window.LMLog` con il controllo
   davanti: il registro è la cosa che deve funzionare quando tutto il resto
   non funziona, e un registro che fa cadere chi lo chiama è peggio di
   nessun registro. */
window.LMLog = LMLog;
