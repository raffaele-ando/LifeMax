/* I QUATTRO GLOBALI CHE RESTANO, E PERCHÉ NON SONO UNA SVISTA.

   Qui c'erano dieci nomi: i pezzi che nel browser vivevano su `window`
   perché ci arrivavano da uno `<script>` — i disegni, la forma, i grafici,
   i promemoria, il laboratorio. Adesso quelli sono moduli e chi li vuole se
   li importa: sei righe sparite, e con loro la possibilità che qualcuno
   chiami `window.ICO(...)` su un niente.

   I QUATTRO CHE RESTANO SONO UN APPUNTAMENTO, non una comodità.

   `LM` sta qui perché `dati.ts` e `registro.ts` si cercano a vicenda:
   `dati.ts` scrive nel registro ogni volta che salva, e il registro legge lo
   stato per la fotografia dell'ambiente. Fra moduli sarebbe un giro chiuso
   di import; su `window` è un appuntamento che nessuno dei due deve
   conoscere in anticipo.

   I tre della nuvola — `LM_AUTH`, `LM_SYNC`, `LMCloud` — stanno qui per una
   ragione diversa e più forte: la nuvola SI CARICA A PARTE, con un
   `import()`, perché va a prendere l'SDK di Firebase dalla rete e l'app deve
   funzionare anche senza. Se `app/` la importasse per leggere chi è
   entrato, Vite la metterebbe nel pezzo principale — cioè esattamente quello
   che il caricamento a parte esiste per evitare. Chi c'è lo si chiede a
   `window`, e chi non c'è non risponde: è la stessa cosa detta dal
   `?` accanto ai tre nomi.  */
import type { ApiLM } from '../dati/dati';
import type { Registro, Riga as RigaRegistro } from '../registro/registro';
import type { StatoAuth, StatoSync, ApiCloud, DettaglioEsempio } from '../nuvola/nuvola';
import type { Promemoria } from '../promemoria/promemoria';
import type { CALENDARI } from '../calendari/sincronia';

declare global {
  interface Window {
    LM: ApiLM;
    LMLog?: Registro;
    LM_TEMPI?: () => string;
    /* la nuvola: `available: false` quando l'SDK non si carica, e da lì in
       poi l'app funziona lo stesso su questo dispositivo */
    LM_AUTH?: StatoAuth;
    LM_SYNC?: StatoSync;
    /* il cloud è fermo da un po': il testo da dire, o vuoto (nuvola.ts → SpiaCloud.tsx) */
    LM_SPIA?: string;
    LMCloud?: ApiCloud;
    /* «i dati di qui sono riconciliati col cloud?»: vero appena lo sono,
       falso se non succede entro `ms` (vedi `segnaAllineato` in nuvola.ts).
       Chi apre una domanda all'apertura aspetta questo, non i dati di ieri */
    LMAllineamento?: (ms: number) => Promise<boolean>;
    /* LA PORTA PER LE PROVE. La apre `main.tsx`, e il perché sta scritto
       là. Dentro a `src/` non la nomina nessuno: `prove/progetto/forme-ripetute.ts` lo
       controlla, perché una porta per le prove che l'app comincia a usare
       smette di essere una porta e diventa un globale. */
    __PROVE__?: { promemoria: Promemoria; calendari: typeof CALENDARI; annulla: { conAnnulla: (testo: string, icona: import('../grafica/icone').NomeSegno, fai: () => void) => void }; archivio: Pick<typeof import("../ponte/archivio"), "blocchi" | "festeggiato"> };
  }
}

/* ------------------------------------------------------ GLI EVENTI DI CASA

   Gli otto eventi che i pezzi dell'app si mandano fra loro. Dichiararli qui
   serve a una cosa sola, e vale la riga: in `addEventListener('lm:...',
   function (e) {...})` il tipo di `e` diventa quello giusto, quindi `e.detail`
   si legge senza scriverci sopra un `as`. Senza questa tabella ogni ascolto
   avrebbe un cast, e un cast è dove ci si sbaglia sul nome di un campo senza
   che nessuno lo dica.

   Metà non porta niente: sono avvisi che qualcosa è cambiato, e chi ascolta
   va a guardare da sé. Quelli con un carico ce l'hanno scritto qui. */
export type OrigineCambio = 'remoto' | 'altra-finestra' | 'ricarica';

declare global {
  interface WindowEventMap {
    /* è entrato o uscito qualcuno: `window.LM_AUTH` dice chi */
    'lm:auth': CustomEvent<void>;
    /* lo stato del salvataggio è cambiato */
    'lm:sync': CustomEvent<StatoSync>;
    /* è arrivato un aggiornamento da un altro dispositivo */
    'lm:remote': CustomEvent<void>;
    /* c'è un esempio qui e dei dati veri nell'account: chiedere prima di
       unire, e rispondere con `decidi` */
    'lm:esempio-nell-account': CustomEvent<number>;
    /* i calendari collegati hanno qualcosa di nuovo da mostrare: un giro
       partito o finito, un permesso da rinnovare (src/calendari/) */
    'lm:calendari': CustomEvent<void>;
    /* una riga nuova nel registro tecnico */
    'lm:log': CustomEvent<RigaRegistro>;
    /* Firebase ha chiuso la sessione da solo: il dispositivo è stato svuotato */
    'lm:sessione-finita': CustomEvent<void>;
    /* «Esci» senza rete: si è usciti, una modifica parte appena c'è rete */
    'lm:uscita-in-attesa': CustomEvent<void>;
    /* il cloud rifiuta da un pezzo, e serve che tu faccia qualcosa: detto una
       volta per sessione (vedi `problema` in nuvola.ts) */
    'lm:spia': CustomEvent;
    'lm:problema-cloud': CustomEvent<{ testo: string }>;
  }
  interface DocumentEventMap {
    /* i dati sono cambiati: chi disegna ridisegna. Il dettaglio dice da dove
       sono venuti quando non è un gesto fatto qui: 'remoto' (dal cloud,
       cioè da un altro dispositivo), 'altra-finestra' (un'altra scheda di
       questo stesso dispositivo), 'ricarica' (il dispositivo riletto). Chi
       festeggia guarda solo i cambi senza dettaglio: si festeggia quello
       che hai appena fatto TU, QUI. */
    'lm:change': CustomEvent<OrigineCambio | void>;
    /* il pannello che si apre da sotto si è chiuso */
    'lm:sheet-chiuso': CustomEvent<void>;
    /* localStorage ha detto no (spazio finito, o modalità privata) */
    'lm:errore-salvataggio': CustomEvent<void>;
    /* quello che c'era salvato non si legge: JSON rotto */
    'lm:dati-illeggibili': CustomEvent<void>;
    /* una copia di sicurezza non si è scritta (memoria piena): il motivo
       della copia (verifica 4, V4-02) */
    'lm:copia-non-scritta': CustomEvent<string>;
  }
}

/* LE VARIABILI DEL FOGLIO DI STILE dentro a `style={{ … }}`: React le accetta,
   ma i suoi tipi no. Qui si dice una volta che `--qualcosa` va bene. */
declare module 'react' {
  interface CSSProperties { [nome: `--${string}`]: string | number | undefined }
}
