/* FA UN FILE SOLO da incollare nel pannello di Cloudflare.
     node server/postino/impacchetta.ts

   Il Worker è scritto in tre file perché così si legge e si prova a pezzi
   (push.ts la crittografia, piano.ts la decisione, worker.ts le porte). Ma il
   pannello di Cloudflare vuole del codice da incollare in una finestra, e
   spiegare a qualcuno come creare tre moduli in un editor web è un modo di
   far fallire l'installazione al primo passo.

   Quindi: un file generato, mai scritto a mano. In cima ha scritto che è
   generato, così nessuno lo modifica pensando che sia il sorgente.
   `prova-worker.ts` gira anche su questo file, quindi i due non possono
   dire cose diverse senza che una prova se ne accorga. */
import fs from 'fs';
import path from 'path';
import { stripTypeScriptTypes } from 'node:module';
const QUI = path.dirname(new URL(import.meta.url).pathname);
const leggi = (f: string): string => fs.readFileSync(path.join(QUI, f), 'utf8');

/* VIA I TIPI, e il posto che occupavano: Node li copre con degli spazi, per non
   spostare le righe, ma il file da incollare si deve leggere come se i tipi non ci
   fossero mai stati. Si tolgono solo le posizioni che Node ha coperto. */
function senzaTipi(src: string): string {
  const nudo = stripTypeScriptTypes(src, { mode: 'strip' });
  let out = '', i = 0;
  while (i < src.length) {
    if (nudo[i] === src[i]) { out += nudo[i++]; continue; }
    let fine = i, j = i;
    while (j < src.length && /\s/.test(nudo[j]!)) { if (nudo[j] !== src[j]) fine = j; j++; }
    if (src.startsWith('as ', i)) out = out.replace(/ $/, '');
    i = fine + 1;
  }
  return out;
}

/* via gli `import` fra i nostri file e gli `export`: qui tutto finisce nello
   stesso ambito, e `export default` resta perché è quello che Cloudflare
   cerca per sapere qual è il Worker */
const spoglia = (src: string): string => senzaTipi(src.replace(/^import[^;]*;\s*$/gm, ''))
  .replace(/^export (?=(async )?function|const|let|var)/gm, '');

const pezzi = ['push.ts', 'piano.ts', 'worker.ts'];

/* due nomi uguali in due file, messi insieme, diventano un errore muto: uno
   dei due vince e la metà del programma che usava l'altro cambia
   comportamento. Meglio fermarsi qui. */
const visti = new Map<string, string>();
for (const f of pezzi) {
  for (const m of leggi(f).matchAll(/^(?:export )?(?:async )?(?:function|const|let|var) ([A-Za-z_$][\w$]*)/gm)) {
    if (visti.has(m[1]!)) {
      console.log('  fermo: «' + m[1] + '» è dichiarato sia in ' + visti.get(m[1]!) + ' sia in ' + f);
      process.exit(1);
    }
    visti.set(m[1]!, f);
  }
}

const testa = `/* ============================================================
   IL POSTINO DEI PROMEMORIA — un file solo, da incollare.

   QUESTO FILE È GENERATO. Non modificarlo: le modifiche vanno in
   server/postino/push.ts, server/postino/piano.ts e server/postino/worker.ts, e poi
     node server/postino/impacchetta.ts
   lo rifà. Quello che c'è scritto qui sotto è la somma di quei tre.

   Serve al pannello di Cloudflare, che vuole del codice da incollare in una
   finestra invece di tre moduli separati. Le istruzioni, passo per passo e
   senza terminale, sono in server/postino/LEGGIMI.md.
   ============================================================ */

`;

const corpo = pezzi.map((f) =>
  '/* ══════════ ' + f + ' ══════════ */\n' + spoglia(leggi(f)).trim() + '\n'
).join('\n');

/* SI PUÒ DIRE DOVE SCRIVERE, e serve a una prova.
   Senza argomenti fa quello che ha sempre fatto: riscrive
   `server/postino/worker-unico.js`. Con un percorso scrive là, e così
   `prove/progetto/postino.js` può rifare il file in una cartella temporanea e
   confrontarlo con quello committato — cioè chiedere «è ancora la somma dei
   tre?» senza toccare il ramo. */
const dove = process.argv[2] ? path.resolve(process.argv[2]) : path.join(QUI, 'worker-unico.js');
fs.writeFileSync(dove, testa + corpo);
const kb = (fs.statSync(dove).size / 1024).toFixed(1);
console.log('  scritto ' + dove + ' — ' + kb + ' kB, ' +
  (testa + corpo).split('\n').length + ' righe');
