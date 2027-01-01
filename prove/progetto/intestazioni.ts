/* LE INTESTAZIONI DELLA CACHE, PRIMA CHE FACCIANO DANNI.

   `_headers` è un file che non si prova aprendo il sito: se è sbagliato, il
   danno si vede fra un mese, su un telefono che non è il tuo, e da lì non si
   ripara — perché il modo di riparare sarebbe proprio dire al browser di
   riscaricare, che è la cosa che quel file gli ha vietato.

   Le due trappole, tutte e due irreversibili:

   1. `immutable` su un file dal nome fisso. index.html tiene dentro i nomi
      degli altri: è l'unico che deve cambiare restando allo stesso indirizzo.
      Dirgli «tienitelo un anno» vuol dire che chi ha aperto il sito una volta
      resta su quella versione per un anno.
   2. Due regole che prendono lo stesso file. Cloudflare non sceglie la più
      precisa: unisce i valori con una virgola. Un `/assets/*` in fondo
      trasforma la regola buona in `…, immutable, no-cache`, che non vuol dire
      niente.

   E una cosa che non è una trappola ma un'incoerenza: se una regola promette
   `immutable` su una cartella, ogni file lì dentro deve avere l'impronta nel
   nome. Se no si sta promettendo che non cambierà mai un file che può
   cambiare.

   Si lancia con: node prove/progetto/intestazioni.ts   (solo Node, niente browser)  */
/* ALTRO DA SAPERE

   In più pretende che chi promette «per sempre» su una cartella abbia l'impronta nel
   nome di ogni file lì dentro. Non serve Chromium, e in coda si dà in pasto tutte e due
   le trappole scritte a mano per far vedere che le riconosce. L'impronta c'è ancora, ed
   è scritta in un altro alfabeto: esbuild la scriveva in esadecimale fra due punti
   (`pacco.fdad6673cc.js`), Vite in base64url dopo un trattino (`index-DQOrfnMU.js`). */
import { guai, ok } from '../comune/conto.ts';
import fs from 'fs';
import path from 'path';
import { SERVITO as RADICE } from '../comune/dove.ts';
/* `_headers` sta in `public/`, che Vite copia in `docs/` così com'è: la
   copia in `docs/` è quella che Cloudflare legge, ed è quella da guardare —
   il sorgente potrebbe essere più nuovo del sito pubblicato, ed è
   esattamente il caso in cui questa prova serve. */
const VIA = path.join(RADICE, '_headers');


if (!fs.existsSync(VIA)) {
  console.log('  --  non c’è nessun _headers: niente da controllare');
  console.log('\n>>> PROVA SALTATA');
  process.exit(0);
}

/* il formato: una riga che comincia con «/» apre un blocco, le righe
   indentate sotto sono «Nome: valore». I commenti cominciano con «#». */
