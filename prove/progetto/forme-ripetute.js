/* LE FORME SI SCRIVONO UNA VOLTA SOLA — e questa prova è un cricchetto.

   Nel vecchio `app.js` c'erano 566 punti in cui una forma che esiste già
   veniva riscritta a mano come stringa. Non è più lento scriverle a mano: è
   più FRAGILE. La differenza fra due righe di elenco scritte in due punti
   diversi non si vede finché qualcuno non cambia il CSS, e allora si rompe in
   una schermata sola. È così che sono nati quasi tutti i difetti dell'audit —
   tredici pesi tipografici, quattro tasti pieni insieme: nessuno aveva
   sbagliato, semplicemente ogni punto decideva da sé.

   Migrare 566 punti in un colpo non si fa: si sbaglia. Quindi questa prova
   non pretende zero. Pretende che il numero NON SALGA — e ogni volta che
   scende, si abbassa il tetto. Il debito si paga a rate, e nessuno può
   aggiungerne senza accorgersene.

   COSA È CAMBIATO CON I MODULI, e perché i numeri sono più alti.
   Il conto guardava `assets/app.js` e basta. Ma le stesse forme le
   scrivevano anche i componenti in `react/src/`, e quelle nessuno le
   contava: il cricchetto misurava mezzo codice. Adesso legge tutto `src/`,
   `class="btn"` e `className="btn"` insieme, e i tetti ripartono da quello
   che c'è davvero. Il numero è salito perché è salito il campo visivo, non
   il debito — e un cricchetto che non vede metà del codice non è un
   cricchetto, è un numero che rassicura.

   Si lancia con: node prove/progetto/forme-ripetute.js   (solo Node, niente browser)  */
'use strict';
const fs = require('fs'), path = require('path');
const { RAMO, tuttoIlCodice } = require('../comune/dove');

let guai = 0;
const ok = (nome, cond, det) => {
  if (!cond) guai++;
  console.log('  ' + (cond ? 'ok  ' : 'KO  ') + nome + (det ? '  → ' + det : ''));
};

/* IL TETTO. Si abbassa ogni volta che si migra qualcosa, mai si alza.
   Se questa prova diventa rossa perché hai scritto una forma a mano: non
   alzare il numero. Usa il pezzo. */
const TETTO = {
  btn: 72, card: 27, 'lista-riga': 25, campo: 11, 'q-chip': 5,
  segmenti: 6, stat: 1, vuoto: 4, 'lista-nota': 9
};
/* `segmenti` da 13 a 8 e `lista-nota` da 23 a 14: il pannello delle
   impostazioni scriveva a mano la stessa riga a segmenti otto volte e la
   stessa nota tredici, e adesso passano da `rigaSegmenti()` e da `nota()`.
   Il tetto è sceso perché è sceso il conto, che è l'unico motivo per cui
   questo numero si muove. (Quattordici e non tredici perché la forma
   resta scritta una volta, dentro a `nota()`: il pezzo conta come uno.) */

const sorgente = tuttoIlCodice();

/* si contano solo le forme scritte DENTRO una stringa di HTML o in un
   attributo di JSX: quelle nei commenti e nei selettori non c'entrano.
   `class` e `className` sono la stessa cosa scritta nei due posti. */
function quante(forma) {
  const re = new RegExp('<\\w+\\s+class(?:Name)?="' + forma.replace(/-/g, '\\-') + '(?=[\\s"])', 'g');
  return (sorgente.match(re) || []).length;
}

console.log('LE FORME SCRITTE A MANO NON AUMENTANO');
let totale = 0, tetto = 0;
Object.keys(TETTO).forEach((forma) => {
  const n = quante(forma), t = TETTO[forma];
  totale += n; tetto += t;
  ok('«' + forma + '» non è cresciuta', n <= t,
    n === t ? n + ' come prima' : (n < t ? n + ' invece di ' + t + ' — abbassa il tetto a ' + n
      : n + ' contro ' + t + ' — usa il pezzo invece di riscriverla'));
});
ok('e in tutto non sono aumentate', totale <= tetto, totale + ' su un tetto di ' + tetto);

