/* UNA PROVA LUNGA, DIVISA FRA PIÙ PROCESSI.
   `prove/tutte.ts` lancia la stessa prova più volte con PARTE=1/6, 2/6…: ognuna conta gli
   stessi pezzi (schermate, capitoli) nello stesso ordine e fa solo i suoi. Non c'è un
   elenco da tenere: un pezzo nuovo si conta da sé.

   NIENTE PUÒ ANDARE PERSO IN SILENZIO. Alla fine ogni parte dichiara quanti pezzi ha
   contato e quali ha fatto, e `tutte.ts` pretende che i conti siano uguali e che ogni
   pezzo sia stato fatto una volta sola. Se no, la prova è rossa.

   Lanciata a mano, senza PARTE, una prova fa tutto come sempre. Per dire in quante parti
   si divide basta scriverlo nel file: «si divide in 6 parti». */
const m = /^(\d+)\/(\d+)$/.exec(process.env.PARTE || '');
const io = m ? +m[1] : 1, di = m ? +m[2] : 1;
/* due parti girano insieme: ognuna ha le sue porte, da 11000 in su e sotto 32768, dove il
   sistema prende le sue. Ci stanno venti parti */
export const SPOSTA = io === 1 ? 0 : 2000 + 1000 * ((io - 1) % 20);
let contati = 0; const fatti: number[] = [], somme: Record<string, [number, number]> = {};
/* si chiama una volta per pezzo, sempre, anche per quelli degli altri. Di norma si danno a
   giro; con un numero il pezzo è di quella parte, per chi tiene insieme i pezzi che
   devono girare da soli */
export function mio(parte?: number): boolean { const q = contati++, si = di === 1 || (parte || q % di + 1) === io; if (si) fatti.push(q); return si; }
/* «ne ho guardati abbastanza?» vale per la prova intera: una parte sola può averne pochi.
   Da sola risponde lei, divisa somma `tutte.ts` */
export function almeno(nome: string, quanti: number, minimo: number): boolean { if (di === 1) return quanti >= minimo; somme[nome] = [quanti, minimo]; return true; }
if (di > 1) process.on('exit', () => { console.log('\n[parti] ' + JSON.stringify({ contati, fatti, somme })); });
