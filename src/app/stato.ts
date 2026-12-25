/* LO STATO DI VISTA: che cosa si sta guardando (non i dati), e i suoi tipi. */
import { LM } from '../dati/dati';
import type { GiornoDiDiario } from '../dati/dati';
import type { NomeFoglio, PropDiFoglio } from '../fogli/porte';
import type { Giorno, Lezione, Mancata, Ora, PassoDi, Pasto } from '../tipi/stato';

/* ============================================================
   I TIPI DEL GUSCIO

   Non stanno in `tipi/stato.ts` perché non sono dati: nessuno di questi
   finisce in localStorage o nel cloud. Sono le forme che i pezzi di questo
   file si passano fra loro — la scena di «Adesso», un nodo della griglia
   della giornata, il piano di un ridisegno — e per tutta la vita del file
   erano oggetti letterali costruiti in un punto e letti in un altro, con i
   campi facoltativi che comparivano in un ramo su tre.
   ============================================================ */

/* IL REGISTRO DEGLI SCHERMI, tipato. `disegna` prende il contenitore invece
   di andarselo a cercare: prima ognuna delle sette viste scriveva da sé in
   `$vista`, e questo è quello che rende possibile montarne una dentro a un
   nodo qualunque — che è esattamente cosa fa una radice di React. */
export type DisegnaSchermo = (dove: HTMLElement) => void;
/* chi disegna dentro a un pannello: il contenitore, e le proprietà che
   QUEL pannello vuole — la tabella sta in `fogli/porte.ts` */
export type MontaFoglio<K extends NomeFoglio> = (dove: HTMLElement, props: PropDiFoglio[K]) => void;

/* LA SCENA DI «ADESSO»: il dentro e le classi, senza toccare la pagina. */
/* LA FASCIA ESCE DALLA SCENA, e non è una preferenza di ordine.
   `position: fixed` si aggancia al viewport SOLO se nessun antenato ha una
   `transform` — e l'animazione di cambio schermata ne mette una proprio
   sulla scena (`.vista-enter > *`, e la scena è un figlio diretto di
   `#vista`). Per i novecento millisecondi dell'animazione la fascia si
   agganciava alla SCENA invece che allo schermo: compariva a metà pagina,
   sopra la coda, e poi scattava in fondo. Da fuori si vedeva un tremolio a
   ogni cambio di schermata.
   Quindi la scena restituisce due pezzi: il dentro, e la fascia. Chi
   disegna li mette uno accanto all'altro, non uno dentro l'altro. */
export interface Scena { dentro: string; classi: string; fascia: string }

/* ------------------------------------------------------- la giornata
   UN NODO della griglia: un pasto, un'abitudine o un'azione, con l'ora in
   minuti dalla mezzanotte (`min`) e quanto dura. `min` è `null` per le cose
   senza orario, che finiscono nel vassoio invece che sulla pista. */
export interface Nodo {
  tipo: 'pasto' | 'abitudine' | 'azione';
  min: number | null;
  ora: Ora | null;
  dur: number | null;
  id?: string;
  testo?: string;
  nome?: string;
  areaId?: string;
  pastoId?: string;
  icona?: string;
  fatto?: boolean | undefined;
  done?: boolean | undefined;
  mit?: boolean | undefined;
  streak?: number | undefined;
  mancata?: Mancata | null;
  /* UN'AZIONE PUÒ NASCERE DA UN PASSO DI UN PROGETTO, e il pannello della
     giornata lo legge per dire «il passo resta nel progetto» invece di
     «rimessa in Da fare». Non lo metteva `nodiGiorno`: lo cercava su un
     oggetto che non ce l'aveva, quindi quella frase non è mai comparsa. */
  passoDi?: PassoDi | null;
  /* VIENE DA UN CALENDARIO: la giornata ci mette accanto il segno della
     provenienza, perché spostarla qui la sposta anche là */
  esterno?: 'google' | 'microsoft' | undefined;
}

/* IL GIORNO INTERO, come lo legge la griglia. `wake` e `sleep` sono i due
   capi dell'asse; `sonno`/`sveglia` sono invece il RESOCONTO della notte
   passata, che è un'altra cosa — vedi il commento in `nodiGiorno`. */
