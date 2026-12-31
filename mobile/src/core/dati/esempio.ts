/* I TESTI DEI DATI DI ESEMPIO, nell'ordine in cui li usa `seedDemo`. Il
   generatore è a seme fisso, quindi la POSIZIONE conta: dice quale testo sta
   in quale giorno, ed è con quella che si riconosce l'esempio finito fra i
   dati veri (`trovaEsempio` qui sotto). Il testo da solo non prova niente:
   qualcuno di questi è una cosa che si può scrivere davvero.
   SE CAMBI UN TESTO, metti quello di prima in TESTI_DI_PRIMA: c'è chi ha
   ancora l'esempio con quello. */
import { presa } from '../tipi/presa';
import { giorno, ora } from '../tipi/stato';
import type {
  Abitudine, Azione, Giorno, GiornoSettimana, ImprontaEsempio, Lapide, Stato,
  Verso
} from '../tipi/stato';
import { TOLTO_ESEMPIO, buttaDiario, mettiSenzaArchivio, senzaArchivio } from './archivio';
import { AREE_DEFAULT } from './aree';
import { copiaPrima } from './backup';
import { addDays, dayKey, fmtShort, parseKey, todayKey, weekKey } from './date';
import { registra } from './diario';
import { eMappa, momentoRiga } from './fusione';
import { load, reset, save, uid } from './stato';
import { XP_EVENTI, ricalcolaXp } from './xp';

export const ESEMPI = {
  azioni: {
    studio:       ['Capitolo di Analisi II + 10 esercizi', 'Ripasso attivo con flashcard (30 min)', 'Preparare domande per il ricevimento', 'Studiare in biblioteca per 90 minuti'],
    salute:       ['Allenamento di forza per le gambe', 'Corsa di 5 km a ritmo lento', 'Preparare i pasti per 3 giorni', 'In letto entro le 23:30'],
    relazioni:    ['Chiamare i nonni', 'Organizzare cena con il gruppo', 'Rispondere a Marco con proposta concreta'],
    finanze:      ['Registrare le spese della settimana', 'Spostare il 10% sul conto risparmio', 'Confrontare piani telefonici'],
    associazioni: ['Agenda per il direttivo', 'Accogliere i due nuovi membri', 'Scrivere la bozza per gli sponsor dell’evento'],
    founder:      ['Intervistare 2 possibili utenti', 'Pubblicare la nuova pagina del sito', 'Scrivere le novità e pubblicarle', 'Rendere più breve il primo accesso'],
    lavoro:       ['Finire la relazione per il cliente', 'Preparare la presentazione di venerdì', 'Rispondere alle email e pianificare domani'],
    altro:        ['Provare la lezione di arrampicata', 'Leggere 20 pagine del saggio nuovo']
  } as Record<string, string[]>,
  inbox: [
    'Idea: programma che trasforma i vocali in attività',
    'Chiedere a Sara del bando Erasmus+ startup',
    'Leggere uno studio su ripasso e sonno',
    'Regalo per il compleanno di mamma (tra 3 settimane!)',
    'Provare a studiare al parco invece che in camera',
    'Domanda: il progetto X vale ancora la mia energia?'
  ],
  backlog: [
    ['studio', 'Recuperare i corsi di ingegneria gestionale'],
    ['studio', 'Studiare per il test di inglese'],
    ['studio', 'Leggere il libro di esercizi di Analisi 1'],
    ['founder', 'Scrivere i primi 30 script per Agorà'],
    ['founder', 'Scrivere i primi 30 script per Atlas'],
    ['salute', 'Leggere 1 ora al giorno un libro personale'],
    ['lavoro', 'Trovare lavoro per agosto'],
    ['altro', 'Mettere su Vinted i pantaloni'],
    ['altro', 'Confrontare iPhone 15 Pro e GH5']
  ] as [string, string][],
  /* area, testo, e i giorni della settimana in cui vale: vuoto = tutti */
  abitudini: [
    ['salute', 'Leggere 20 minuti', []],
    ['studio', 'Ripasso flashcard', []],
    ['salute', 'Camminata o movimento', [1, 2, 3, 4, 5]]
  ] as [string, string, GiornoSettimana[]][],
  lezioni: [
    ['Studiare in biblioteca invece che in camera', 'si', 'ripetuto', 'studio'],
    ['Iniziare dalla cosa più difficile appena mi sveglio', 'si', 'ripetuto', null],
    ['Mettere il telefono in un’altra stanza', 'si', 'misurato', 'studio'],
    ['Camminare venti minuti dopo pranzo', 'si', 'notato', 'salute'],
    ['Dire «lo faccio dopo» senza scrivere quando', 'no', 'ripetuto', null],
    ['Le liste lunghissime: mi bloccano invece di aiutarmi', 'no', 'ripetuto', null],
    ['Studiare dopo cena', 'no', 'notato', 'studio'],
    ['Le sveglie multiple: le spengo tutte e dormo di più', 'no', 'notato', 'salute']
  ] as [string, Verso, string, string | null][]
};

