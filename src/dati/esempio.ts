/* I TESTI DEI DATI DI ESEMPIO, nell'ordine in cui li usa `seedDemo`. Il
   generatore è a seme fisso, quindi la POSIZIONE conta: dice quale testo sta
   in quale giorno, ed è con quella che si riconosce l'esempio finito fra i
   dati veri (`trovaEsempio` in dati.ts). Il testo da solo non prova niente:
   qualcuno di questi è una cosa che si può scrivere davvero.
   SE CAMBI UN TESTO, metti quello di prima in TESTI_DI_PRIMA: c'è chi ha
   ancora l'esempio con quello. */
import type { GiornoSettimana, Verso } from '../tipi/stato';

export const ESEMPI = {
  azioni: {
    studio:       ['Capitolo di Analisi II + 10 esercizi', 'Ripasso attivo con flashcard (30 min)', 'Preparare domande per il ricevimento', 'Sessione deep work biblioteca (90′)'],
    salute:       ['Allenamento forza — gambe', 'Corsa 5 km zona 2', 'Prep pasti per 3 giorni', 'In letto entro le 23:30'],
    relazioni:    ['Chiamare i nonni', 'Organizzare cena con il gruppo', 'Rispondere a Marco con proposta concreta'],
    finanze:      ['Registrare spese settimana', 'Spostare 10% su conto risparmio', 'Confrontare piani telefonici'],
    associazioni: ['Agenda per il direttivo', 'Onboarding dei due nuovi membri', 'Draft sponsorship per l’evento'],
    founder:      ['Intervistare 2 utenti target', 'Spedire la landing v2', 'Scrivere il changelog e postarlo', 'Fix onboarding: primo utente in <60s'],
    lavoro:       ['Chiudere il report per il cliente', 'Preparare demo di venerdì', 'Inbox a zero + piani per domani'],
    altro:        ['Provare la lezione di arrampicata', 'Leggere 20 pagine del saggio nuovo']
  } as Record<string, string[]>,
  inbox: [
    'Idea: bot che trasforma i vocali in task',
    'Chiedere a Sara del bando Erasmus+ startup',
    'Guardare paper su spaced repetition e sonno',
    'Regalo per il compleanno di mamma (tra 3 settimane!)',
    'Provare a studiare al parco invece che in camera',
    'Domanda: il progetto X vale ancora la mia energia?'
  ],
  backlog: [
    ['studio', 'Recuperare i corsi di ingegneria gestionale'],
    ['studio', 'Studiare le risposte per l’OFA di inglese'],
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
    ['salute', 'Camminata / movimento', [1, 2, 3, 4, 5]]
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
  'Fare sport al mattino aumenta il mio focus?': ['Sport al mattino → più focus?']
};
export const PROFILO_ESEMPIO = {"nome": "Raffaele", "visione": "Costruire cose che contano, imparare più veloce di chiunque, restare curioso e in salute."} as const;

/* il diario dell'esempio: le stesse frasi, ripescate a caso ogni giorno */
export const DIARIO_ESEMPIO = {
  vittorie: [
    'Finita la sessione da 90 minuti senza telefono',
    'Prima call utente andata benissimo',
    'Allenamento fatto anche se non ne avevo voglia',
    'Detto di no a una cosa che non era mia',
    'Studiato prima di aprire i social'
  ],
  blocchi: [
    'Pomeriggio perso tra notifiche e tab aperte',
    'Iniziato tardi: colazione infinita',
    'Troppe cose in lista, paralisi da scelta',
    'Riunione associazione sforata di un’ora'
  ],
  intenzione: 'Alle 9:00, appena mi siedo alla scrivania, inizio dall’attività più importante senza aprire le chat.',
  imparato: 'Quando studio fuori casa rendo di più: cambiare ambiente mi aiuta a concentrarmi.',
  prossima: 'Dedicare la prima ora del mattino allo studio, almeno 5 giorni su 7.',
  esperimenti: ['Fare sport al mattino aumenta il mio focus?', 'Telefono fuori stanza mentre studio']
} as const;
