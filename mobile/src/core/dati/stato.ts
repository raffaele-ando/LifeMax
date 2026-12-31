/* LO STATO: leggerlo, normalizzarlo, salvarlo. `state` è la copia in memoria.
   Ogni modifica dell'app finisce in `save()`, che archivia quello che sparisce. */
import type { Ora, Promemoria, Stato, VocePromemoria } from '../tipi/stato';
import { differenza, scordaPunti, segnaPunto, soloSegno, staTornandoIndietro } from './annulla';
import {
  MAGAZZINI, archivia, azzeratoOra, buttaDiario, completaDiario, leggiBlocco,
  mettiSenzaArchivio, perOra, segnaBlocco, senzaArchivio, testoStato
} from './archivio';
import type { RigaTs } from './archivio';
import { AREE_DEFAULT } from './aree';
import { copiaPrima, leggiBackups, scriviBackups, togliPiuVecchia } from './backup';
import { cambiDa, eventoRegistro, improntaContata, perditeDa } from './cambiamenti';
import { dayKey } from './date';
import { registra } from './diario';
import { chiaveRiga, eMappa, leggiOggetto, segnaLapidi, segnaOrologi, unisci } from './fusione';
import type { Mappa, OpzUnisci } from './fusione';
import { ANTICIPO_MAX, ISTANTE_KEY, adesso, oraCorretta, osserva, ultimoIstante } from './orologio';
import { ORA_VALIDA, PROMEMORIA_DEFAULT } from './ritmo';
import { comprimi, decomprimi, faiSpazio, rientra } from './spazio';
import { ricalcolaXp } from './xp';

export var STORAGE_KEY = 'lifemax.v2';

/* LA GENERAZIONE DEI DATI DI QUESTO BROWSER. Cambia quando il dispositivo
   viene svuotato apposta: uscendo da un account, o lasciando l'esempio per
   entrare in uno. Serve alle ALTRE finestre aperte sulla stessa app: prima
   una scheda rimasta aperta, dopo «Esci» nell'altra, alla sua prima
   modifica riscriveva sul dispositivo tutti i dati dell'account appena
   chiuso — e da lì potevano finire nell'account di chi entrava dopo. Una
   finestra che trova la generazione cambiata butta quello che ha in
   memoria e rilegge. */
var GEN_KEY = 'lifemax.generazione';
export var generazione: string | null = null;
export function leggiGenerazione(): string {
  try { return localStorage.getItem(GEN_KEY) || ''; } catch (e) { return ''; }
}
export function nuovaGenerazione(): void {
  var g = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try { localStorage.setItem(GEN_KEY, g); } catch (e) { /* senza memoria: c'è una finestra sola */ }
  generazione = g;
}
/* il testo che QUESTA finestra ha letto o scritto per ultimo: è il «com'era
   prima» da cui si capisce cosa ha cambiato lei, e non un'altra finestra */
export var ultimoScritto: string | null = null;

/* ---------- stato ---------- */

/* Ritmo della giornata: sonno, sveglia e pasti. Serve alla timeline
   "La giornata", che rende visibile come è divisa la giornata (utile
   contro la difficoltà a percepire il tempo — Barkley 1997). */
/* QUANDO L'APP FA LE SUE DUE DOMANDE, e se le fa.
   Sono le uniche due volte in cui l'app apre qualcosa senza che glielo si
   sia chiesto, e per questo devono stare in mano a chi le riceve: c'è chi si
   alza alle undici e chi cena alle dieci, e un pop-up che arriva nel momento
   sbagliato non è un promemoria, è un'interruzione. `on` spegne la domanda
   senza spegnere il posto dove si risponde: il registro resta nei Rituali,
   dove sta di casa. */
export var CHIEDI_DEFAULT = {
  notte: { on: true, da: '05:00', a: '14:00' },
  giorno: { on: true, da: '19:00' }
};
export var RITMO_DEFAULT = {
  sveglia: '07:30',
  sonno: '23:30',
  pasti: [
    { id: 'colazione', nome: 'Colazione', ora: '08:00', durata: 15 },
    { id: 'pranzo', nome: 'Pranzo', ora: '13:00', durata: 45 },
    { id: 'cena', nome: 'Cena', ora: '20:00', durata: 45 }
  ]
};

