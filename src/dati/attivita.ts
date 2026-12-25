/* LE ATTIVITÀ DI UN GIORNO: aggiungere, completare, spostare, rimandare, e le note rapide. */
import { presa } from '../tipi/presa';
import type { Attivita, Azione, Giorno, Ora, Stato } from '../tipi/stato';
import { perche2 } from './archivio';
import { aggiungiBacklog } from './da-fare';
import { addDays, dayKey, fmtShort, parseKey, todayKey } from './date';
import { registra } from './diario';
import { load, save, uid } from './stato';
import type { OpzAzione } from './tipi';
import { XP_EVENTI, dammiXp, premiaXp, togliXp } from './xp';

/* La priorità del giorno (MIT) è UNA sola: "se fai solo quella, la giornata
   è a posto". Serve una nuova MIT solo se il giorno non ne ha ancora
   nessuna — anche già completata, altrimenti finire la priorità e
   aggiungere un'altra cosa creerebbe una seconda priorità (e XP gonfiati). */
export function serveMit(k?: Giorno) {
  k = k || todayKey();
  return !load().azioni.some(function (a) { return a.data === k && a.mit; });
}

/* UN'ATTIVITÀ CHE VIENE DA UN CALENDARIO, TOLTA A MANO: la cancellazione
   va riportata là. Si scrive qui, nei due soli gesti che vogliono dire
   «non c'è più» — eliminarla e rimetterla fra le cose da fare — e non
   nelle lapidi, che nascono anche da un «Azzera tutto» o da un backup
   ripristinato: nessuno dei due deve svuotare il calendario di Google.
   A spedirla ci pensa src/calendari/sincronia.ts. */
function segnaTolta(s: Stato, a: Azione) {
  var e = a.esterno;
  if (!e) return;
  var c = s.profilo.calendari || (s.profilo.calendari = {});
  var t = c.tolti || (c.tolti = {});
  t[a.id] = { prov: e.prov, cal: e.cal, id: e.id, ts: Date.now() };
}

export function aggiungiAzione(testo: string, areaId: string | null, opts?: OpzAzione) {
  var s = load();
  opts = opts || {};
  var data = opts.data || todayKey();
  var a = {
    id: uid(),
    areaId: areaId || 'altro',
    testo: testo,
    ifThen: opts.ifThen || '',
    mit: !!opts.mit,
    done: false,
    data: data,
    doneAt: null,
    creata: Date.now(),
    ora: opts.ora || null,          // 'HH:MM' se ha un orario nella giornata
    durata: opts.durata || null,    // minuti che occupa (per i blocchi della timeline)
    passoDi: opts.passoDi || null   // {b: idProgetto, s: idPasso} se nasce da un progetto
  };
  /* invariante: una sola MIT per giorno */
  if (a.mit) s.azioni.forEach(function (x) { if (x.data === data) x.mit = false; });
  s.azioni.push(a);
  if (!opts.interna) registra('azione', 'Aggiunta a oggi «' + testo + '»', false);
  save();
  return a;
}

export function completaAzione(id: string) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a) return 0;
  /* togliere la spunta (messa per errore): rimuove gli XP dati */
  if (a.done) {
    var tolti = a.mit ? XP_EVENTI.mit : XP_EVENTI.azione;
    togliXp(tolti, a.doneAt ? dayKey(new Date(a.doneAt)) : a.data);
    a.done = false;
    a.doneAt = null;
    delete a.spuntata;
    /* `a.passoDi` dentro a una closure perde la restrizione dell'`if`:
       si tiene per mano in una variabile, che è anche più chiaro */
    const pd0 = a.passoDi;
    if (pd0) {
      var prog0 = s.backlog.find(function (x) { return x.id === pd0.b; });
      if (prog0 && prog0.steps) { var st0 = prog0.steps.find(function (x) { return x.id === pd0.s; }); if (st0) st0.done = false; }
    }
    registra('azione', 'Di nuovo da fare: «' + a.testo + '» (−' + tolti + ' punti)', false);
    save();
    return -tolti;
  }
  a.done = true;
  a.spuntata = Date.now();
  /* spuntare a posteriori: gli XP e la data del "fatto" vanno sul giorno
     dell'azione, non su oggi, altrimenti falserebbero le statistiche. */
  a.doneAt = (a.data === todayKey()) ? Date.now() : (parseKey(a.data).getTime() + 12 * 3600000);
  var punti = premiaXp(a.mit ? 'mit' : 'azione', a.data);
  /* se l'azione era il passo di un progetto, spuntalo; se il progetto
     è completo, lo rimuove dalle cose da fare */
  const pd = a.passoDi;
  if (pd) {
    var prog = s.backlog.find(function (x) { return x.id === pd.b; });
    if (prog && prog.steps) {
      var quale = prog, passiQ = prog.steps;
      var st = passiQ.find(function (x) { return x.id === pd.s; });
      if (st) st.done = true;
      if (passiQ.length && passiQ.every(function (x) { return x.done; })) {
        registra('backlog', 'Progetto completato: «' + quale.testo + '»', true);
        perche2('backlog', quale.id, 'completata');
        s.backlog = s.backlog.filter(function (x) { return x.id !== quale.id; });
      }
    }
  }
  save();
  return punti;
}