export interface NodiDelGiorno {
  k: Giorno;
  isToday: boolean;
  /* DUE NUMERI, NON DUE «FORSE». Sono i due capi dell'asse, e la griglia ci
     fa i conti sopra in venti punti. Vengono da `minOf(r.sveglia)` e
     `minOf(r.sonnoRoutine)`: le ore di un ritmo ci sono sempre — le mette
     `RITMO_DEFAULT` e le difende `normalizza` — quindi il `null` che `minOf`
     sa restituire, qui non arriva. Detto una volta invece di venti. */
  wake: number;
  sleep: number;
  sveglia: Ora;
  sonno: Ora;
  sonnoRoutine: Ora;
  pasti: Pasto[];
  dalRegistro: boolean;
  placed: Nodo[];
  tray: Nodo[];
}

/* un nodo con la sua colonna, quando due cose si sovrappongono */
export interface Disposto {
  e: Nodo;
  start: number;
  end: number;
  col?: number;
  ncols?: number;
}

/* LE OPZIONI DELLA GRIGLIA, tutte quelle che il file legge davvero. Erano
   dieci campi facoltativi su un oggetto senza forma, e nessuna delle cinque
   chiamate ne passava lo stesso sottoinsieme: `mini` per la settimana,
   `rail: false` per la striscia, `nowMin` per il pop-up. Chi leggeva il
   codice doveva raccoglierli a mano dalle cinque chiamate. */
export interface OpzGriglia {
  pxh?: number | undefined;
  /* la versione piccola: settimana e mese. Niente etichette, blocchi bassi. */
  mini?: boolean;
  /* la colonna delle ore a sinistra: si spegne nella striscia */
  rail?: boolean;
  senzaEtichettaSonno?: boolean;
  /* «adesso» in minuti, per la riga rossa: nel pop-up si passa a mano */
  nowMin?: number | null;
  compact?: boolean;
  controls?: boolean;
  header?: boolean;
  interactive?: boolean;
  spuntabile?: boolean;
  taglia?: string;
  giorno?: Giorno | undefined;
}

export type Orizzonte = 'giorno' | 'settimana' | 'mese' | 'anno';

/* ------------------------------------------------------- i rituali */
export interface StatoRit { fatto: boolean; testo: string; dett?: string }

/* ------------------------------------------------------- il diario
   la forma la dichiara `dati/`, che è dove il diario si costruisce: qui si
   usa quella, invece di una copia che le somiglia */
export type GiornoDiario = GiornoDiDiario;

/* ------------------------------------------------------- Attività */
/* UNA VOCE DI «DA FARE» come la impagina questa schermata: l'attività e il
   perché sta dove sta (`i`, da `importanzaBacklog`). Il tipo si scrive qui e
   non nei dati perché è la forma che `backlogPerImportanza` restituisce, e
   `dati/` la deduce da sé: qui serve un nome per passarla a `gruppo`. */
export type VocePesata = ReturnType<typeof LM.backlogPerImportanza>['ora'][number];

export interface OpzRigaAtt {
  primo?: boolean;
  motivo?: string;
  da?: string;
  senzaArea?: boolean;
  compatta?: boolean;
}

/* ------------------------------------------------- l'esito di una prova */
export interface FaseProva { n: number; media: number | null; sd: number | null }
export interface EsitoProva {
  punti: { data: Giorno; valore: number | null; fase: 'A' | 'B' }[];
  baseline: FaseProva;
  intervento: FaseProva;
  effetto: number | null;
}


/* «PRECISO» O «CIRCA», e sono due: è quello che risponde
   `precisioneValida()` nei dati, e la stessa parola che finisce in
   `RegistroGiorno.prec`. */
export type Precisione = 'preciso' | 'circa';

/* ---------------------------------------------------- i promemoria
   le cinque voci hanno un nome, e sono cinque: la stessa cosa che dice
   `src/promemoria/promemoria.ts`, e per la stessa ragione */
export type VoceProm = 'mattina' | 'checkin' | 'mit' | 'sera' | 'abitudini';

/* COSA RISPONDE IL WORKER. Una forma sola per due porte — `/salute` e
   `/prova` — perché `spiegaProva` le legge insieme: la salute dice se il
   Worker ha le chiavi, la prova dice cosa ne ha fatto il servizio push, e
   la diagnosi utile nasce dal confronto fra le due. Tutto opzionale: sono
   campi che il Worker aggiunge quando li ha (vedi `server/postino/worker.js`).
   `stato` e `detto` sono il numero e il testo che ha risposto il servizio
   push; `dove` compare solo quando il Worker non è nemmeno arrivato a
   parlargli, e allora vale `'firma'`. */
export interface RispostaProva {
  ok?: boolean;
  vapid?: boolean;
  pubblica?: string;
  soggetto?: string;
  iscritti?: number;
  errore?: string;
  stato?: number;
  detto?: string;
  dove?: 'firma';
}