const blocchi = [];
let ora = null;
fs.readFileSync(VIA, 'utf8').split('\n').forEach((riga, n) => {
  const pulita = riga.replace(/#.*$/, '');
  if (!pulita.trim()) return;
  if (/^\S/.test(pulita)) { ora = { modello: pulita.trim(), riga: n + 1, teste: [] }; blocchi.push(ora); }
  else if (ora) {
    const m = /^\s+(!?\s*[A-Za-z0-9-]+)\s*:?\s*(.*)$/.exec(pulita);
    if (m) ora.teste.push({ nome: m[1].trim().toLowerCase(), valore: m[2].trim(), riga: n + 1 });
  }
});

console.log('IL FILE SI LEGGE');
ok('ci sono dei blocchi', blocchi.length > 0, blocchi.length + ' regole');
ok('ogni blocco comincia con una via', blocchi.every((b) => b.modello.startsWith('/')),
  blocchi.filter((b) => !b.modello.startsWith('/')).map((b) => 'riga ' + b.riga).join(', ') || 'tutte');
ok('e nessun blocco è vuoto', blocchi.every((b) => b.teste.length),
  blocchi.filter((b) => !b.teste.length).map((b) => b.modello).join(', ') || 'nessuno');
/* i limiti veri di Cloudflare: cento regole, duemila caratteri per riga */
ok('sotto le cento regole che Cloudflare accetta', blocchi.length <= 100, blocchi.length);

console.log('\nNIENTE «IMMUTABLE» SU QUELLO CHE PUÒ CAMBIARE');
/* trasforma il modello di Cloudflare in qualcosa che si può provare: `*` vale
   qualsiasi cosa, `:pezzo` un pezzo di via solo */
const aRegex = (m) => new RegExp('^' + m
  .replace(/[.+^${}()|[\]\\]/g, '\\$&')
  .replace(/\*/g, '.*')
  .replace(/:[A-Za-z_]+/g, '[^/]+') + '$');

const eterni = blocchi.filter((b) => b.teste.some((t) =>
  t.nome === 'cache-control' && /immutable|max-age\s*=\s*([1-9]\d{5,})/.test(t.valore)));

/* i file dal nome fisso: quelli che devono poter cambiare senza cambiare via */
/* i file dal nome fisso adesso sono quattro: quelli che il build copia da
   `public/` senza toccarne il nome, più l'HTML. Tutto il resto sta sotto
   `/pacco/` e ha l'impronta nel nome. */
const FISSI = ['/', '/index.html', '/sw.js', '/manifest.webmanifest', '/icone/icona-192.png'];
const presi = [];
eterni.forEach((b) => {
  const r = aRegex(b.modello);
  FISSI.forEach((f) => { if (r.test(f)) presi.push(b.modello + ' prende ' + f); });
});
ok('nessuna regola eterna prende un file dal nome fisso', presi.length === 0,
  presi.join(' | ') || 'nessuna');

console.log('\nCHI PROMETTE «PER SEMPRE» HA L’IMPRONTA NEL NOME');
/* se una cartella è dichiarata eterna, ogni file che c'è dentro deve avere
   l'impronta del contenuto nel nome: se no si sta promettendo che non
   cambierà mai una cosa che cambia */
const senzaImpronta = [];
eterni.forEach((b) => {
  const cartella = b.modello.replace(/\/?\*+$/, '');
  const suDisco = path.join(RADICE, cartella);
  if (!fs.existsSync(suDisco) || !fs.statSync(suDisco).isDirectory()) return;
  fs.readdirSync(suDisco).forEach((f) => {
    /* L'IMPRONTA C'È, ED È SCRITTA IN UN ALTRO ALFABETO.
       esbuild la scriveva in esadecimale fra due punti (`pacco.fdad6673cc.js`);
       Vite la scrive in base64url dopo un trattino (`index-DQOrfnMU.js`). La
       cosa che conta è la stessa — se cambia una riga cambia il nome, quindi
       quel file lì non cambierà mai e si può promettere «per sempre» — e la
       prova cercava l'alfabeto invece della cosa.
       IL TRATTINO STA ANCHE DENTRO ALL'IMPRONTA, ed è il difetto che questa
       riga ha avuto finché non è uscito un nome che lo conteneva:
       `nuvola-Vr-HhkUA.js`. Base64url è A-Z a-z 0-9 `-` `_`, quindi un'impronta
       su otto caratteri ha una possibilità su qualcosa come venti di avere un
       trattino dentro — e il controllo, che i trattini li vietava, chiamava
       «senza impronta» un file che ce l'aveva. Un falso allarme raro è peggio
       di un allarme che non scatta mai: costa mezz'ora ogni volta che capita,
       e insegna a non credergli.
       La domanda non è «di che alfabeto è fatto il nome» ma «quel nome cambia
       quando cambia il contenuto», e la risposta è: gli ULTIMI OTTO caratteri
       prima del punto, preceduti da un trattino. Otto è quello che scrive
       Vite, e contarli è quello che separa `nuvola-Vr-HhkUA.js` da
       `icona-maskable-512.png`, dove gli otto prima del punto sono `able-512`
       e davanti non hanno un trattino ma una «k». */
    const senzaMappa = f.replace(/\.map$/, '');
    if (!/-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(senzaMappa)) senzaImpronta.push(cartella + '/' + f);
  });
});
ok('ogni file sotto una regola eterna ha l’impronta nel nome', senzaImpronta.length === 0,
  senzaImpronta.join(', ') || 'tutti');

console.log('\nDUE REGOLE NON PRENDONO LO STESSO FILE');
/* Cloudflare, se due blocchi prendono lo stesso file, non sceglie il più
   preciso: UNISCE i valori con una virgola. Due regole sulla stessa
   intestazione fanno uscire una riga senza senso, e il caso peggiore è
   proprio quello che sembra prudente: una regola larga messa in fondo. */
const esempi = [];
fs.readdirSync(path.join(RADICE, 'pacco')).forEach((f) => esempi.push('/pacco/' + f));
FISSI.forEach((f) => esempi.push(f));
['/icone/icona-512.png', '/manifest.webmanifest'].forEach((f) => esempi.push(f));

const scontri = [];
esempi.forEach((f) => {
  const chi = blocchi.filter((b) => aRegex(b.modello).test(f));
  const teste = {};
  chi.forEach((b) => b.teste.forEach((t) => { (teste[t.nome] = teste[t.nome] || []).push(b.modello); }));
  Object.keys(teste).forEach((n) => {
    if (teste[n].length > 1) scontri.push(f + ': ' + n + ' da ' + teste[n].join(' e '));
  });
});
ok('nessun file riceve la stessa intestazione da due regole',
  scontri.length === 0, [...new Set(scontri)].slice(0, 4).join(' | ') || 'nessuno');

console.log('\nE QUELLO CHE SERVE C’È');
const copre = (f) => blocchi.some((b) => aRegex(b.modello).test(f) &&
  b.teste.some((t) => t.nome === 'cache-control' && /immutable/.test(t.valore)));
const pacco = fs.readdirSync(path.join(RADICE, 'pacco'));
const scoperti = pacco.filter((f) => !copre('/pacco/' + f));
ok('ogni pezzo del pacco è dichiarato eterno', scoperti.length === 0,
  scoperti.join(', ') || pacco.length + ' file');

console.log('\nE IL CONTROLLO SA VEDERE UN FILE SBAGLIATO');
/* Una prova che passa sempre non prova niente, e questa è di quelle che
   passano sempre: il file è corto e non lo tocca quasi nessuno. Allora si
   dànno in pasto le due trappole scritte a mano e si pretende che le veda. */
{
  const finto = (testo) => {
    const b = [];
    let o = null;
    testo.split('\n').forEach((r) => {
      const p = r.replace(/#.*$/, '');
      if (!p.trim()) return;
      if (/^\S/.test(p)) { o = { modello: p.trim(), teste: [] }; b.push(o); }
      else if (o) { const m = /^\s+(!?\s*[A-Za-z0-9-]+)\s*:?\s*(.*)$/.exec(p); if (m) o.teste.push({ nome: m[1].trim().toLowerCase(), valore: m[2].trim() }); }
    });
    return b;
  };
  const eterne = (b) => b.filter((x) => x.teste.some((t) =>
    t.nome === 'cache-control' && /immutable|max-age\s*=\s*([1-9]\d{5,})/.test(t.valore)));

  const uno = eterne(finto('/*\n  Cache-Control: public, max-age=31536000, immutable\n'))
    .some((b) => aRegex(b.modello).test('/index.html'));
  ok('vede un «immutable» che prende l’HTML', uno, uno ? '/* prende /index.html' : 'non l’ha visto');

  const due = finto('/assets/pacco/*\n  Cache-Control: immutable\n\n/assets/*\n  Cache-Control: no-cache\n')
    .filter((b) => aRegex(b.modello).test('/assets/pacco/pacco.0123456789.js')).length;
  ok('e due regole che prendono lo stesso file', due === 2, due + ' regole sullo stesso file');
}

console.log(guai ? '\n>>> ' + guai + (guai === 1 ? ' PROBLEMA' : ' PROBLEMI') : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
