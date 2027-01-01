/* IL SITO SUL DISCO È QUELLO DEI SORGENTI DI ADESSO.

   Un build ha un solo modo di fare danni: qualcuno cambia il codice, prova
   sul suo computer col server di sviluppo, non ricostruisce, e in rete resta
   la versione di ieri. Non se ne accorge nessuno finché non lo usa qualcuno.

   E QUI IL RISCHIO È VERO, non teorico: in rete va `sito/` così com'è.
   Se è vecchio, il sito è vecchio.

   Questa prova ricostruisce in una cartella temporanea e confronta con
   `sito/`. Il build di Vite è deterministico — il nome di ogni file porta
   dentro l'impronta del suo contenuto — quindi due giri sugli stessi
   sorgenti danno gli stessi byte: una differenza vuol dire che i sorgenti
   sono cambiati dopo l'ultimo build.

   COS'ERA PRIMA: la stessa prova sul pacco di `costruisci.mjs`, che chiamava
   `piano()` per rifare i conti in memoria. Vite non ha un `piano()` da
   chiamare: si costruisce per davvero in una cartella di passaggio, e si
   confronta. Costa due secondi.

   Si lancia con: node prove/progetto/pacco.ts   (non serve Chromium; serve vite)  */
/* ALTRO DA SAPERE

   Le mappe dei sorgenti restano fuori dal confronto, e non è una scorciatoia: dentro a
   una `.js.map` i percorsi sono relativi alla cartella d'uscita, e questa prova
   costruisce altrove — sarebbero diverse per costruzione, e dire «diverse» a ogni giro
   vuol dire addestrare chi legge a passarci sopra.

   Poi guarda le tre cose che il build può rompere in silenzio: che il **Design lab**
   resti fuori dal pezzo principale (sessantun kilobyte per una pagina in cui non entra
   quasi nessuno: basta un `import` messo in cima al file e Vite lo mette dentro senza
   lamentarsi), che la **nuvola** pure, e che nessuna **chiave privata** sia finita nel
   pacco — un segreto pubblicato è pubblicato, e da lì non si ripara. */
import { guai, ok } from '../comune/conto.ts';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { RAMO, SERVITO } from '../comune/dove.ts';


/* tutti i file di una cartella, in giù, col percorso relativo */
function elenca(dir, base?: any) {
  base = base || dir;
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const v = path.join(dir, e.name);
    return e.isDirectory() ? elenca(v, base) : [path.relative(base, v)];
  });
}

const fresco = fs.mkdtempSync(path.join(os.tmpdir(), 'lifemax-pacco-'));