/* ANNULLA una pianificazione: l'azione esce dal giorno e torna tra le cose
   da fare. Serve per disdire un giorno messo per sbaglio: prima l'unica via
   era cancellare e riscrivere. Se era il passo di un progetto, il passo
   torna semplicemente "non pianificato" (il progetto non si tocca). */
export function azioneInBacklog(id: string) {
  var s = load();
  var i = s.azioni.findIndex(function (x) { return x.id === id; });
  if (i < 0) return null;
  var a = presa(s.azioni[i]);
  var eraPasso = !!a.passoDi;
  s.azioni.splice(i, 1);
  segnaTolta(s, a);
  if (a.mit) {
    var erede = s.azioni.find(function (x) { return x.data === a.data && !x.done; });
    if (erede) erede.mit = true;
  }
  var b = null;
  if (!eraPasso) {
    b = Object.assign({ id: uid(), testo: a.testo, areaId: a.areaId, creata: Date.now(), scadenza: null, steps: [] }, a.progetto ? { progetto: a.progetto } : {});
    s.backlog.unshift(b);
  }
  registra('azione', eraPasso
    ? 'Rimossa dal giorno: «' + a.testo + '» (il passo resta nel progetto)'
    : 'Spostata in Da fare: «' + a.testo + '»', true);
  save();
  return b || a;
}

/* Sposta un'azione in un altro giorno (ripianificare senza riscrivere).
   Serve al trascinamento tra i giorni e al pulsante "rimanda a domani". */
export function spostaAzione(id: string, giorno: Giorno) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a || !giorno || a.data === giorno) return null;
  var vecchio = a.data;
  a.data = giorno;
  /* la priorità vale per giorno: se se ne va, non resta appesa al vecchio */
  if (a.mit) {
    a.mit = false;
    var erede = s.azioni.find(function (x) { return x.data === vecchio && !x.done; });
    if (erede) erede.mit = true;
    if (!s.azioni.some(function (x) { return x.data === giorno && x.mit; })) a.mit = true;
  }
  registra('giornata', 'Spostata «' + a.testo + '» al ' + fmtShort(giorno), true);
  save();
  return a;
}

/* UN IMPEGNO DEL CALENDARIO, LA SERA: SI SPOSTA DA SOLO? Sì solo se è
   tuo e basta — l'hai organizzato tu, non c'è nessun altro invitato, e il
   calendario si può scrivere. Allora spostarlo a domani (alla stessa ora,
   con la stessa durata) non disturba nessuno, e lo fa anche là la
   sincronizzazione, come per uno spostamento a mano. Una riunione con
   altre persone no: la riunione di oggi non diventa quella di domani
   perché non l'hai spuntata. Per quelle la Giornata chiede, una per una
   (`riunioniDaDecidere`), e dice perché. */