export function statoVuoto(): Stato {
  return {
    versione: 1,
    updatedAt: 0,
    onboarded: false,
    demo: false,
    /* la banda «dati di esempio» è stata chiusa a mano? Una volta chiusa
       resta chiusa, anche se l'altro dispositivo non lo sa ancora: per
       questo si fonde con 'oppure' e non «vince il più recente». */
    demoChiusa: false,
    /* giornataPos: dove mostrare la timeline della giornata
       ('oggi-strip' | 'panoramica' | 'oggi-full' | 'menu') */
    profilo: { nome: '', visione: '', skin: 'quiete', modo: 'auto', scorri: 'si', effetti: 'pieni', suono: 'si', vibra: 'si', giornataPos: 'oggi-strip', ritmo: JSON.parse(JSON.stringify(RITMO_DEFAULT)), chiedi: JSON.parse(JSON.stringify(CHIEDI_DEFAULT)) },
    ritmoGiorno: {},   // ritmoGiorno[data] = {sveglia?, sonno?, prec?, pasti?, chiesto?} — registro di sonno e pasti del singolo giorno
    /* l'ultima volta che ti ho visto. Serve a una cosa sola, ed è
       importante: sapere se fra ieri e oggi c'è stato un BUCO in cui la
       notte ci sta. Chi è rimasto sveglio fino alle quattro e riapre l'app
       alle quattro e dieci non deve sentirsi chiedere com'è andata la
       notte. */
    visto: 0,
    aree: JSON.parse(JSON.stringify(AREE_DEFAULT)),
    areeAttive: AREE_DEFAULT.map(function (a) { return a.id; }),
    azioni: [],        // {id, areaId, testo, ifThen, mit, done, data, doneAt, creata}
    inbox: [],         // {id, testo, creata} — cattura grezza, ancora da smistare
    backlog: [],       // {id, testo, areaId, creata, scadenza?} — attività "da fare" senza data (con scadenza opzionale)
    abitudini: [],     // {id, testo, areaId, giorni:[0..6], creata, fatti:{data:true}} — ricorrenti
    checkins: [],      // {data, ts, energia, focus, umore, contesto}
    valutazioni: {},   // valutazioni[data][areaId] = 1..5 (sera)
    minuti: {},        // minuti[data][areaId] = minuti dedicati
    pianoMattina: {},  // pianoMattina[data] = {compilato:true, intenzione}
    reviewSera: {},    // reviewSera[data] = {vittoria, blocco, shutdown}
    reviewSettimana: {}, // reviewSettimana[lunedì] = {vittorie, blocchi, imparato, prossima}
    esperimenti: [],   // vedi motore N-of-1 sotto
    /* Quello che hai capito su di te SENZA esperimento: una riga, un verso
       (mi funziona / non mi funziona) e come fai a saperlo. Un esperimento
       N-of-1 dura settimane, e nel frattempo le cose che uno impara su di sé
       arrivano ogni giorno e se ne vanno: se l'unico posto dove metterle è
       un esperimento, non le scrive nessuno. */
    lezioni: [],       // {id, testo, verso:'si'|'no', forza, areaId, creata, aggiornata, espId?}
    xp: 0,
    xpPerGiorno: {},   // xpPerGiorno[data] = n
    log: [],           // (deprecato) eventi recenti per feedback immediato
    archivio: [],      // quello che non è più negli elenchi, o che è stato riscritto (vedi `archivia`)
    registro: [],      // {ts, cat, testo, imp} — storico di tutto ciò che fai (Diario)
    /* LE LAPIDI: {k, chiave, ts} per ogni riga tolta davvero. Servono alla
       fusione fra dispositivi — senza, una riga cancellata qui tornerebbe
       viva al primo scambio con un telefono che non lo sapeva ancora. Se le
       scrive `save()` da sé, guardando cos'è sparito. */
    cancellati: [],
    /* {azioneId, areaId, tipo, testo, inizio, fine, durata, ciclo, inPausa,
        fermatoA} — null quando non c'è nessun timer in giro */
    timer: null,
    sessioni: [],
    /* quello che è arrivato storto e che invece di buttare si è messo da
       parte: {campo: {quando, valore}} */
    recuperati: {},
    /* l'ora di un «Azzera tutto» dichiarato. È l'unica cosa che dà alla
       fusione il permesso di togliere: senza, azzerare un dispositivo si
       annullerebbe da sé alla prima sincronizzazione con l'altro. */
    azzerato: 0,
    esempio: null,
    /* le ore delle chiavi cambiate o tolte (vedi `segnaOrologi`) */
    orologi: {},
    /* i punti contati dispositivo per dispositivo (vedi `ricalcolaXp`) */
    xpConti: {}
  };
}

export var state: Stato | null = null;
export function mettiState(v: Stato | null): void { state = v; }

/* IL SALVATAGGIO ILLEGGIBILE NON SI BUTTA VIA.
   Qui c'era `catch { state = statoVuoto() }`, e basta: se il testo salvato
   non si riusciva a leggere — un byte storto, un salvataggio interrotto a
   metà, la memoria piena a metà scrittura — l'app ripartiva vuota, senza
   dire niente, e al PRIMO salvataggio successivo scriveva lo stato vuoto
   sopra a quello vero. Un solo carattere fuori posto, e tutto sparito per
   sempre. Adesso il testo che non si legge viene messo da parte in un
   contenitore suo, che nessuno tocca più, e l'app lo dice. */
export var RECUPERO_PRE = 'lifemax.recupero.';