/* ============================================================
   LO STATO DI VISTA

   Nove cose che non sono né dati né DOM: quale linguetta è aperta, quale
   giorno si sta sfogliando, cosa c'è scritto nel modulo a metà. Non
   finiscono in localStorage e non passano dal cloud — ricaricando la pagina
   tornano così — ma devono sopravvivere a un ridisegno, perché la pagina si
   ridisegna da sé quando arriva la risposta dell'account o un aggiornamento
   dal cloud, e ritrovarsi riportati su un'altra sezione senza aver toccato
   niente è peggio del problema che quella sezione risolve.

   STANNO IN UN OGGETTO SOLO, e la ragione è il nuovo motore. Prima erano
   `var` dentro alla funzione che racchiudeva tutto, e i componenti React ci
   scrivevano dentro passando per `window.LM_APP`. In moduli ES un nome
   importato è di sola lettura: `import { schermo.sezPlancia }` non si può assegnare.
   Un campo di un oggetto esportato sì — `schermo.sezPlancia = 'diario'`
   funziona da qualunque modulo, ed è lo stesso oggetto per tutti. Così la
   scrittura da fuori resta possibile senza rimettere in piedi una finestra
   globale.
   ============================================================ */

/* la schermata Attività: quale linguetta, quale filtro, la ricerca, e quali
   dei due gruppi a scomparsa sono aperti. `attTabMostrata` non c'è più —
   serviva ad animare solo al cambio di linguetta, e la linguetta adesso la
   tiene il componente, che sa da sé quando cambia. */
export interface StatoAttivita {
  tab: 'sistemare' | 'dafare' | 'abitudini' | null;
  area: string;   /* 'tutte' | 'data' | 'progetti' | id di un'area */
  query: string;
  tutteAperte: boolean;
  parcheggioAperto: boolean;
  completateAperte: boolean;
}

/* IL MODULO DEL NUOVO ESPERIMENTO mentre è aperto, con quello che c'è
   scritto dentro. `lez` è la riga imparata da cui è partito, quando è
   partito da lì. Tutti stringhe perché vengono da campi di testo e tendine:
   diventano date e numeri solo quando si preme Avvia. */
export interface ModuloEsperimento {
  nome: string;
  int: string;
  area: string;
  metrica: string;
  durata: string;
  lez: string | null;
}

export interface StatoSchermo {
  att: StatoAttivita;
  /* «La giornata»: il giorno di riferimento, oggi finché non si sfoglia.
     Era `null` fino al primo disegno, e i venti punti che lo leggono
     dovevano difendersi da un caso che dura un istante e non si vede mai. */
  giornataAncora: Giorno;
  /* «La giornata»: su quale scala di tempo si guarda */
  giornataOrizzonte: Orizzonte;
  /* Panoramica e Scoperte: quale sezione si guarda */
  sezPlancia: string;
  sezScoperte: string;
  /* il Diario: da che giorno si guarda ('' = da oggi), che cosa si cerca, se si
     vede tutto o solo le cose importanti, quanti giorni alla volta */
  diario: { da: string; cerca: string; tutto: boolean; giorni: number };
  /* i grafici di Andamento: su quanti giorni, quanti periodi indietro, e se le
     attività non completate si vedono tutte */
  andamento: { periodo: number; indietro: number; mancateTutte: boolean };
  /* Rituali: quali blocchi sono aperti — ognuno per conto suo, aprirne uno
     non chiude gli altri — e quale aprire arrivandoci da un collegamento
     («vai alle abitudini» da Oggi), che si consuma al primo disegno. */
  ritualiAperti: Record<string, boolean> | null;
  sottoRituale: string | null;
  /* Scoperte → esperimenti: la riga imparata da provare al prossimo
     disegno, e il modulo aperto con quello che c'è scritto dentro */
  lezDaProvare: Lezione | null;
  formExp: ModuloEsperimento | null;
  /* la diagnostica: solo i problemi, o tutto */
  logSoloProblemi: boolean;
}

export const schermo: StatoSchermo = {
  att: { tab: null, area: 'tutte', query: '', tutteAperte: false, parcheggioAperto: false, completateAperte: false },
  giornataAncora: LM.todayKey(),
  giornataOrizzonte: 'giorno',
  sezPlancia: 'riepilogo',
  sezScoperte: 'registro',
  diario: { da: '', cerca: '', tutto: false, giorni: 21 },
  andamento: { periodo: 14, indietro: 0, mancateTutte: false },
  ritualiAperti: null,
  sottoRituale: null,
  lezDaProvare: null,
  formExp: null,
  logSoloProblemi: false
};