/* ============================================================
   NIENTE HTML SCRITTO DENTRO A UNA STRINGA

   L'interfaccia è tutta componenti React: il testo che arriva da fuori è
   scappato per costruzione, e un comando senza filo o un'icona che non esiste
   non compilano. In una stringa di HTML niente di tutto questo vale. Quindi non
   ce n'è più nessuna, e questa prova impedisce che ne torni una.

   Due eccezioni, col loro perché: i tracciati delle icone sono dati generati
   (`icone.ts`), e li mette in pagina solo `Segno`; la spia del cloud
   (`nuvola.ts`) deve poter comparire anche quando il resto dell'app non c'è.
   ============================================================ */
console.log('\nNIENTE HTML SCRITTO DENTRO A UNA STRINGA');
{
  const ECCEZIONI = { 'src/grafica/icone.ts': /stringa/, 'src/nuvola/nuvola.ts': /stringa|innerHTML/, 'src/componenti/componenti.tsx': /dangerously/ };
  const trovati = [];
  const giro = (dir) => fs.readdirSync(path.join(RAMO, dir), { withFileTypes: true }).forEach((f) => {
    const via = dir + '/' + f.name;
    if (f.isDirectory()) return giro(via);
    if (!/\.tsx?$/.test(f.name)) return;
    const testo = fs.readFileSync(path.join(RAMO, via), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, '');
    testo.split('\n').forEach((r, n) => {
      const che = /dangerouslySetInnerHTML/.test(r) ? 'dangerously' : /\b(?:inner|outer)HTML\b|insertAdjacentHTML|createContextualFragment/.test(r) ? 'innerHTML' : /['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test(r) ? 'stringa' : '';
      if (che && !(ECCEZIONI[via] && ECCEZIONI[via].test(che))) trovati.push(via + ':' + (n + 1) + ' (' + che + ')');
    });
  });
  giro('src');
  ok('l’interfaccia è tutta componenti', !trovati.length, trovati.slice(0, 8).join(', ') || 'nessuna');
  /* e che la prova sappia vedere: una stringa piantata apposta */
  ok('e questa prova sa riconoscerne una', /['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test("x = '<div class=\"card\">' + nome") && !/['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test("return n < 3 ? 'a' : 'b'"));
}

/* ============================================================
   I PEZZI CHE NESSUNO USA — il secondo cricchetto, e dice la stessa cosa
   del primo dall'altro lato.

   COS'ERA PRIMA: si confrontavano `assets/pezzi.js` e `react/src/pezzi.jsx`
   — «gli stessi pezzi con gli stessi nomi» — perché finché convivevano i due
   disegni della stessa schermata, uno che esisteva solo di là voleva dire
   che chi convertiva se lo riscriveva a mano, e siamo daccapo. Adesso c'è un
   set solo, e quel confronto non ha più due termini.

   LA DOMANDA CHE RESTA È L'ALTRA METÀ. Sopra si conta quante volte una forma
   è scritta a mano; qui quali pezzi esistono e non li chiama nessuno. Sono
   la stessa cosa vista da due parti: tredici pezzi fermi e duecentotrenta
   forme scritte a mano non sono due problemi, sono uno — le schermate
   scrivono il markup invece di chiedere il pezzo.

   E come sopra, non si pretende zero: si pretende che l'ELENCO NON CRESCA.
   L'elenco e non il numero, apposta: un numero che scende di uno non dice
   quale, e passare i quindici punti di «Da fare» a `Riga` è un lavoro con
   dentro una decisione di disegno per ognuno — la riga di React e quella
   scritta a mano non hanno lo stesso albero, e `prove/design/impronte.js` lo
   direbbe subito. Si fa un pezzo per volta, e questo elenco è la lista di
   quello che resta da fare.
   ============================================================ */
console.log('\nI PEZZI CHE NESSUNO USA (ANCORA)');
/* Da qui si TOLGONO nomi, mai se ne aggiungono. Se questa prova diventa
   rossa perché hai scritto un pezzo nuovo: usalo, o non scriverlo. */
const FERMI = [];
{
  const via = path.join(RAMO, 'src', 'componenti', 'componenti.tsx');
  const testo = fs.readFileSync(via, 'utf8');
  const pezzi = [...testo.matchAll(/^export function ([A-Z]\w*)/gm)].map((m) => m[1]);
  /* si guarda tutto src TRANNE il file che li dichiara: là dentro un pezzo
     compare per forza, e un pezzo usato solo dai suoi fratelli non è usato */
  const fuori = (function raccogli(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const v = path.join(dir, e.name);
      if (e.isDirectory()) return raccogli(v);
      if (v === via) return [];
      return /\.(ts|tsx)$/.test(e.name) ? [fs.readFileSync(v, 'utf8')] : [];
    });
  })(path.join(RAMO, 'src')).join('\n');
  const inutili = pezzi.filter((n) => !new RegExp('<' + n + '[\\s/>]').test(fuori));
  const nuoviFermi = inutili.filter((n) => FERMI.indexOf(n) < 0);
  const partiti = FERMI.filter((n) => inutili.indexOf(n) < 0);
  ok('nessun pezzo nuovo resta fermo', nuoviFermi.length === 0,
    nuoviFermi.length ? nuoviFermi.join(', ') + ' — o si usa, o non si scrive'
      : (pezzi.length - inutili.length) + ' pezzi in uso su ' + pezzi.length);
  ok('e l’elenco dei fermi non è cresciuto', inutili.length <= FERMI.length,
    inutili.length === FERMI.length ? inutili.length + ' come prima'
      : inutili.length + ' invece di ' + FERMI.length);
  if (partiti.length) {
    console.log('  --  entrati in uso: ' + partiti.join(', ') + ' — togli quei nomi da FERMI');
  }
}

/* ============================================================
   LA PORTA PER LE PROVE RESTA UNA PORTA PER LE PROVE

   `main.tsx` mette in pagina `window.__PROVE__`, e ci sono venti righe là
   che spiegano perché: `prove/schermate/promemoria.js` guida i promemoria da dentro
   alla pagina, e da fuori un modulo non si raggiunge.

   Una porta del genere ha un solo modo di marcire: che l'app cominci a
   usarla. Il giorno che dentro a `src/` qualcuno scrive
   `window.__PROVE__.promemoria.qualcosa()` perché è più corto che
   importarlo, quella non è più una porta per le prove — è un globale, cioè
   esattamente la cosa da cui viene tutto questo lavoro. Si conta che sia
   nominata UNA volta sola, dove viene aperta.
   ============================================================ */
console.log('\nLA PORTA PER LE PROVE NON LA USA L’APP');
{
  /* i `.d.ts` non contano: dichiarare che una cosa esiste non è usarla, ed è
     anzi il modo di farla esistere per il compilatore. Quello che si conta
     sono gli USI, e devono essere uno: l'assegnazione in `main.tsx`. */
  const codice = (function raccogli(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const v = path.join(dir, e.name);
      if (e.isDirectory()) return raccogli(v);
      if (/\.d\.ts$/.test(e.name)) return [];
      return /\.(ts|tsx)$/.test(e.name) ? [fs.readFileSync(v, 'utf8')] : [];
    });
  })(path.join(RAMO, 'src')).join('\n');
  const usi = (codice.match(/__PROVE__/g) || []).length;
  ok('`window.__PROVE__` è nominata una volta sola, dove si apre',
    usi === 1, usi === 1 ? 'solo in main.tsx' : usi + ' volte in src/ — l’app la sta usando');
}

console.log(guai ? '\n>>> ' + guai + (guai === 1 ? ' PROBLEMA' : ' PROBLEMI') : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