/* com'erano scritti nelle versioni di luglio-novembre 2026 */
export const TESTI_DI_PRIMA: Record<string, string[]> = {
  'Ripasso attivo con flashcard (30 min)': ['Ripasso attivo con flashcard (30′)'],
  'Finita la sessione da 90 minuti senza telefono': ['Finita la sessione da 90′ senza telefono'],
  'Alle 9:00, appena mi siedo alla scrivania, inizio dall’attività più importante senza aprire le chat.': ['Se alle 9:00 sono alla scrivania, allora inizio dalla MIT senza aprire chat.'],
  'Quando studio fuori casa rendo di più: cambiare ambiente mi aiuta a concentrarmi.': ['Il contesto batte la forza di volontà: dove studio decide quanto studio.'],
  'Dedicare la prima ora del mattino allo studio, almeno 5 giorni su 7.': ['Proteggere la prima ora del mattino, 5 giorni su 7.'],
  'Fare sport al mattino migliora la mia concentrazione?': ['Fare sport al mattino aumenta il mio focus?', 'Sport al mattino → più focus?'],
  /* fino a dicembre 2026 */
  'Studiare in biblioteca per 90 minuti': ['Sessione deep work biblioteca (90′)'],
  'Allenamento di forza per le gambe': ['Allenamento forza — gambe'],
  'Corsa di 5 km a ritmo lento': ['Corsa 5 km zona 2'],
  'Preparare i pasti per 3 giorni': ['Prep pasti per 3 giorni'],
  'Registrare le spese della settimana': ['Registrare spese settimana'],
  'Spostare il 10% sul conto risparmio': ['Spostare 10% su conto risparmio'],
  'Accogliere i due nuovi membri': ['Onboarding dei due nuovi membri'],
  'Scrivere la bozza per gli sponsor dell’evento': ['Draft sponsorship per l’evento'],
  'Intervistare 2 possibili utenti': ['Intervistare 2 utenti target'],
  'Pubblicare la nuova pagina del sito': ['Spedire la landing v2'],
  'Scrivere le novità e pubblicarle': ['Scrivere il changelog e postarlo'],
  'Rendere più breve il primo accesso': ['Fix onboarding: primo utente in <60s'],
  'Finire la relazione per il cliente': ['Chiudere il report per il cliente'],
  'Preparare la presentazione di venerdì': ['Preparare demo di venerdì'],
  'Rispondere alle email e pianificare domani': ['Inbox a zero + piani per domani'],
  'Idea: programma che trasforma i vocali in attività': ['Idea: bot che trasforma i vocali in task'],
  'Leggere uno studio su ripasso e sonno': ['Guardare paper su spaced repetition e sonno'],
  'Camminata o movimento': ['Camminata / movimento'],
  'Studiare per il test di inglese': ['Studiare le risposte per l’OFA di inglese'],
  'Prima chiamata con un utente andata benissimo': ['Prima call utente andata benissimo'],
  'Pomeriggio perso tra notifiche e schede aperte': ['Pomeriggio perso tra notifiche e tab aperte'],
  'Troppe cose in lista, non sapevo cosa scegliere': ['Troppe cose in lista, paralisi da scelta'],
  'Scrivere le frasi iniziali dei primi 10': ['Scrivere gli hook dei primi 10']
};
export const PROFILO_ESEMPIO = {"nome": "Raffaele", "visione": "Costruire cose che contano, imparare più veloce di chiunque, restare curioso e in salute."} as const;

/* il diario dell'esempio: le stesse frasi, ripescate a caso ogni giorno */
export const DIARIO_ESEMPIO = {
  vittorie: [
    'Finita la sessione da 90 minuti senza telefono',
    'Prima chiamata con un utente andata benissimo',
    'Allenamento fatto anche se non ne avevo voglia',
    'Detto di no a una cosa che non era mia',
    'Studiato prima di aprire i social'
  ],
  blocchi: [
    'Pomeriggio perso tra notifiche e schede aperte',
    'Iniziato tardi: colazione infinita',
    'Troppe cose in lista, non sapevo cosa scegliere',
    'Riunione associazione sforata di un’ora'
  ],
  intenzione: 'Alle 9:00, appena mi siedo alla scrivania, inizio dall’attività più importante senza aprire le chat.',
  imparato: 'Quando studio fuori casa rendo di più: cambiare ambiente mi aiuta a concentrarmi.',
  prossima: 'Dedicare la prima ora del mattino allo studio, almeno 5 giorni su 7.',
  esperimenti: ['Fare sport al mattino migliora la mia concentrazione?', 'Telefono fuori stanza mentre studio']
} as const;


/* ---------- dati demo ---------- */
/* PRNG con seed fisso: la demo è identica per tutti, così il
   prototipo si valuta su dati stabili e realistici. */

function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* quello che si mostra prima di togliere */
interface RigaEsempio { testo: string; valore: string; lungo?: boolean }
interface GruppoEsempio { chiave: string; giorno: Giorno | null; titolo: string; righe: RigaEsempio[] }
interface RigheEsempio { n: number; caricato: Giorno[]; gruppi: GruppoEsempio[] }
/* I GIORNI INVENTATI, da soli: dato il giorno in cui si carica l'esempio
   sono sempre gli stessi. Li usa `seedDemo` per scriverli e `trovaEsempio`
   per riconoscerli, così non possono andare per conto loro. L'ORDINE DELLE
   CHIAMATE A `rnd` NON SI TOCCA: è quello dal luglio 2026, e chi ha ancora
   l'esempio fra i suoi dati ha quello. */