export function load(): Stato {
  if (state) return state;
  var raw = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
  generazione = leggiGenerazione();
  ultimoScritto = null;
  if (raw) {
    try {
      state = JSON.parse(raw) as Stato;
      ultimoScritto = raw;
    } catch (e) {
      state = null;
      /* compresso (vedi `comprimi`): pesa un decimo, e se non entra si fa
         posto prima (vedi `faiSpazio`) — è l'unica copia di quel testo */
      var chiaveR = RECUPERO_PRE + Date.now(), testoR = JSON.stringify({ recuperoCompresso: 1, z: comprimi(raw) });
      try { localStorage.setItem(chiaveR, testoR); }
      catch (e2) { faiSpazio(); try { localStorage.setItem(chiaveR, testoR); } catch (e4) { /* pieno: resta solo il registro */ } }
      if (window.LMLog) window.LMLog.errore('dati', 'salvataggio illeggibile: messo da parte in ' + RECUPERO_PRE + '*, ' + raw.length + ' caratteri');
      try { document.dispatchEvent(new CustomEvent('lm:dati-illeggibili')); } catch (e3) { /* niente */ }
    }
  }
  /* SI PRENDE QUELLO CHE `normalizza` RESTITUISCE.
     Prima la riga era `normalizza(state);` e basta: funzionava perché
     quella funzione lavora sull'oggetto che le si dà, e quindi il risultato
     era lo stesso oggetto. Ma è una certezza che dipende da come è scritta
     dentro, non da come è dichiarata — e il giorno che qualcuno la
     riscrivesse per restituire una copia (che è la cosa più naturale del
     mondo), qui si sarebbe tenuto lo stato non normalizzato senza che
     niente si lamentasse. */
  var partenza: unknown = (!state || typeof state !== 'object') ? statoVuoto() : state;
  state = completaDiario(normalizza(partenza));
  osserva(state.updatedAt);
  return state;
}
/* RILEGGE DALLA MEMORIA DEL DISPOSITIVO, buttando quello che questa
   finestra aveva in mano: un'altra finestra ha svuotato il dispositivo
   (uscita dall'account) o la nuvola l'ha appena rimesso a posto. */
export function ricarica(): Stato {
  state = null;
  var s = load();
  /* `ricarica` nel dettaglio: non è una modifica fatta qui, e la nuvola
     non deve trattarla come tale */
  try { document.dispatchEvent(new CustomEvent('lm:change', { detail: 'ricarica' as const })); } catch (e) { /* niente */ }
  try { window.dispatchEvent(new CustomEvent('lm:remote')); } catch (e) { /* niente */ }
  return s;
}
/* il testo messo da parte, compresso o no (quelli di prima di dicembre
   2026 sono il testo così com'è: un testo che si leggeva come JSON non
   sarebbe finito qui, quindi l'involucro non si confonde con un testo vero) */
export function testoRecupero(v: string | null): string | null {
  if (!v || v.indexOf('{"recuperoCompresso":1,') !== 0) return v;
  try { var o = JSON.parse(v); return typeof o.z === 'string' ? decomprimi(o.z) : v; } catch (e) { return v; }
}
/* i pezzi messi da parte, per poterli mostrare e riprovare a leggerli */
export function recuperi(): { chiave: string; ts: number; testo: string | null }[] {
  var out: { chiave: string; ts: number; testo: string | null }[] = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf(RECUPERO_PRE) === 0) {
        out.push({ chiave: k, ts: +k.slice(RECUPERO_PRE.length) || 0, testo: testoRecupero(localStorage.getItem(k)) });
      }
    }
  } catch (e) { /* niente */ }
  return out.sort(function (a, b) { return b.ts - a.ts; });
}

/* Riempie i campi mancanti negli stati salvati prima di un aggiornamento
   (o arrivati dal cloud): nessun dato viene perso, si aggiunge solo. */
/* IL CONFINE. Questa funzione prende qualcosa che DICE di essere uno stato
   — un salvataggio vecchio, un file importato, un documento arrivato dalla
   nuvola — e restituisce uno stato vero. È l'unico punto dell'app in cui un
   dato non fidato diventa fidato, e per questo tutti i controlli stanno
   qui: campo per campo, e quello che non regge viene messo da parte invece
   che buttato.
   Dentro si lavora COME SE fosse già uno Stato, con una conversione sola e
   dichiarata. L'alternativa sarebbe scrivere ogni controllo due volte — una
   per il compilatore e una per davvero — e due copie dello stesso controllo
   sono il posto dove prima o poi una delle due resta indietro. */