function perche(s: Stato, x: Azione): string {
  var e = x.esterno;
  if (!e) return '';
  var acc = s.profilo.calendari && s.profilo.calendari[e.prov];
  var sc = acc && acc.collegato ? acc.calendari[e.cal] : undefined;
  if (!sc || sc.lettura) return 'lettura';
  if (e.invito === 'solo') return '';
  return e.invito || 'ignoto';
}
function siSpostaDaSola(s: Stato, x: Azione) { return !x.esterno || perche(s, x) === ''; }
export function riunioniDaDecidere(daGiorno: Giorno) {
  var s = load();
  var spiega: Record<string, string> = {
    tua: 'L’evento ha altri invitati. Se lo sposti, cambia per tutti.',
    altrui: 'L’evento è di un’altra persona. Se lo sposti, cambia solo in LifeMax.',
    lettura: 'Il calendario è in sola lettura. Se lo sposti, cambia solo in LifeMax.',
    ignoto: 'L’evento potrebbe avere altri invitati. Se lo sposti, potrebbe cambiare anche per loro.'
  };
  /* «saltata» (non ci sei riuscito) è già una risposta: non si richiede */
  return s.azioni.filter(function (x) { return x.data === daGiorno && !x.done && !x.mancata && !!x.esterno && !siSpostaDaSola(s, x); })
    .map(function (x) {
      var m = perche(s, x);
      /* «staccare» vuol dire spostarla solo qui: là non si può scrivere */
      return { id: x.id, testo: x.testo, ora: x.ora, perche: spiega[m] || '', stacca: m === 'altrui' || m === 'lettura' };
    });
}
/* SPOSTARE SOLO QUI una riunione che il calendario non lascia spostare:
   si stacca (non si sincronizza più) e si sposta. Il calendario resta
   com'è. */
export function spostaStaccata(id: string, giorno: Giorno) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a) return null;
  if (a.esterno) { a.esterno = null; a.aggiornata = Date.now(); }
  return spostaAzione(id, giorno);
}

/* Porta al giorno dopo tutto quello che non è stato fatto: la sera si
   ripulisce la giornata senza riscrivere niente (e senza penalità). */
export function rimandaNonFatte(daGiorno: Giorno, aGiorno: Giorno) {
  var s = load();
  var da = daGiorno || todayKey();
  var a2 = aGiorno || addDays(da, 1);
  /* gli impegni solo tuoi del calendario vanno con le altre; le riunioni
     con altre persone restano, e le decidi una per una (vedi sopra) */
  var mosse = s.azioni.filter(function (x) { return x.data === da && !x.done && siSpostaDaSola(s, x); });
  if (!mosse.length) return 0;
  mosse.forEach(function (x) { x.data = a2; x.mit = false; });
  /* nel giorno di arrivo serve una sola priorità */
  if (!s.azioni.some(function (x) { return x.data === a2 && x.mit; }) && mosse[0]) mosse[0].mit = true;
  registra('giornata', mosse.length + (mosse.length === 1 ? ' attività non completata spostata al ' : ' attività non completate spostate al ') + fmtShort(a2), true);
  save();
  return mosse.length;
}

export function rimandaAzione(id: string) {
  /* "non ora" senza punizione: sposta in fondo alla lista di oggi */
  var s = load();
  var i = s.azioni.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var a = presa(s.azioni.splice(i, 1)[0]);
  a.mit = false;
  s.azioni.push(a);
  save();
}

/* ---------- «NON CI SONO RIUSCITO» ----------
   Non è cancellare, e non è rimandare. È il terzo esito, e finora non
   esisteva: una cosa che avevi deciso di fare si poteva solo finire,
   spostare più in là, o far sparire.

   Cancellandola sparisce anche dal registro di quello che è successo, e il
   registro diventa un elenco delle sole cose andate bene — che è
   esattamente il registro che non serve a niente, perché per capire cosa
   funziona per te devi poter vedere anche cosa non ha funzionato. Le
   Scoperte, gli Esperimenti e le lezioni di quest'app girano tutti intorno
   a quella domanda: senza i mancati, rispondono guardando metà dei dati.

   Non toglie XP e non rompe niente. Il senso di colpa non è un dato utile:
   quello che serve è il fatto, insieme al perché se ti va di scriverlo. */
/* QUANTO NE HAI FATTO DAVVERO.
   «Fatto» e «non fatto» sono due caselle per una cosa che quasi mai sta in
   una delle due: le cose si lasciano a metà, e chiamare «niente» un'ora di
   lavoro perché non è finita è falso due volte — falso nei dati, e falso
   addosso a chi l'ha fatta.
   Quattro gradini e non un cursore da zero a cento: un cursore chiede di
   stabilire una cifra su una cosa che una cifra non ce l'ha, e nel momento
   in cui hai appena mollato è una domanda a cui non si vuole rispondere.
   Quattro parole si toccano senza pensarci.
   Gli XP vanno in proporzione, con il minimo di uno per chi ha fatto
   qualcosa: premiare il pezzo fatto è il punto (il progresso, per piccolo
   che sia, è il motore più forte che c'è), e dare zero a chi ha lavorato
   mezz'ora insegna che vale la pena solo finire. */