interface GiornoEsempio {
  k: Giorno; saltato: boolean;
  azioni: { areaId: string; testo: string; fatta: boolean }[];
  checkins: { ora: number; energia: number; focus: number; umore: number }[];
  voti: Record<string, number> | null; minuti: Record<string, number> | null;
  sera: { vittoria: string; blocco: string; shutdown: boolean } | null; mattina: boolean;
}
interface Esempio { giorni: GiornoEsempio[]; settimane: { k: Giorno; vittorie: string; blocchi: string }[]; rnd: () => number }
const GIORNI_ESEMPIO = 56; // 8 settimane
function generaEsempio(caricato: Giorno): Esempio {
  var rnd = mulberry32(20260719);
  function pick<T>(arr: readonly T[]): T { return arr[Math.floor(rnd() * arr.length)] as T; }
  function voto(base: number, quanto: number) { return Math.max(1, Math.min(5, Math.round(base + rnd() * quanto))); }
  var giorni: GiornoEsempio[] = [];
  for (var idx = 0; idx < GIORNI_ESEMPIO; idx++) {
    var k = addDays(caricato, idx - GIORNI_ESEMPIO + 1), dow = parseKey(k).getDay(), futuro = k === caricato;
    var g: GiornoEsempio = { k: k, saltato: false, azioni: [], checkins: [], voti: null, minuti: null, sera: null, mattina: false };
    giorni.push(g);
    /* trend leggero di miglioramento nelle ultime 3 settimane
       (l'esperimento demo "sport al mattino" parte al giorno 28) */
    var boost = idx >= 28 ? 0.6 : 0;
    /* ~1 giorno saltato a settimana: realismo per bassa coscienziosità */
    g.saltato = rnd() < 0.13 && !futuro;
    if (g.saltato) continue;
    /* azioni: 2-3 al giorno, 60-90% completate */
    var nAz = 2 + Math.floor(rnd() * 2);
    for (var i = 0; i < nAz; i++) {
      var area = pick(AREE_DEFAULT).id;
      var testo = pick(presa(ESEMPI.azioni[area]));
      g.azioni.push({ areaId: area, testo: testo, fatta: futuro ? i === 0 : rnd() < (0.6 + boost * 0.3) });
    }
    /* check-in: 1-3 al giorno */
    var nCk = futuro ? 1 : 1 + Math.floor(rnd() * 3);
    for (var c = 0; c < nCk; c++) {
      var baseE = 2.6 + boost + (dow === 0 || dow === 6 ? 0.3 : 0);
      g.checkins.push({ ora: 9 + c * 4, energia: voto(baseE, 1.8), focus: voto(2.4 + boost * 1.4, 1.9), umore: voto(2.8 + boost, 1.7) });
    }
    /* minuti + valutazioni serali sulle aree toccate */
    if (futuro) continue;
    var voti: Record<string, number> = {}, minuti: Record<string, number> = {};
    for (var j = 0; j < g.azioni.length; j++) {
      var ar = (g.azioni[j] as { areaId: string }).areaId;
      voti[ar] = voto(2.5 + boost, 2);
      minuti[ar] = 25 * (1 + Math.floor(rnd() * 5));
    }
    g.voti = voti; g.minuti = minuti;
    if (rnd() < 0.75) g.sera = { vittoria: pick(DIARIO_ESEMPIO.vittorie), blocco: pick(DIARIO_ESEMPIO.blocchi), shutdown: rnd() < 0.7 };
    g.mattina = rnd() < 0.8;
  }
  var viste: Record<string, boolean> = {}, settimane: Esempio['settimane'] = [];
  giorni.forEach(function (x) { viste[weekKey(x.k)] = true; });
  Object.keys(viste).sort().slice(0, -1).forEach(function (w) {
    if (rnd() < 0.8) settimane.push({ k: giorno(w), vittorie: pick(DIARIO_ESEMPIO.vittorie), blocchi: pick(DIARIO_ESEMPIO.blocchi) });
  });
  return { giorni: giorni, settimane: settimane, rnd: rnd };
}