export function normalizza(grezzo: unknown): Stato {
  var s = (eMappa(grezzo) ? grezzo : {}) as unknown as Stato;
  /* la stessa cosa vista per chiave, per i due giri che passano su TUTTI i
     campi senza sapere quali sono */
  var perChiave = s as unknown as Record<string, unknown>;
  var vuoto = statoVuoto();
  var vuotoPerChiave = vuoto as unknown as Record<string, unknown>;
  /* uno stato che i conti dei punti non li ha mai avuti: si fanno adesso,
     una volta sola, dai numeri che ha (vedi `ricalcolaXp`) */
  var senzaConti = !eMappa(perChiave['xpConti']);
  Object.keys(vuoto).forEach(function (k) {
    if (perChiave[k] === undefined || perChiave[k] === null) perChiave[k] = vuotoPerChiave[k];
  });
  if (!eMappa(perChiave['orologi'])) perChiave['orologi'] = {};
  /* UN CAMPO DEL TIPO SBAGLIATO NON SI BUTTA, SI METTE DA PARTE.
     Qui c'erano righe come `if (!Array.isArray(s.lezioni)) s.lezioni = []`:
     se per qualunque motivo quel campo arrivava storto, il suo contenuto
     spariva in silenzio e non tornava più. Adesso quello che c'era finisce
     in `recuperati`, che viaggia con lo stato e si può guardare dal
     Registro tecnico. */
  var salva = function (k: string, buono: (v: unknown) => boolean) {
    if (buono(perChiave[k])) return;
    if (perChiave[k] !== undefined && perChiave[k] !== null) {
      s.recuperati = s.recuperati || {};
      s.recuperati[k] = { quando: Date.now(), valore: perChiave[k] };
      if (window.LMLog) window.LMLog.errore('dati', 'campo «' + k + '» del tipo sbagliato: messo da parte invece che buttato');
    }
    perChiave[k] = vuotoPerChiave[k] !== undefined ? JSON.parse(JSON.stringify(vuotoPerChiave[k])) : [];
  };
  var eLista = function (v: unknown) { return Array.isArray(v); };
  ['backlog', 'abitudini', 'lezioni', 'azioni', 'inbox', 'checkins', 'esperimenti',
   'registro', 'archivio', 'log', 'aree', 'areeAttive', 'cancellati', 'sessioni'].forEach(function (k) { salva(k, eLista); });
  if (!s.recuperati || typeof s.recuperati !== 'object') s.recuperati = {};
  /* il vecchio taglio dell'azzeramento non vale più (vedi `unisci`): uno
     rimasto in un documento salvato prima non deve poter riapparire */
  s.azzerato = 0;
  if (typeof s.visto !== 'number') s.visto = 0;
  if (!Array.isArray(s.aree) || !s.aree.length) s.aree = JSON.parse(JSON.stringify(AREE_DEFAULT));
  /* profilo e ritmo della giornata (stati vecchi o dal cloud) */
  if (!s.profilo || typeof s.profilo !== 'object') s.profilo = vuoto.profilo;
  if (!s.profilo.giornataPos) s.profilo.giornataPos = 'oggi-strip';
  if (!s.profilo.ritmo || typeof s.profilo.ritmo !== 'object') s.profilo.ritmo = JSON.parse(JSON.stringify(RITMO_DEFAULT));
  if (!s.profilo.chiedi || typeof s.profilo.chiedi !== 'object') s.profilo.chiedi = JSON.parse(JSON.stringify(CHIEDI_DEFAULT));
  /* le due domande sono due e si chiamano così: dichiararlo al
     compilatore costa `as const` e gli fa controllare le chiavi */
  (['notte', 'giorno'] as const).forEach(function (q) {
    var tutte = s.profilo.chiedi as unknown as Record<string, { on: boolean; da: Ora; a?: Ora } | undefined>;
    var c = tutte[q];
    if (!c || typeof c !== 'object') { tutte[q] = JSON.parse(JSON.stringify(CHIEDI_DEFAULT[q])); return; }
    if (typeof c.on !== 'boolean') c.on = true;
    if (!/^\d\d:\d\d$/.test(c.da || '')) c.da = CHIEDI_DEFAULT[q].da as Ora;
    if (q === 'notte' && !/^\d\d:\d\d$/.test(c.a || '')) c.a = CHIEDI_DEFAULT.notte.a as Ora;
  });
  /* i promemoria: uno stato salvato prima che esistessero non ce li ha, e
     uno che arriva da un dispositivo aggiornato potrebbe averne solo una
     parte. Si riempie quello che manca senza toccare quello che c'è. */
  if (!s.profilo.promemoria || typeof s.profilo.promemoria !== 'object') {
    s.profilo.promemoria = JSON.parse(JSON.stringify(PROMEMORIA_DEFAULT));
  }
  /* Stesso confine di `normalizza`: quello che arriva qui dice di essere
     una configurazione dei promemoria, e il lavoro di queste righe è
     renderla tale. Le voci si guardano una per una perché uno stato che
     viene da un dispositivo più vecchio può averne solo una parte. */
  (function (c: Promemoria) {
    var voci = c.voci as unknown as Record<string, VocePromemoria | undefined>;
    if (typeof c.server !== 'string') c.server = '';
    if (typeof c.chiave !== 'string') c.chiave = '';
    c.fissa = !!c.fissa;
    if (!c.voci || typeof c.voci !== 'object') { c.voci = {} as Promemoria['voci']; voci = c.voci as unknown as Record<string, VocePromemoria | undefined>; }
    (Object.keys(PROMEMORIA_DEFAULT.voci) as (keyof Promemoria['voci'])[]).forEach(function (k) {
      var d = PROMEMORIA_DEFAULT.voci[k] as { on: boolean; ora?: string };
      var v = voci[k];
      if (!v || typeof v !== 'object') { v = JSON.parse(JSON.stringify(d)) as VocePromemoria; voci[k] = v; }
      if (typeof v.on !== 'boolean') v.on = d.on;
      /* le abitudini non hanno un'ora qui: ognuna ha la sua */
      if (d.ora != null && !ORA_VALIDA.test(v.ora || '')) v.ora = d.ora as Ora;
    });
    if (!c.silenzio || typeof c.silenzio !== 'object') c.silenzio = JSON.parse(JSON.stringify(PROMEMORIA_DEFAULT.silenzio));
    if (typeof c.silenzio.on !== 'boolean') c.silenzio.on = PROMEMORIA_DEFAULT.silenzio.on;
    if (!ORA_VALIDA.test(c.silenzio.da || '')) c.silenzio.da = PROMEMORIA_DEFAULT.silenzio.da as Ora;
    if (!ORA_VALIDA.test(c.silenzio.a || '')) c.silenzio.a = PROMEMORIA_DEFAULT.silenzio.a as Ora;
  })(s.profilo.promemoria as Promemoria);
  if (!s.profilo.ritmo.sveglia) s.profilo.ritmo.sveglia = RITMO_DEFAULT.sveglia as Ora;
  if (!s.profilo.ritmo.sonno) s.profilo.ritmo.sonno = RITMO_DEFAULT.sonno as Ora;
  if (!Array.isArray(s.profilo.ritmo.pasti)) s.profilo.ritmo.pasti = JSON.parse(JSON.stringify(RITMO_DEFAULT.pasti));
  s.profilo.ritmo.pasti.forEach(function (p) { if (p.durata == null) p.durata = 30; });
  if (!s.ritmoGiorno || typeof s.ritmoGiorno !== 'object') s.ritmoGiorno = {};
  if (!Array.isArray(s.registro)) s.registro = [];
  /* abitudini di stati vecchi: senza un inizio comparirebbero anche su tutti
     i giorni passati. Il primo giorno valido è quello in cui sono nate. */
  if (Array.isArray(s.abitudini)) {
    s.abitudini.forEach(function (h) {
      if (!h.salti || typeof h.salti !== 'object') h.salti = {};
      if (h.a === undefined) h.a = null;
      if (!h.da) h.da = h.creata ? dayKey(new Date(h.creata)) : null;
    });
  }
  /* ripara stati vecchi con più di una priorità nello stesso giorno:
     ne tiene una sola (la prima), com'è l'invariante ora. */
  if (Array.isArray(s.azioni)) {
    var mitVisti: Record<string, boolean> = {};
    s.azioni.forEach(function (a) {
      if (!a.mit) return;
      if (mitVisti[a.data]) a.mit = false; else mitVisti[a.data] = true;
    });
  }
  ricalcolaXp(s, senzaConti);
  return s;
}