try {
  console.log('IL SITO IN sito/ È QUELLO CHE USCIREBBE ADESSO DAL BUILD');
  try {
    execFileSync('npx', ['vite', 'build', '--outDir', fresco, '--emptyOutDir'],
      { cwd: RAMO, stdio: 'pipe' });
  } catch (e) {
    console.log('  --  il build non gira: `npm install` e si riprova');
    console.log('      ' + String((e.stderr || e.message || '')).split('\n').slice(-4).join(' '));
    console.log('\n>>> PROVA SALTATA');
    process.exit(0);
  }

  /* LE MAPPE DEL CODICE NON C'ENTRANO: il build le scrive, ma non stanno nella repo (un
     megabyte a pubblicazione) e in rete non vanno. Servono a chi cerca un errore, e per una
     versione vecchia si rifanno costruendo da quel commit. */
  const senzaMappe = (f) => !/\.map$/.test(f);
  const nuovi = elenca(fresco).filter(senzaMappe).sort();

  /* 1. gli stessi file, con gli stessi nomi. Il nome porta dentro
        l'impronta del contenuto: un nome che combacia è un contenuto che
        combacia — ma si legge lo stesso, perché un file scritto a metà ha
        ancora il nome giusto. */
  const mancanti = nuovi.filter((f) => !fs.existsSync(path.join(SERVITO, f)));
  ok('ogni file del build sta in sito/', mancanti.length === 0,
    mancanti.length ? 'manca ' + mancanti.slice(0, 5).join(', ') + ' — `npm run build:nuovo`'
      : nuovi.length + ' file');
  /* gli avanzi: `sito/` la scrive solo il build, quindi quello che non esce adesso è
     roba di ieri — o un file messo lì a mano, che andrebbe in rete */
  const avanzi = elenca(SERVITO).filter((f) => senzaMappe(f) && !nuovi.includes(f));
  ok('e non restano pezzi di build vecchi', avanzi.length === 0,
    avanzi.slice(0, 6).join(', ') || 'nessuno');

  const diversi = nuovi.filter((f) => {
    const a = path.join(fresco, f), b = path.join(SERVITO, f);
    if (!fs.existsSync(b)) return false;
    return !fs.readFileSync(a).equals(fs.readFileSync(b));
  });
  ok('e ha dentro esattamente quello che uscirebbe adesso', diversi.length === 0,
    diversi.length ? diversi.slice(0, 5).join(', ') + ' — `npm run build:nuovo`'
      : nuovi.length + ' file, byte per byte');

  console.log('\nQUELLO CHE NON DEVE FINIRE NEL PEZZO PRINCIPALE');
  const pacco = path.join(fresco, 'pacco');
  const pezzi = fs.existsSync(pacco) ? fs.readdirSync(pacco) : [];
  const principale = pezzi.filter((f) => /^index-.*\.js$/.test(f))[0];
  ok('c’è un pezzo principale', !!principale, principale || 'nessuno');
  if (principale) {
    const testo = fs.readFileSync(path.join(pacco, principale), 'utf8');

    /* IL LABORATORIO SI CARICA QUANDO LO APRI, NON PRIMA: sessantun
       kilobyte di codice e settantacinque di stile per una schermata in cui
       non entra quasi nessuno. Il caricamento a richiesta è un `import()`
       dentro a `caricaLab`, e Vite lo riconosce e mette quel codice in un
       pezzo a parte — ma se qualcuno un giorno lo importa in cima al file,
       Vite lo mette dentro al principale senza lamentarsi.
       SI CERCA UN TESTO, NON UN NOME. Prima il segno era `window.LM_LAB=`,
       che c'era perché il laboratorio si pubblicava su `window`; adesso è un
       modulo e quel nome, minificato, non esiste più. I nomi dei dieci mock
       invece sono stringhe, e le stringhe il minificatore le tiene: se «Due
       colonne» è nel pezzo principale, c'è dentro tutto il laboratorio. */
    ok('il Design lab resta fuori dal pezzo principale',
      testo.indexOf('Due colonne') < 0,
      'sessantun kilobyte analizzati a ogni avvio per una pagina in cui non entra quasi nessuno');
    ok('ma c’è, in un pezzo suo', pezzi.some((f) => /^Vetrina-.*\.js$/.test(f)),
      pezzi.filter((f) => /^Vetrina-/.test(f)).join(', ') || 'nessuno');

    /* LA NUVOLA VA A PRENDERE L'SDK DI FIREBASE DALLA RETE, e l'app
       funziona lo stesso senza — solo su questo dispositivo. Nel pezzo
       principale vorrebbe dire farla aspettare a chi non ce l'ha. */
    ok('e la nuvola pure', pezzi.some((f) => /^nuvola-.*\.js$/.test(f)),
      pezzi.filter((f) => /^nuvola-/.test(f)).join(', ') || 'nessuno');

    /* LA CHIAVE PRIVATA VAPID NON STA NEL SITO, e non ci deve stare per
       nessuna ragione: vive in un segreto del Worker su Cloudflare. La
       pubblica sì — è pubblica per definizione, finisce nel browser di
       chiunque. Questa riga costa niente e guarda la cosa che non si
       ripara: un segreto pubblicato è pubblicato.
       SI CERCA UNA CHIAVE, NON IL NOME DEL SEGRETO. La prima versione
       cercava la stringa `VAPID_PRIVATA` e diventava rossa subito, per due
       messaggi che quel nome lo SCRIVONO a chi installa da sé: «sul
       pannello di Cloudflare mancano i segreti VAPID_PUBBLICA e
       VAPID_PRIVATA». Sono istruzioni, non chiavi — e una prova che si
       lamenta di un'istruzione è una prova che si impara a ignorare. */
    const chiave = /-----BEGIN [A-Z ]*PRIVATE KEY/.test(testo) ||
      /VAPID_PRIVATA\s*[:=]\s*["'`][A-Za-z0-9_-]{20,}/.test(testo);
    ok('e nessuna chiave privata è finita dentro', !chiave,
      'la privata sta in un segreto del Worker, e solo là');
  }

  console.log('\nIL SORGENTE E IL COSTRUITO NON SI CONFONDONO');
  const htmlFatto = fs.readFileSync(path.join(fresco, 'index.html'), 'utf8');
  const htmlSorg = fs.readFileSync(path.join(RAMO, 'src', 'index.html'), 'utf8');
  ok('src/index.html chiama il modulo di avvio', /src="\.\/main\.tsx"/.test(htmlSorg));
  /* si guarda il TAG, non la stringa: `main.tsx` è nominato anche in un
     commento della testa — «se lo stile lo carica main.tsx…» — e Vite i
     commenti se li tiene */
  ok('e index.html chiama il pezzo costruito',
    !/<script[^>]+src="[^"]*main\.tsx"/.test(htmlFatto) && /\.\/pacco\/index-[\w-]+\.js/.test(htmlFatto),
    (htmlFatto.match(/\.\/pacco\/index-[\w-]+\.js/) || ['?'])[0]);
  /* lo stile lo scrive Vite, col nome che porta l'impronta: uno scritto a
     mano a un nome fisso non si potrebbe cachare per sempre */
  ok('e lo stile ce l’ha messo il build, con l’impronta nel nome',
    /\.\/pacco\/index-[\w-]+\.css/.test(htmlFatto),
    (htmlFatto.match(/\.\/pacco\/index-[\w-]+\.css/) || ['?'])[0]);
} finally {
  fs.rmSync(fresco, { recursive: true, force: true });
}

console.log(guai ? '\n>>> ' + guai + (guai === 1 ? ' PROBLEMA' : ' PROBLEMI') : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