export function seedDemo(): boolean {
  if (!reset()) return false;
  /* `load()` e non `state`: dicono la stessa cosa — `reset()` ha appena
     riempito lo stato — ma `state` è «forse niente» per tutta la vita del
     modulo, e leggerlo qui costringeva a quarantasei controlli inutili in
     una funzione che sa benissimo di avere uno stato in mano. */
  var s = load();
  /* i dati di esempio non sono un azzeramento dichiarato: hanno una storia
     di otto settimane, e il taglio messo da `reset()` li porterebbe via tutti
     alla prima fusione (sono più vecchi dell'istante in cui li si carica) */
  s.azzerato = 0;
  var oggi = todayKey();
  var G = generaEsempio(oggi), rnd = G.rnd;
  var giorni = G.giorni.map(function (g) { return g.k; });

  s.onboarded = true;
  s.demo = true;
  s.profilo.nome = 'Raffaele';
  s.profilo.visione = 'Costruire cose che contano, imparare più veloce di chiunque, restare curioso e in salute.';

  G.giorni.forEach(function (g, idx) {
    var k = g.k;
    if (g.saltato) return;
    g.azioni.forEach(function (x, i) {
      /* `ora`, `durata`, `passoDi` da spenti valgono `null`: un'azione
         d'esempio ha la stessa forma di una vera */
      var a: Azione = { id: uid() + idx + '' + i, areaId: x.areaId, testo: x.testo, ifThen: '', mit: i === 0, done: x.fatta, data: k,
        doneAt: null, creata: parseKey(k).getTime() + 8 * 3600000, ora: null, durata: null, passoDi: null };
      if (a.done) {
        a.doneAt = parseKey(k).getTime() + (10 + i * 3) * 3600000;
        punti(k, a.mit ? XP_EVENTI.mit : XP_EVENTI.azione);
      }
      s.azioni.push(a);
    });
    g.checkins.forEach(function (c) {
      s.checkins.push({ data: k, ts: parseKey(k).getTime() + c.ora * 3600000, energia: c.energia, focus: c.focus, umore: c.umore, contesto: '' });
      punti(k, XP_EVENTI.checkin);
    });
    if (g.voti) s.valutazioni[k] = g.voti;
    if (g.minuti) s.minuti[k] = g.minuti;
    if (g.sera) {
      s.reviewSera[k] = { vittoria: g.sera.vittoria, blocco: g.sera.blocco, shutdown: g.sera.shutdown, ts: parseKey(k).getTime() + 21 * 3600000 };
      punti(k, XP_EVENTI.reviewSera);
    }
    if (g.mattina) {
      s.pianoMattina[k] = { compilato: true, intenzione: DIARIO_ESEMPIO.intenzione, ts: parseKey(k).getTime() + 8 * 3600000 };
      punti(k, XP_EVENTI.pianoMattina);
    }
  });
  function punti(k: Giorno, n: number) { s.xp += n; s.xpPerGiorno[k] = (s.xpPerGiorno[k] || 0) + n; }

  /* review settimanali sulle settimane concluse */
  G.settimane.forEach(function (w) {
    s.reviewSettimana[w.k] = { vittorie: w.vittorie, blocchi: w.blocchi, imparato: DIARIO_ESEMPIO.imparato, prossima: DIARIO_ESEMPIO.prossima, ts: parseKey(w.k).getTime() };
    punti(w.k, XP_EVENTI.reviewSettimana);
  });

  /* inbox */
  ESEMPI.inbox.forEach(function (t, i) {
    s.inbox.push({ id: uid() + 'ib' + i, testo: t, creata: Date.now() - i * 7200000 });
  });

  /* backlog demo: attività "da fare" senza data, divise per area */
  ESEMPI.backlog.forEach(function (b, i) {
    s.backlog.push({ id: uid() + 'bk' + i, testo: b[1], areaId: b[0], creata: Date.now() - i * 3600000 });
  });
  /* una scadenza d'esempio: "trovare lavoro" entro ~3 settimane */
  var conScad = s.backlog.find(function (b) { return b.areaId === 'lavoro'; });
  if (conScad) conScad.scadenza = addDays(oggi, 20);

  /* due progetti d'esempio scomposti in passi */
  var pAgora = s.backlog.find(function (b) { return /Agorà/.test(b.testo); });
  if (pAgora) pAgora.steps = [
    { id: uid() + 's1', testo: 'Definire 5 temi ricorrenti', done: true },
    { id: uid() + 's2', testo: 'Scrivere le frasi iniziali dei primi 10', done: false },
    { id: uid() + 's3', testo: 'Bozza completa 1–10', done: false },
    { id: uid() + 's4', testo: 'Bozza completa 11–30', done: false }
  ];
  var pCorsi = s.backlog.find(function (b) { return /corsi di ing/i.test(b.testo); });
  if (pCorsi) pCorsi.steps = [
    { id: uid() + 'c1', testo: 'Elenco lezioni arretrate', done: true },
    { id: uid() + 'c2', testo: 'Recuperare modulo 1', done: false },
    { id: uid() + 'c3', testo: 'Recuperare modulo 2', done: false }
  ];

  /* abitudini demo con storico per le serie */
  ESEMPI.abitudini.forEach(function (h, i) {
    var fatti: Record<string, boolean> = {};
    var quandoVale = h[2];
    for (var d = 1; d <= 12; d++) {
      var k = addDays(oggi, -d);
      if ((quandoVale.length === 0 || quandoVale.indexOf(parseKey(k).getDay() as GiornoSettimana) >= 0) && rnd() < 0.8) fatti[k] = true;
    }
    /* i dati di esempio hanno una storia: l'abitudine "esiste" da 20 giorni */
    s.abitudini.push({ id: uid() + 'ab' + i, testo: h[1], areaId: h[0], giorni: quandoVale, creata: Date.now(),
      fatti: fatti, ora: null, durata: null, da: addDays(oggi, -20), a: null, salti: {} });
  });

  /* orari d'esempio per la giornata di oggi, così la timeline "La giornata"
     si vede subito piena */
  var ogAz = s.azioni.filter(function (a) { return a.data === oggi; });
  var az0 = ogAz[0], az1 = ogAz[1];
  if (az0) { az0.ora = ora('09:30'); az0.durata = 90; }
  if (az1) { az1.ora = ora('15:00'); az1.durata = 60; }
  s.abitudini.forEach(function (h) {
    if (/camminata|movimento/i.test(h.testo)) { h.ora = ora('18:00'); h.durata = 45; }
    else if (/leggere/i.test(h.testo)) { h.ora = ora('22:00'); h.durata = 30; }
  });

  /* esperimento demo: sport al mattino → focus */
  s.esperimenti.push({
    id: uid() + 'exp1',
    nome: DIARIO_ESEMPIO.esperimenti[0],
    intervento: 'Allenamento o camminata veloce prima delle 10:00, poi sessione di lavoro.',
    metrica: 'focus',
    areaId: null,
    /* `presa` e non un punto interrogativo: `lastNDays(56)` torna
       cinquantasei giorni, questi indici ci sono. Se un giorno non ci
       fossero, meglio saperlo subito che avere una demo con date vuote. */
    inizioBaseline: presa(giorni[14]),
    inizioIntervento: presa(giorni[28]),
    fine: presa(giorni[52]),
    stato: 'concluso',
    /* `lezioneId` mancava: `creaEsperimento` lo scrive sempre, qui no. Da
       spento e' `null` in tutt'e due i casi. */
    lezioneId: null
  });
  s.esperimenti.push({
    id: uid() + 'exp2',
    nome: DIARIO_ESEMPIO.esperimenti[1],
    intervento: 'Telefono in un’altra stanza durante le sessioni di studio del pomeriggio.',
    metrica: 'minuti',
    areaId: 'studio',
    inizioBaseline: presa(giorni[42]),
    inizioIntervento: presa(giorni[49]),
    fine: null,
    stato: 'attivo',
    lezioneId: null
  });

  /* quello che ha capito su di sé senza esperimento: mescolate le tre
     forze, e una col verso girato — perché succede davvero che una cosa
     smetta di funzionare */
  ESEMPI.lezioni.forEach(function (r, i) {
    s.lezioni.push({
      id: uid() + 'lez' + i,
      testo: r[0], verso: r[1], forza: r[2], areaId: r[3], espId: null,
      creata: parseKey(presa(giorni[20 + i * 3])).getTime(),
      aggiornata: parseKey(presa(giorni[30 + i * 2])).getTime()
    });
  });

  /* I DATI DI ESEMPIO ARRIVANO CON LA GIORNATA GIÀ RACCONTATA: chiedere
     «com'è andata la notte» sopra una storia inventata non ha senso, e
     soprattutto rende prevedibile l'app per le prove, che partono tutte da
     qui. Domani le domande tornano. */
  var oggiRitmo = s.ritmoGiorno[oggi] || (s.ritmoGiorno[oggi] = {});
  oggiRitmo.chiestoNotte = true;
  oggiRitmo.chiestoGiorno = true;

  s.registro = []; buttaDiario(); // la demo parte con un diario-registro pulito
  s.esempio = improntaEsempio(s);
  save();
  return true;
}

