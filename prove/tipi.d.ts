/* I NOMI CHE LE PROVE TROVANO NELLA PAGINA. Dell'API dei dati si controllano i NOMI:
   una prova che chiama una funzione che non c'è più non compila. Che cosa le si passa
   no: molte prove le danno apposta roba sbagliata. Il resto della pagina, guardato da
   fuori, resta senza forma. */
type ApiDati = import('../src/dati/dati').ApiLM;
declare const LM: { [K in keyof ApiDati]: ApiDati[K] extends (...a: any[]) => any ? (...a: any[]) => any : any };

interface Window { [nome: string]: any }
interface Element { [nome: string]: any }
interface EventTarget { [nome: string]: any }