/* Se il salvataggio locale fallisce (spazio esaurito, navigazione privata)
   NON restiamo zitti: perdere dati senza accorgersene è il guaio peggiore
   per un'app che serve a misurare. Avvisiamo una volta e proviamo a fare
   spazio buttando le voci più vecchie del registro. */
var salvataggioRotto = false;
/* mentre si innesta uno stato intero (dal cloud, da un file, dai dati di
   esempio) non si segnano lapidi: là non è sparito niente, è cambiato tutto
   insieme — e segnarle vorrebbe dire mandare all'altro dispositivo l'ordine
   di cancellare quello che ha. */
export var senzaLapidi = 0;
export function mettiSenzaLapidi(v: typeof senzaLapidi): void { senzaLapidi = v; }

export function save() {
  /* UN'ALTRA FINESTRA HA SVUOTATO IL DISPOSITIVO (si è usciti
     dall'account là). Quello che questa finestra ha in mano è dell'account
     appena chiuso: riscriverlo vorrebbe dire rimetterlo sul dispositivo,
     a disposizione di chi entra dopo. Si butta e si rilegge. */
  if (state && generazione !== null && leggiGenerazione() !== generazione) {
    if (window.LMLog) window.LMLog.add('avviso', 'dati', 'un’altra finestra ha svuotato il dispositivo: rileggo invece di riscrivere');
    ricarica();
    return;
  }
  /* com'era prima: quello che QUESTA finestra ha letto o scritto per
     ultimo. Non si rilegge dalla memoria: se nel frattempo un'altra
     finestra ha scritto, le sue righe nuove sembrerebbero cancellate da
     questa, e prenderebbero una lapide. */
  var prima = staTornandoIndietro ? null : ultimoScritto;
  /* QUELLO CHE È SPARITO PRENDE LA SUA LAPIDE, e quello che è cambiato il
     suo orologio. Va fatto PRIMA di scrivere, perché confronta il
     salvataggio vecchio con lo stato nuovo. Durante un ritorno indietro
     non si segna niente qui: lo fa `marcaRitorno`, che sa com'era prima. */
  var suo = load();
  var primaObj = prima ? leggiOggetto(prima) : null;
  if (!staTornandoIndietro && !senzaLapidi) {
    archivia(primaObj, suo);
    segnaLapidi(primaObj, suo);
    segnaOrologi(primaObj, suo);
  }
  ricalcolaXp(suo);
  /* DUE FINESTRE DELLA STESSA APP. Se un'altra ha scritto dopo l'ultima
     volta che questa ha letto, non si scrive sopra: si unisce. L'evento
     `storage` di solito arriva prima, ma non è garantito che arrivi in
     tempo — due tocchi ravvicinati in due finestre bastano. */
  var fuori: string | null = null;
  try { fuori = localStorage.getItem(STORAGE_KEY); } catch (e) { fuori = null; }
  /* (non quando si SOSTITUISCE apposta — uscire, ripristinare una copia:
     unire lì vorrebbe dire non sostituire) */
  if (!senzaLapidi && fuori && fuori !== ultimoScritto) {
    var loro = leggiOggetto(fuori);
    var insieme = loro ? unisci(loro, suo) : null;
    if (insieme) { state = completaDiario(normalizza(insieme)); suo = state; }
  }
  suo.updatedAt = adesso();
  var ok = true;
  try {
    localStorage.setItem(STORAGE_KEY, testoStato());
  } catch (e) {
    ok = false;
    /* SPAZIO FINITO. Prima di toccare i dati veri si butta quello che si può
       rifare: i punti a cui tornare (una copia intera dello stato ciascuno,
       sono la cosa più voluminosa che ci sia) e le copie di sicurezza più
       vecchie. Il diario si comprime tutto, e non se ne toglie una riga. */
    try { scordaPunti(); localStorage.setItem(STORAGE_KEY, testoStato(true)); ok = true; }
    catch (e2) { /* ancora niente */ }
    if (!ok) {
      /* le copie più vecchie, una alla volta (mai quelle senza proprietario:
         per qualcuno possono essere l'unica copia) */
      try {
        var bk = leggiBackups();
        while (!ok && togliPiuVecchia(bk, 3)) {
          if (!scriviBackups(bk)) continue;
          try { localStorage.setItem(STORAGE_KEY, testoStato(true)); ok = true; } catch (e3) { /* ancora niente */ }
        }
      } catch (e3) { /* ancora niente */ }
    }
    /* qui c'era l'ultima spiaggia: tagliare il diario a quattrocento righe.
       Non si taglia più niente: il diario è già tutto compresso
       (`testoStato(true)`), e se non basta lo si dice e i dati restano in
       memoria e nel cloud. */
  }
  if (!ok && !salvataggioRotto) {
    salvataggioRotto = true;
    document.dispatchEvent(new CustomEvent('lm:errore-salvataggio'));
  }
  if (ok) salvataggioRotto = false;
  var scritto: string | null = null;
  try { scritto = localStorage.getItem(STORAGE_KEY); } catch (e) { scritto = null; }
  if (ok) ultimoScritto = scritto;
  /* si ricorda l'ultima ora vista solo fin dove è credibile: mai più di un
     secondo davanti all'ora (corretta, se misurata) — un'ora più avanti
     l'ha inventata un orologio sbagliato (N4) */
  try { localStorage.setItem(ISTANTE_KEY, String(Math.min(ultimoIstante, oraCorretta() + ANTICIPO_MAX))); } catch (e) { /* niente */ }
  /* il punto si segna solo se il salvataggio è riuscito: è la differenza
     fra quello che c'era scritto e quello che c'è scritto adesso */
  var tocchiS = (!staTornandoIndietro && ok && primaObj) ? differenza(primaObj, suo as unknown as Mappa) : null;
  if (tocchiS && tocchiS.length) eventoRegistro('save.local', cambiDa(tocchiS, primaObj, suo as unknown as Mappa));
  if (!staTornandoIndietro && !soloSegno && ok) segnaPunto(primaObj, suo, tocchiS);
  if (!ok) eventoRegistro('save.error', { caratteri: JSON.stringify(state).length }, undefined, 'errore');
  /* il budget si guarda ogni tanto anche qui: lo stato cresce da sé */
  if (ok && ++salvataggiDaMisura >= 40) { salvataggiDaMisura = 0; rientra('salvataggi'); }
  document.dispatchEvent(new CustomEvent('lm:change'));
}
var salvataggiDaMisura = 0;
function senzaOrologio(raw: string | null) {
  return raw ? raw.replace(/"updatedAt":\s*\d+,?/, '') : raw;
}