/* ==================================================================
   I DATI DI ESEMPIO NON SONO LA TUA VITA
   ==================================================================
   Si caricano per provare l'app, e prima o poi si collega l'account vero.
   Erano due guai: l'esempio finiva nel cloud mescolato ai dati veri (e da
   lì su tutti i dispositivi), e per toglierlo si usava «Azzera tutto», il
   cui taglio, alla prima sincronizzazione, cancellava anche i dati veri del
   telefono. Adesso l'esempio porta un'impronta: cosa ha scritto e com'era.
   Con quella si toglie preciso, solo quello, e non esce mai di qui. */
const MAPPE_ESEMPIO = ['valutazioni', 'minuti', 'xpPerGiorno', 'pianoMattina', 'reviewSera', 'reviewSettimana', 'ritmoGiorno'] as const;
const ELENCHI_ESEMPIO = ['azioni', 'inbox', 'backlog', 'abitudini', 'checkins', 'esperimenti', 'lezioni'] as const;
export function firma(v: unknown): number {
  var t = JSON.stringify(v) || '', h = 5381;
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h;
}
function idDi(r: unknown): string {
  var m = r as { id?: string; ts?: number };
  return m && (m.id || (m.ts != null ? 'ts' + m.ts : '')) || '';
}
function improntaEsempio(st: Stato): ImprontaEsempio {
  var imp: ImprontaEsempio = { ids: {}, giorni: {} };
  var grezzo = st as unknown as Record<string, unknown>;
  ELENCHI_ESEMPIO.forEach(function (k) {
    var l = grezzo[k];
    imp.ids[k] = Array.isArray(l) ? l.map(idDi).filter(Boolean) : [];
  });
  MAPPE_ESEMPIO.forEach(function (k) {
    var m = grezzo[k], f: Record<string, number> = {};
    if (eMappa(m)) Object.keys(m).forEach(function (g) { f[g] = firma((m as Record<string, unknown>)[g]); });
    imp.giorni[k] = f;
  });
  return imp;
}
/* toglie da `st` quello che è d'esempio. Con l'impronta, solo quello che
   l'esempio ha scritto e nessuno ha più toccato; con `cerca` anche quello
   finito fra i dati veri prima che ci fosse l'impronta, ma solo dove c'è
   la prova (`trovaEsempio`). Torna quante cose ha tolto. */