export var QUANTO_FATTO = [
  { id: 'niente',  eti: 'Niente',      quota: 0 },
  { id: 'pezzo',   eti: 'Una parte',    quota: 0.25 },
  { id: 'meta',    eti: 'Circa metà',  quota: 0.5 },
  { id: 'quasi',   eti: 'Quasi tutto', quota: 0.8 }
];
export var PERCHE_MANCATA = [
  { id: 'tempo',    eti: 'Non c’era tempo' },
  { id: 'energia',  eti: 'Non avevo abbastanza energia' },
  { id: 'grossa',   eti: 'Era troppo lunga o difficile' },
  { id: 'vaga',     eti: 'Non sapevo da dove iniziare' },
  { id: 'altro',    eti: 'Altro' }
];
/* vale sia per una cosa messa in un giorno sia per una che sta ancora
   nell'elenco «Da fare»: fallire una cosa non richiede di averla prima
   messa in agenda, e chiedere di programmarla per poter dire che non è
   andata sarebbe un giro assurdo */
function trovaCosa(s: Stato, id: string): Azione | Attivita | null {
  return s.azioni.find(function (x) { return x.id === id; }) ||
    s.backlog.find(function (x) { return x.id === id; }) || null;
}
export function segnaMancata(id: string, perche: string, nota: string, quanto: string) {
  var s = load();
  var a = trovaCosa(s, id);
  if (!a) return 0;
  var G = QUANTO_FATTO.find(function (x) { return x.id === quanto; }) || presa(QUANTO_FATTO[0]);
  a.done = false;
  if ('doneAt' in a) (a as Azione).doneAt = null;
  a.mancata = { ts: Date.now(), perche: perche || 'altro', nota: nota || '', quanto: G.id, quota: G.quota };
  var punti = 0;
  if (G.quota > 0) {
    /* gli XP del pezzo fatto, arrotondati per eccesso e almeno uno */
    /* «non ci sono riuscito» si dice sia di una cosa di oggi sia di una da
       fare, e solo la prima ha una priorità e un giorno: si guarda invece
       di dare per scontato che ci siano */
    var eAzione = 'data' in a;
    var pieni = (eAzione && (a as Azione).mit) ? XP_EVENTI.mit : XP_EVENTI.azione;
    punti = Math.max(1, Math.round(pieni * G.quota));
    dammiXp(punti, eAzione ? (a as Azione).data : todayKey());
  }
  var motivo = a.mancata ? a.mancata.perche : 'altro';
  var q = (PERCHE_MANCATA.find(function (x) { return x.id === motivo; }) || { eti: '' }).eti || '';
  registra('azione',
    (G.quota > 0 ? G.eti.toLowerCase() + ' di «' + a.testo + '»' : 'Non completata: «' + a.testo + '»') +
    (q ? ' — ' + q.toLowerCase() : '') + (punti ? ' (+' + punti + ' punti)' : ''), false);
  save();
  return punti;
}
export function togliMancata(id: string) {
  var s = load();
  var a = trovaCosa(s, id);
  if (!a || !a.mancata) return false;
  /* gli XP del pezzo fatto tornano indietro con lui */
  if (a.mancata.quota > 0) {
    var eraAzione = 'data' in a;
    var pieni = (eraAzione && (a as Azione).mit) ? XP_EVENTI.mit : XP_EVENTI.azione;
    togliXp(Math.max(1, Math.round(pieni * a.mancata.quota)), eraAzione ? (a as Azione).data : todayKey());
  }
  delete a.mancata;
  registra('azione', 'Spostata in Da fare: «' + a.testo + '»', false);
  save();
  return true;
}
export function mancate(giorni: number) {
  var s = load();
  var limite = giorni ? Date.now() - giorni * 86400000 : 0;
  var tutte: (Azione | Attivita)[] = (s.azioni as (Azione | Attivita)[]).concat(s.backlog);
  return tutte
    .filter(function (a) { return !!a.mancata && a.mancata.ts >= limite; })
    .sort(function (x, y) { return (y.mancata ? y.mancata.ts : 0) - (x.mancata ? x.mancata.ts : 0); });
}