/* AZZERARE. Da soli si riparte da zero su questo dispositivo, e basta.
   Collegati a un account si toglie anche dal cloud: ogni riga prende la
   sua lapide e ogni dizionario svuotato il suo orologio — come una
   cancellazione qualunque — così un backup ripristinato dopo li riporta in
   vita, su tutti i dispositivi.
   PRIMA RESTAVANO FUORI LE AREE, LE RINOMINE E IL DIARIO: le aree create e
   quelle spente tornavano dagli altri dispositivi, i nomi cambiati pure, e
   il diario restava intero. Adesso si azzera passando da `save()` come
   ogni altra modifica, quindi tutto quello che cambia lascia la sua
   traccia; il diario, che `save()` lascia fuori apposta perché si accorcia
   da sé, prende le lapidi qui. Restano invece le lapidi e gli orologi di
   prima: sono la memoria di quello che era già stato tolto. */
export function reset(perAccount?: boolean): boolean {
  if (!copiaPrima('prima-azzeramento')) return false;
  scordaPunti();
  var prima = load();
  var nuovo = statoVuoto();
  nuovo.azzerato = 0;
  nuovo.cancellati = Array.isArray(prima.cancellati) ? prima.cancellati.slice() : [];
  nuovo.orologi = eMappa(prima.orologi) ? JSON.parse(JSON.stringify(prima.orologi)) : {};
  if (perAccount) {
    var ora = adesso();
    (prima.registro || []).forEach(function (r) {
      nuovo.cancellati.push({ k: 'registro', chiave: chiaveRiga(r), ts: ora, vivo: false });
    });
    nuovo.cancellati.push({ k: 'archivio', chiave: '*', ts: ora, vivo: false });
    nuovo.onboarded = true;
  }
  nuovo.profilo.skin = prima.profilo.skin;
  nuovo.profilo.modo = prima.profilo.modo;
  state = nuovo;
  buttaDiario();
  registra('dati', perAccount ? 'Eliminati tutti i dati, anche nell’account' : 'Eliminati tutti i dati su questo dispositivo', true);
  if (perAccount) { mettiSenzaArchivio(senzaArchivio + 1); try { save(); } finally { mettiSenzaArchivio(senzaArchivio - 1); } return true; }
  /* DA SOLI, SOLO QUI: niente lapidi e niente orologi, che un giorno
     potrebbero andare in un account e togliere dati veri */
  nuovo.cancellati = [];
  nuovo.orologi = {};
  senzaLapidi++; save(); senzaLapidi--;
  return true;
}