export function togliEsempioDa(st: Stato, cerca?: boolean): number {
  var tolte = 0;
  var grezzo = st as unknown as Record<string, unknown>;
  var imp = st.esempio || null;
  /* prima di togliere le righe: sono loro a dire quando è stato caricato */
  var trovato = cerca ? trovaEsempio(st) : null;
  ELENCHI_ESEMPIO.forEach(function (k) {
    var l = grezzo[k];
    if (!Array.isArray(l)) return;
    var ids: Record<string, 1> = {};
    ((imp && imp.ids[k]) || []).forEach(function (i) { ids[i] = 1; });
    var resta = l.filter(function (r: unknown) {
      var via = !!ids[idDi(r)] || (!!cerca && posizioneEsempio(r) !== null);
      /* un'abitudine dell'esempio che poi hai usato davvero è diventata
         tua: resta, senza le spunte inventate di prima del caricamento */
      if (via && cerca && k === 'abitudini') {
        var h = r as Abitudine, dal = natoIl(r), segnati = Object.keys(h.fatti || {});
        if (dal && segnati.some(function (g) { return g >= dal; })) {
          var finti = segnati.filter(function (g) { return g < dal; });
          finti.forEach(function (g) { delete h.fatti[g as Giorno]; });
          tolte += finti.length; via = false;
        }
      }
      if (via) tolte++;
      return !via;
    });
    grezzo[k] = resta;
  });
  if (imp) {
    var giorniImp = imp.giorni;
    MAPPE_ESEMPIO.forEach(function (k) {
      var m = grezzo[k], f = giorniImp[k] || {};
      if (!eMappa(m)) return;
      Object.keys(f).forEach(function (g) {
        if (g in (m as Record<string, unknown>) && firma((m as Record<string, unknown>)[g]) === f[g]) {
          delete (m as Record<string, unknown>)[g]; tolte++;
        }
      });
    });
  }
  if (trovato) tolte += togliDiarioEsempio(st, trovato);
  /* i punti si ricavano dai conti: un giorno d'esempio tolto da
     `xpPerGiorno` se ne va anche da lì, se no tornerebbe al primo calcolo */
  if (eMappa(st.xpConti)) {
    var conti = st.xpConti, perGiorno = st.xpPerGiorno || {};
    Object.keys(conti).forEach(function (g) { if (g !== '_' && !(g in perGiorno)) delete conti[g]; });
    ricalcolaXp(st);
  }
  if (imp || cerca) {
    if (st.profilo.visione === PROFILO_ESEMPIO.visione) st.profilo.visione = '';
  }
  st.demo = false;
  st.esempio = null;
  return tolte;
}
/* L'ESEMPIO FINITO FRA I DATI VERI, CON LA PROVA. Prima bastava lo stesso
   testo: si portava via cose vere («Mettere su Vinted i pantaloni») e
   lasciava lì quelle inventate appena un testo dell'esempio cambiava.

   UNA RIGA è d'esempio se il suo id ha la forma che dà solo `seedDemo` — un
   `uid()` con dietro la posizione, quindi più lungo di qualunque id vero —
   E il testo è proprio quello di quella posizione. La posizione non dipende
   dal giorno del caricamento. */
const LUNGO_UID = 16;
const uguale = function (scritto: unknown, atteso: string): boolean {
  return scritto === atteso || (TESTI_DI_PRIMA[atteso] || []).indexOf(String(scritto)) >= 0;
};
let codeEsempio: Record<string, string> | null = null;
function posizioneEsempio(riga: unknown): number | null {
  var x = riga as { id?: string; testo?: string; nome?: string };
  var id = x && typeof x.id === 'string' ? x.id : '';
  if (id.length <= LUNGO_UID || id.slice(0, 2) !== 'id') return null;
  if (!codeEsempio) {
    var code: Record<string, string> = {};
    generaEsempio(giorno('2026-07-19')).giorni.forEach(function (g, idx) { g.azioni.forEach(function (a, i) { code[idx + '' + i] = a.testo; }); });
    ESEMPI.inbox.forEach(function (t, i) { code['ib' + i] = t; });
    ESEMPI.backlog.forEach(function (b, i) { code['bk' + i] = b[1]; });
    ESEMPI.abitudini.forEach(function (h, i) { code['ab' + i] = h[1]; });
    ESEMPI.lezioni.forEach(function (l, i) { code['lez' + i] = l[0]; });
    DIARIO_ESEMPIO.esperimenti.forEach(function (n, i) { code['exp' + (i + 1)] = n; });
    codeEsempio = code;
  }
  var testo = x.testo !== undefined ? x.testo : x.nome;
  for (var n = 2; n <= 4; n++) {
    var coda = id.slice(-n), atteso = codeEsempio[coda];
    if (atteso !== undefined && id.length - n > LUNGO_UID - 4 && uguale(testo, atteso)) return /^\d+$/.test(coda) ? +coda.slice(0, -1) : -1;
  }
  return null;
}
const stesso = function (a: unknown, b: Record<string, number> | null): boolean {
  if (!eMappa(a) || !b) return false;
  var ka = Object.keys(a), kb = Object.keys(b);
  return ka.length > 0 && ka.length === kb.length && kb.every(function (k) { return (a as Record<string, unknown>)[k] === b[k]; });
};
const seraUguale = function (v: unknown, g: GiornoEsempio): boolean {
  var x = v as { vittoria?: string; blocco?: string } | undefined;
  return !!x && !!g.sera && uguale(x.vittoria, g.sera.vittoria) && uguale(x.blocco, g.sera.blocco);
};
/* un giorno combacia se combaciano TUTTI E DUE, voti e minuti */
function giornoUguale(st: Stato, g: GiornoEsempio): boolean {
  return stesso((st.valutazioni || {})[g.k], g.voti) && stesso((st.minuti || {})[g.k], g.minuti);
}
/* un id comincia con l'istante in cui la riga è nata */
function natoIl(r: unknown): Giorno | '' {
  var t = parseInt(String((r as { id?: string }).id || '').slice(2, 10), 36);
  return t > 0 && t < 8e12 ? dayKey(new Date(t)) : '';
}
/* QUANDO È STATO CARICATO (anche più volte): lo dicono gli id delle righe,
   che cominciano con l'istante in cui sono nate, e lo conferma almeno un
   giorno identico. Senza righe si prova ogni giorno possibile, e servono
   tre giorni identici. */