export function cattura(testo: string) {
  var s = load();
  var el = { id: uid(), testo: testo, creata: Date.now() };
  s.inbox.unshift(el);
  var punti = premiaXp('cattura');
  save();
  return punti;
}

export function modificaInbox(id: string, testo: string) {
  var s = load();
  var el = s.inbox.find(function (x) { return x.id === id; });
  if (!el) return;
  el.testo = testo;
  registra('inbox', 'Modificata una nota da sistemare', false);
  save();
}

export function cambiaAreaAzione(id: string, areaId: string) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a) return;
  a.areaId = areaId;
  var ar = s.aree.find(function (x) { return x.id === areaId; });
  registra('azione', 'Cambiata area di «' + a.testo + '» → ' + (ar ? ar.nome : areaId), false);
  save();
}
/* rinomina un'azione di oggi */
export function modificaAzione(id: string, testo: string) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a || !testo) return;
  a.testo = testo;
  registra('azione', 'Modificata «' + testo + '»', false);
  save();
}
/* elimina un'azione di oggi (senza penalità: era una scelta, non un fallimento) */
export function rimuoviAzione(id: string) {
  var s = load();
  var i = s.azioni.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var a = presa(s.azioni.splice(i, 1)[0]);
  segnaTolta(s, a);
  /* se era la priorità, il giorno non deve restare senza: promuovi la
     prima cosa ancora da fare, così resta chiaro da dove ripartire. */
  if (a.mit) {
    var next = s.azioni.find(function (x) { return x.data === a.data && !x.done; });
    if (next) next.mit = true;
  }
  registra('azione', 'Rimossa da oggi «' + a.testo + '»', true);
  save();
}
/* assegna o toglie l'orario di un'azione nella giornata */
export function setOraAzione(id: string, ora: Ora | null) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a) return;
  a.ora = ora || null;
  registra('giornata', ora ? 'Orario di «' + a.testo + '» → ' + ora : 'Rimosso l’orario di «' + a.testo + '»', false);
  save();
}
/* durata (in minuti) che l'azione occupa nella giornata */
export function setDurataAzione(id: string, minuti: number | null) {
  var s = load();
  var a = s.azioni.find(function (x) { return x.id === id; });
  if (!a) return;
  a.durata = minuti || null;
  registra('giornata', 'Durata di «' + a.testo + '» → ' + (minuti ? minuti + ' min' : 'nessuna'), false);
  save();
}
/* azioni di un giorno qualsiasi (per le viste settimana/mese). Con i
   calendari collegati alla sentinella ci sono anche i FANTASMI: gli eventi
   lontani che non sono ancora attività (src/calendari/sincronia.ts). Non
   stanno nei dati: li si aggiunge qui, a chi guarda. */
var fantasmiDi: ((k: Giorno) => Azione[]) | null = null;
export function registraFantasmi(f: (k: Giorno) => Azione[]) { fantasmiDi = f; }
export function azioniDelGiorno(k: Giorno): Azione[] {
  var vere = load().azioni.filter(function (a) { return a.data === k; });
  if (!fantasmiDi) return vere;
  try { return vere.concat(fantasmiDi(k)); } catch (e) { return vere; }
}

export function triageInbox(id: string, esito: 'azione' | 'backlog' | 'scarta', areaId: string) {
  /* esito: 'azione' (fai oggi) | 'backlog' (da fare, senza data) | 'scarta' */
  var s = load();
  var i = s.inbox.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var nota = presa(s.inbox[i]);
  perche2('inbox', id, esito === 'scarta' ? 'scartata' : 'smistata');
  if (esito === 'azione') {
    s.inbox.splice(i, 1);
    aggiungiAzione(nota.testo, areaId, { interna: true });
    registra('inbox', 'Nota spostata in Oggi: «' + nota.testo + '»', true);
    premiaXp('triage');
  } else if (esito === 'backlog') {
    s.inbox.splice(i, 1);
    aggiungiBacklog(nota.testo, areaId, true);
    registra('inbox', 'Nota spostata in Da fare: «' + nota.testo + '»', true);
    premiaXp('triage');
  } else if (esito === 'scarta') {
    s.inbox.splice(i, 1);
    registra('inbox', 'Scartata la nota: «' + nota.testo + '»', true);
    premiaXp('triage');
  }
  save();
}
