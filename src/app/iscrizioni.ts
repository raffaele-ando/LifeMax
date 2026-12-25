/* CHI DISEGNA CHE COSA: schermate e pannelli si iscrivono qui. */
import type { NomeFoglio, PropDiFoglio } from '../fogli/porte';
import { apriSheet } from './fogli';
import type { Riapri } from './fogli';
import type { DisegnaSchermo, MontaFoglio } from './stato';

/* ============================================================
   IL REGISTRO DEGLI SCHERMI

   Qui c'era una catena di `if`: `render()` nominava una per una tutte e
   otto le viste. Sembra la cosa più semplice del mondo, e per due anni lo
   è stata. Poi ho misurato il grafo delle dipendenze di questo file e
   quella catena è saltata fuori come UNICA causa di una cosa grossa.

   Ogni vista, quando cambia qualcosa, chiama `render()`. E `render()`
   chiamava ogni vista. Due archi, e il grafo diventa un anello solo: da
   «Adesso» si arriva a «Attività» passando per `render`, quindi «Adesso»
   dipende da «Attività», quindi le due non si possono separare. E siccome
   vale per tutte, non se ne può separare nessuna. Misurato: la chiusura di
   ogni vista era di 444 KB, cioè tutto il file, e la parte «solo sua» era
   zero per tutte e sette.

   Tagliando quel solo arco — le viste si iscrivono, `render` le cerca —
   resta questo:

     tronco condiviso fra due o più viste   187 KB
     private di una vista sola              134 KB   ← si possono caricare a parte
     fuori da ogni vista (avvio, router)     65 KB

   Cioè da qui in poi il pacco SI PUÒ dividere per schermata. Il registro
   non fa niente di più di quella catena di `if`, e non è un'astrazione
   messa lì per bellezza: è l'unico modo di scriverla che non incolla ogni
   schermata a tutte le altre.
   ============================================================ */
export const SCHERMI: Record<string, DisegnaSchermo> = {};
export function registraSchermo(id: string, disegna: DisegnaSchermo): void { SCHERMI[id] = disegna; }

/* ---------------------------------------------------------- E I PANNELLI
   Lo stesso taglio, per la stessa ragione. Un pannello si apre da dentro a
   una schermata: `apriFoglio` sa aprire il foglio — la pila del ritorno, il
   gesto per chiuderlo, il titolo — e chi ci disegna dentro si iscrive qui.

   COS'È SPARITO DA QUESTO PUNTO, e perché.
   Qui c'erano `reactVoluto()`, `caricaIsola()`, `reactPer()`,
   `foglioReact()` e `cuci()`: l'interruttore delle «schermate nuove», il
   caricamento a richiesta dell'isola, e l'elenco di tutto quello che
   l'isola poteva chiamare, appeso a `window.LM_APP`.
   Servivano a far convivere due disegni della stessa schermata mentre si
   passava dall'uno all'altro, e a poter tornare indietro in due tocchi se
   qualcosa si rompeva sul telefono alle otto di mattina. Hanno fatto il
   loro lavoro: le sette schermate e i quindici pannelli sono passati uno
   per uno, ognuno con la sua prova, e il codice di prima non c'è più —
   quindi non c'è più nessun posto a cui tornare, e un interruttore che
   porta a un posto che non esiste è peggio che non averlo.
   `window.LM_APP` è sparito per una ragione più semplice: adesso questi
   sono moduli, e quello che una schermata vuole se lo importa. Un elenco
   scritto a mano di cosa è lecito chiamare era il modo di avere un confine
   senza avere i moduli.  */
/* I quindici disegnano cose diverse e vogliono proprietà diverse, quindi
   messi insieme in una tabella non hanno un tipo comune: quello che li
   accomuna è «prende un contenitore e le SUE proprietà», e in TypeScript
   quel «sue» si scrive soltanto sul singolo. I due passaggi qui sotto sono
   le due facce dello stesso confine — si mette dentro con la chiave giusta
   (`registraFoglio` è generica e lo pretende) e si tira fuori con la stessa
   chiave (`apriFoglio` è generica e lo pretende): fra i due il tipo resta
   chiuso in un cassetto, e `never` è il modo di dire che nessuno può
   aprirlo per sbaglio. */
type FoglioChiuso = (dove: HTMLElement, props: never) => void;
const FOGLI: Partial<Record<NomeFoglio, FoglioChiuso>> = {};
export function registraFoglio<K extends NomeFoglio>(id: K, monta: MontaFoglio<K>): void {
  FOGLI[id] = monta as FoglioChiuso;
}

/* I PEZZI CHE STANNO FUORI DALLA SCHERMATA: la cornice (colonna, barra, messaggi,
   testa dei pannelli), lo schermo del timer, il primo avvio. Hanno un contenitore loro in pagina, e chi li disegna si iscrive qui
   come tutti. */
export type NomePezzo = 'concentrazione' | 'benvenuto' | 'colonna' | 'barra' | 'banda' | 'messaggi' | 'avviso' | 'testa-foglio' | 'nota-rapida';
const PEZZI: Partial<Record<NomePezzo, (dove: HTMLElement) => void>> = {};
export function registraPezzo(id: NomePezzo, monta: (dove: HTMLElement) => void): void { PEZZI[id] = monta; }
export function disegnaPezzo(id: NomePezzo, dove: HTMLElement): void { const monta = PEZZI[id]; if (monta) monta(dove); }

/* IL GANCIO PER SMONTARE. Chiudendo il foglio, chi ci ha disegnato dentro
   deve poterlo sapere: React tiene i suoi nodi in mano a una radice, e
   buttarli via senza dirglielo vuol dire che al giro dopo riconcilia contro
   nodi che non esistono più. Non è un import: questo file non conosce
   React, ed è la stessa scelta del registro qui sopra. */
export const ganci: { smontaFoglio: () => void; smontaPezzo: (dove: HTMLElement) => void } = { smontaFoglio: function () { /* lo riempie chi monta */ }, smontaPezzo: function () { /* idem */ } };
export function smontaPezzo(dove: HTMLElement): void { ganci.smontaPezzo(dove); }
/* Aprire un pannello. Stessa porta di sempre — il foglio è quello, la pila
   del ritorno è quella, il gesto per chiuderlo è quello — ma il corpo lo
   possiede chi si è iscritto: si apre vuoto e ci si monta dentro. */
export function apriFoglio<K extends NomeFoglio>(titolo: string, quale: K, props: PropDiFoglio[K], largo?: boolean, riapri?: Riapri | null): void {
  apriSheet(titolo, function (root) {
    const monta = FOGLI[quale];
    if (monta) (monta as MontaFoglio<K>)(root, props);
  }, largo, riapri);
}