function trovaEsempio(st: Stato): Esempio[] {
  var visti: Record<string, 1> = {}, trovati: Esempio[] = [];
  function prova(t: Giorno, servono: number) {
    if (visti[t]) return;
    var e = generaEsempio(t), n = 0;
    e.giorni.forEach(function (g) { if (giornoUguale(st, g) || (servono === 1 && seraUguale((st.reviewSera || {})[g.k], g))) n++; });
    if (n >= servono) { visti[t] = 1; trovati.push(e); }
  }
  ELENCHI_ESEMPIO.forEach(function (campo) {
    ((st as unknown as Record<string, unknown[]>)[campo] || []).forEach(function (r) {
      var pos = posizioneEsempio(r);
      if (pos === null) return;
      var nata = natoIl(r);
      if (nata) [0, -1, 1].forEach(function (d) { prova(addDays(nata as Giorno, d), 1); });
    });
  });
  var tondi = Object.keys(st.minuti || {}).filter(function (g) {
    var m = (st.minuti as Record<string, Record<string, number>>)[g] || {}, k = Object.keys(m);
    return k.length > 0 && k.length <= 3 && k.every(function (a) { return (m[a] as number) > 0 && (m[a] as number) % 25 === 0; });
  }).sort();
  if (tondi.length >= 3) {
    var ultimo = addDays(giorno(presa(tondi[tondi.length - 1])), GIORNI_ESEMPIO), t = giorno(presa(tondi[0]));
    for (var n = 0; n < 1000 && t <= ultimo; n++) { prova(t, 3); t = addDays(t, 1); }
  }
  return trovati;
}
/* IL DIARIO E I NUMERI di quei giorni: si toglie solo quello che è ancora
   uguale alla ricostruzione. Un voto cambiato a mano, una sera riscritta,
   un check-in vero restano; i punti di un giorno se ne vanno solo se in
   quel giorno non è rimasto niente di tuo. Ogni cosa tolta lascia la sua
   lapide, così un altro dispositivo non la rimette. */
function togliDiarioEsempio(st: Stato, trovati: Esempio[]): number {
  var tolte = 0, ora = Date.now();
  var lapidi = st.cancellati || (st.cancellati = []);
  var mappe = st as unknown as Record<string, Record<string, unknown>>;
  function via(campo: string, g: string) {
    var m = mappe[campo];
    if (!eMappa(m) || !(g in m)) return;
    var val = m[g];
    delete m[g];
    /* il diario ha la sua ora; i numeri (voti, minuti, punti) no: per quelli
       si toglie solo quel valore, e uno nuovo dello stesso giorno resta */
    var l: Lapide = { k: campo, chiave: g, ts: ora, vivo: false };
    if (!eMappa(val) || !momentoRiga(val, 0)) l.firma = firma(val);
    lapidi.push(l);
    tolte++;
  }
  trovati.forEach(function (e) {
    e.giorni.forEach(function (g) {
      var k = g.k, sera = (st.reviewSera || {})[k], mattina = (st.pianoMattina || {})[k];
      var prova = giornoUguale(st, g) || seraUguale(sera, g);
      if (g.mattina && mattina && uguale(mattina.intenzione, DIARIO_ESEMPIO.intenzione)) { via('pianoMattina', k); prova = true; }
      if (seraUguale(sera, g)) via('reviewSera', k);
      var prima = (st.checkins || []).length;
      st.checkins = (st.checkins || []).filter(function (c) {
        return !(c && c.data === k && !c.contesto && g.checkins.some(function (x) {
          return c.ts === parseKey(k).getTime() + x.ora * 3600000 && c.energia === x.energia && c.focus === x.focus && c.umore === x.umore;
        }));
      });
      if (st.checkins.length < prima) { tolte += prima - st.checkins.length; prova = true; }
      if (!prova) return;
      if (stesso((st.valutazioni || {})[k], g.voti)) via('valutazioni', k);
      if (stesso((st.minuti || {})[k], g.minuti)) via('minuti', k);
      var tuo = ['valutazioni', 'minuti', 'reviewSera', 'pianoMattina'].some(function (c) { return !!(mappe[c] || {})[k]; }) ||
        (st.azioni || []).some(function (a) { return a && a.data === k; }) || (st.checkins || []).some(function (c) { return c && c.data === k; }) ||
        (st.abitudini || []).some(function (h) { return h && h.fatti && h.fatti[k]; });
      var xp = (st.xpPerGiorno || {})[k];
      if (tuo || typeof xp !== 'number') return;
      st.xp = Math.max(0, (st.xp || 0) - xp);
      via('xpPerGiorno', k);
    });
    e.settimane.forEach(function (w) {
      var v = (st.reviewSettimana || {})[w.k];
      if (v && uguale(v.vittorie, w.vittorie) && uguale(v.blocchi, w.blocchi) && uguale(v.imparato, DIARIO_ESEMPIO.imparato) && uguale(v.prossima, DIARIO_ESEMPIO.prossima)) via('reviewSettimana', w.k);
    });
  });
  return tolte;
}
/* CHE COSA SI TOGLIEREBBE, riga per riga: si guarda PRIMA, e quello che
   non c'è resta dov'è. Non è un secondo elenco fatto a parte: è
   la differenza fra adesso e dopo, quindi non può dire una cosa e farne
   un'altra. */