/* METTE DENTRO UNO STATO CHE ARRIVA DA FUORI (il cloud, un file).
   Questa funzione SOSTITUIVA tutto, e da lì è nata la perdita: bastava che
   il documento in arrivo fosse più povero in un punto solo — un telefono
   con zero scoperte perché quelle scoperte erano nate mentre lui era
   offline — e quel punto spariva anche di qua.
   Adesso i due si UNISCONO: quello che c'è da una parte sola resta, e il
   più recente vince solo dove le due dicono cose diverse sulla stessa riga.
   `updatedAt` del documento remoto non si rigenera, così i dispositivi
   continuano a capirsi su chi è più avanti. */
/* `sostituisci` è vero SOLO per le tre cose che vogliono dire «questa storia
   non è mai successa»: annullare, tornare a un punto, ripristinare una copia
   di sicurezza. Tutto il resto — il cloud, un file importato — unisce. */
/* `origine` dice da dove viene quello che si unisce quando non è un gesto
   fatto qui ('remoto': il cloud; 'altra-finestra': un'altra scheda), e
   viaggia con `lm:change`: chi festeggia lo guarda, e non festeggia le
   cose fatte altrove (sync silenziosa) */
export function hydrate(obj: unknown, sostituisci?: boolean, opz?: OpzUnisci, origine?: 'remoto' | 'altra-finestra', fonte?: string) {
  if (!obj || typeof obj !== 'object') return;
  var qui = load();
  /* com'era, per dire nel registro cosa la fusione ha cambiato */
  var primaOgg = sostituisci ? null : leggiOggetto(ultimoScritto || JSON.stringify(qui));
  /* quello che c'era, per sapere dopo cosa la fusione ha tolto (vedi `perdite`) */
  var impronta = sostituisci ? null : improntaContata(qui);
  var fuso = (sostituisci ? obj : unisci(qui, obj, opz)) as Stato | null;
  if (!fuso) return;
  var quando = eMappa(obj) ? obj['updatedAt'] : undefined;
  if (typeof quando === 'number') fuso.updatedAt = Math.max(fuso.updatedAt || 0, quando);
  /* QUELLO CHE SI SAPEVA RESTA SAPUTO. Anche quando si sostituisce
     (annullare, tornare a una copia) gli orologi di adesso non si buttano:
     dicono cosa è stato tolto e quando, e senza di loro una cosa rimessa al
     suo posto da una copia vecchia sparirebbe di nuovo alla prima fusione
     con un dispositivo che sa della cancellazione. */
  if (sostituisci && eMappa(qui.orologi)) {
    var o: Record<string, number> = eMappa(fuso.orologi) ? JSON.parse(JSON.stringify(fuso.orologi)) : {};
    Object.keys(qui.orologi).forEach(function (k) { var t = qui.orologi[k] || 0; if (t > (o[k] || 0)) o[k] = t; });
    fuso.orologi = o;
  }
  /* e il diario e l'archivio non tornano indietro: raccontano quello che è
     successo, anche dopo la copia (e che poi la si è ripresa) */
  if (sostituisci) MAGAZZINI.forEach(function (m) {
    var f2 = fuso as unknown as Record<string, RigaTs[]>, sue = Array.isArray(f2[m.c]) ? f2[m.c] as RigaTs[] : [], giaR: Record<string, 1> = {};
    sue.forEach(function (r) { giaR[chiaveRiga(r)] = 1; });
    var diQui = (qui[m.c] as RigaTs[]).filter(function (r) { return !giaR[chiaveRiga(r)]; });
    f2[m.c] = diQui.length ? sue.concat(diQui).sort(perOra) : sue;
  });
  /* le ore viste arrivare da fuori: da qui in poi non si scrive niente di più vecchio */
  osserva(fuso.updatedAt);
  if (eMappa(fuso.orologi)) { var mx = 0; Object.keys(fuso.orologi).forEach(function (k) { var t = fuso && fuso.orologi[k] || 0; if (t > mx) mx = t; }); osserva(mx); }
  senzaLapidi++;
  var eraQui = qui as unknown as Mappa;
  state = completaDiario(normalizza(fuso));
  /* quello che la fusione toglie da qui (tolto altrove, o sostituito da una
     copia) si archivia anche qui: chi l'ha tolto può non averlo fatto. Non
     quando altrove hanno azzerato tutto: lì cancellare è quello che si vuole */
  if (!azzeratoOra(qui, state)) archivia(eraQui, state, sostituisci ? 'sostituita' : 'altrove');
  var testo = testoStato();
  /* LA FUSIONE CHE NON SI SCRIVE (verifica 4, ipotesi di V4-02). Qui
     l'errore di spazio si ignorava: lo stato unito restava solo in
     memoria, e `ultimoScritto` restava quello di prima della fusione —
     così il salvataggio dopo prendeva tutto quello che era arrivato dagli
     altri per un cambiamento fatto QUI, adesso, e gli dava orologi nuovi.
     Adesso si fa spazio come in `save()` (i punti dell'annulla, le copie
     più vecchie) e si riprova; e in ogni caso «com'era prima» per il
     prossimo salvataggio è lo stato unito, quello che questa finestra ha
     in mano. Se non si scrive, lo si dice. */
  var scrittoOk = false;
  try { localStorage.setItem(STORAGE_KEY, testo); scrittoOk = true; } catch (e) { scrittoOk = false; }
  if (!scrittoOk) {
    scordaPunti();
    testo = testoStato(true);
    try { localStorage.setItem(STORAGE_KEY, testo); scrittoOk = true; } catch (e) { scrittoOk = false; }
    var bkH = leggiBackups();
    while (!scrittoOk && togliPiuVecchia(bkH, 3)) {
      if (!scriviBackups(bkH)) continue;
      try { localStorage.setItem(STORAGE_KEY, testo); scrittoOk = true; } catch (e) { scrittoOk = false; }
    }
  }
  ultimoScritto = testo;
  senzaLapidi--;
  if (impronta) {
    var p = perditeDa(impronta, state);
    var tocchiF = primaOgg ? differenza(primaOgg, state as unknown as Mappa) : [];
    if (tocchiF.length || p.tolte) {
      var campiF: Record<string, unknown> = Object.assign({ origine: origine || 'locale', fonte: fonte || '', tolte: p.tolte, spiegate: p.spiegate, ignote: p.ignote, perse: p.elenco },
        cambiDa(tocchiF, primaOgg, state as unknown as Mappa));
      if (p.ignote) eventoRegistro('merge', campiF, 'dopo la fusione mancano ' + p.ignote + ' elementi senza lapide: una perdita vera, non una cancellazione fatta altrove — ' + JSON.stringify(p.dove), 'errore');
      else if (p.tolte) eventoRegistro('merge', campiF, 'la fusione ha tolto ' + (p.tolte === 1 ? '1 cosa (tolta altrove, con la sua lapide)' : p.tolte + ' cose (tolte altrove, ognuna con la sua lapide)'));
      else eventoRegistro('merge', campiF);
    }
  }
  if (!scrittoOk) {
    if (window.LMLog) window.LMLog.errore('dati', 'fusione dal cloud non salvata sul dispositivo: memoria piena (' + testo.length + ' caratteri)');
    if (!salvataggioRotto) { salvataggioRotto = true; document.dispatchEvent(new CustomEvent('lm:errore-salvataggio')); }
  }
  document.dispatchEvent(new CustomEvent('lm:change', origine ? { detail: origine } : undefined));
}