export function contaEsempio(): number { return togliEsempioDa(JSON.parse(JSON.stringify(load())) as Stato, true); }
export function descriviEsempio(): RigheEsempio {
  var st = load(), copia = JSON.parse(JSON.stringify(st)) as Stato;
  var caricato = trovaEsempio(copia).map(function (e) { return presa(e.giorni[GIORNI_ESEMPIO - 1]).k; });
  var n = togliEsempioDa(copia, true), per: Record<string, GruppoEsempio> = {};
  function in_(chiave: string, g: Giorno | null, titolo: string): RigaEsempio[] {
    return (per[chiave] || (per[chiave] = { chiave: chiave, giorno: g, titolo: titolo, righe: [] })).righe;
  }
  var prima = st as unknown as Record<string, Record<string, unknown>>, dopo = copia as unknown as Record<string, Record<string, unknown>>;
  function tolti(campo: string, f: (g: string, v: Record<string, unknown>) => void) {
    Object.keys(prima[campo] || {}).forEach(function (g) { if (!(g in (dopo[campo] || {}))) f(g, (prima[campo] || {})[g] as Record<string, unknown>); });
  }
  ELENCHI_ESEMPIO.forEach(function (campo) {
    var resta: Record<string, 1> = {};
    ((copia as unknown as Record<string, unknown[]>)[campo] || []).forEach(function (r) { resta[idDi(r)] = 1; });
    ((st as unknown as Record<string, unknown[]>)[campo] || []).forEach(function (r) {
      if (resta[idDi(r)]) {
        if (campo !== 'abitudini') return;
        var ora = copia.abitudini.find(function (y) { return y.id === idDi(r); });
        var meno = Object.keys((r as Abitudine).fatti || {}).length - Object.keys((ora && ora.fatti) || {}).length;
        if (meno > 0) in_(idDi(r), null, 'Abitudini').push({ testo: (r as Abitudine).testo, valore: meno + ' giorni inventati, l’abitudine resta' });
        return;
      }
      var x = r as { testo?: string; nome?: string; data?: Giorno; done?: boolean; ts?: number; energia?: number; focus?: number; umore?: number };
      var righe = in_(chiaveEsempio(r), x.data || null, x.data ? '' : NOMI_ESEMPIO[campo] || '');
      if (campo === 'checkins') righe.push({ testo: 'Check-in', valore: 'energia ' + x.energia + ', concentrazione ' + x.focus + ', umore ' + x.umore });
      else righe.push({ testo: x.testo || x.nome || '', valore: campo === 'azioni' ? (x.done ? 'fatta' : 'non fatta') : '' });
    });
  });
  var aree: Record<string, Record<string, string[]>> = {};
  function area(g: string, id: string) { var d = aree[g] || (aree[g] = {}); return d[id] || (d[id] = []); }
  tolti('minuti', function (g, v) { Object.keys(v).forEach(function (a) { area(g, a).push(v[a] + ' minuti'); }); });
  tolti('valutazioni', function (g, v) { Object.keys(v).forEach(function (a) { area(g, a).push('voto ' + v[a] + ' su 5'); }); });
  Object.keys(aree).forEach(function (g) {
    Object.keys(aree[g] || {}).forEach(function (id) {
      var a = st.aree.find(function (y) { return y.id === id; });
      in_(g, giorno(g), '').push({ testo: a ? a.nome : id, valore: ((aree[g] || {})[id] || []).join(' · ') });
    });
  });
  tolti('pianoMattina', function (g, v) { in_(g, giorno(g), '').push({ testo: 'Piano del giorno', valore: String(v['intenzione'] || ''), lungo: true }); });
  tolti('reviewSera', function (g, v) { in_(g, giorno(g), '').push({ testo: 'Fine giornata, cosa è andato bene', valore: String(v['vittoria'] || ''), lungo: true }, { testo: 'Fine giornata, ostacoli', valore: String(v['blocco'] || ''), lungo: true }); });
  tolti('reviewSettimana', function (g, v) {
    in_('settimana:' + g, giorno(g), 'Settimana del ' + fmtShort(giorno(g))).push({ testo: 'Cosa ha funzionato', valore: String(v['vittorie'] || ''), lungo: true }, { testo: 'Ostacoli', valore: String(v['blocchi'] || ''), lungo: true }, { testo: 'Cosa hai imparato', valore: String(v['imparato'] || ''), lungo: true });
  });
  var gruppi = Object.keys(per).map(function (k) { return per[k] as GruppoEsempio; }).sort(function (a, b) {
    return (a.giorno ? 0 : 1) - (b.giorno ? 0 : 1) || (a.giorno || a.titolo).localeCompare(b.giorno || b.titolo) || a.chiave.localeCompare(b.chiave);
  });
  return { n: n, caricato: caricato, gruppi: gruppi };
}
/* dove sta una cosa nell'elenco: nel suo giorno, o se non ce l'ha da sola */
function chiaveEsempio(r: unknown): string { return String((r as { data?: string }).data || idDi(r)); }
const NOMI_ESEMPIO: Record<string, string> = { azioni: 'Attività', inbox: 'Note', backlog: 'Da fare', abitudini: 'Abitudini', checkins: 'Check-in', esperimenti: 'Esperimenti', lezioni: 'Scoperte' };
/* il tasto «Togli i dati di esempio» */
export function togliEsempio(): number {
  /* -1: fermata, non c'è spazio per la copia (vedi `copiaPrima`) */
  if (!copiaPrima('prima-di-togliere-i-dati-di-esempio')) return -1;
  var n = togliEsempioDa(load(), true);
  registra('dati', TOLTO_ESEMPIO + ' (' + n + ')', true);
  mettiSenzaArchivio(senzaArchivio + 1); try { save(); } finally { mettiSenzaArchivio(senzaArchivio - 1); }
  return n;
}