export function snapshot(): Stato { return load(); }

export function uid() {
  return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ==================================================================
   DUE FINESTRE DELLA STESSA APP, SULLO STESSO DISPOSITIVO
   ==================================================================
   Succede più di quanto sembri: la scheda aperta ieri e mai chiusa, l'app
   installata accanto al sito nel browser, il computer con due finestre.
   Ognuna teneva il suo stato in memoria e scriveva sopra a quello
   dell'altra: l'ultima che salvava vinceva, e quello che avevi fatto
   nell'altra spariva senza dire niente. Con l'account acceso se ne
   accorgeva il cloud, dopo un giro dal server; senza account — che è come
   parte l'app — non se ne accorgeva nessuno.
   Il browser lo dice da sé: l'evento `storage` arriva alle ALTRE finestre
   quando una scrive, e porta il testo nuovo. Da lì è lo stesso lavoro che
   si fa con un altro dispositivo: si unisce.
   E si unisce solo se cambia qualcosa davvero. Senza questo controllo le
   due finestre si rispondono a vicenda — io scrivo, tu ricevi e scrivi, io
   ricevo e scrivo — e non si fermano più. */
export function avviaStato(): void {
  window.addEventListener('storage', function (ev) {
    /* un'altra finestra ha svuotato il dispositivo (uscita dall'account):
       qui non si unisce niente, si butta quello che si ha e si rilegge */
    if (ev.key === GEN_KEY) {
      if (generazione !== null && (ev.newValue || '') !== generazione) {
        if (window.LMLog) window.LMLog.add('info', 'dati', 'un’altra finestra ha svuotato il dispositivo: rileggo');
        ricarica();
      }
      return;
    }
    /* un'altra finestra ha archiviato delle righe: sono al sicuro anche per questa */
    var mg = MAGAZZINI.find(function (m) { return !!ev.key && ev.key.indexOf(m.pre) === 0; });
    if (mg) { if (ev.newValue) { var bl = leggiBlocco(String(ev.key)); if (bl) segnaBlocco(mg.c, String(ev.key), bl); } return; }
    if (ev.key !== STORAGE_KEY || !ev.newValue) return;
    if (generazione !== null && leggiGenerazione() !== generazione) { ricarica(); return; }
    if (ev.newValue === ultimoScritto) return;
    var venuto: unknown;
    try { venuto = JSON.parse(ev.newValue); } catch (e) { return; }
    if (!venuto || typeof venuto !== 'object') return;
    var fuso = unisci(load(), venuto);
    if (!fuso) return;
    /* si confronta quello che verrebbe fuori con quello che c'è già, senza
       l'orologio: `updatedAt` cambia a ogni salvataggio e da solo farebbe
       sembrare un cambiamento ogni volta */
    if (senzaOrologio(JSON.stringify(normalizza(fuso))) === senzaOrologio(JSON.stringify(state))) {
      /* uguale a quello che abbiamo: da qui in poi è quello il «com'era» */
      ultimoScritto = ev.newValue;
      return;
    }
    if (window.LMLog) window.LMLog.add('info', 'dati', 'un’altra finestra ha salvato: unisco');
    hydrate(venuto, false, undefined, 'altra-finestra');
    try { window.dispatchEvent(new CustomEvent('lm:remote')); } catch (e) { /* niente */ }
  });
}
