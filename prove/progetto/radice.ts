/* IN RETE VA IL SITO, E BASTA.

   Cloudflare e il vecchio indirizzo pubblicano `sito/`, che esce dal build e
   da nient'altro. Prima usciva tutta la radice meno un elenco di esclusi, e
   CLAUDE.md era finito in rete. Qui si controlla che la cartella pubblicata sia
   proprio quella, e che dentro non ci sia niente che non è del sito.

   node prove/progetto/radice.ts */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { RAMO } from '../comune/dove.ts';
const SITO = ['index.html', 'info.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', '_headers', 'pacco', 'icone', 'info', 'promemoria', '.assetsignore'];
let guai = 0;
const ok = (n, c, d?: any) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + d : '')); };
const leggi = (f) => fs.readFileSync(path.join(RAMO, f), 'utf8');
const di = (f) => execFileSync('git', ['ls-files', f], { cwd: RAMO, maxBuffer: 1 << 26 }).toString().trim().split('\n').map((x) => x.replace(/^"|"$/g, '')).filter(Boolean);
const dentro = [...new Set(di('sito').map((f) => f.split('/')[1]))], radice = [...new Set(di('.').map((f) => f.split('/')[0]))];
ok('Cloudflare pubblica solo sito/', /"directory": "\.\/sito"/.test(leggi('wrangler.jsonc')));
ok('il vecchio indirizzo pure', /path: sito\s/.test(leggi('.github/workflows/pagine.yml')));
ok('in sito/ c’è solo il sito', dentro.length > 5 && dentro.every((v) => SITO.includes(v)), dentro.filter((v) => !SITO.includes(v)).join(', '));
ok('e c’è tutto', SITO.every((v) => fs.existsSync(path.join(RAMO, 'sito', v))), SITO.filter((v) => !fs.existsSync(path.join(RAMO, 'sito', v))).join(', '));
ok('nella radice non ne resta una copia', !radice.some((v) => v !== '.assetsignore' && SITO.includes(v)), radice.filter((v) => SITO.includes(v)).join(', '));
ok('le mappe del codice non escono', /^pacco\/\*\.map$/m.test(leggi('sito/.assetsignore')) && /rm -f sito\/pacco\/\*\.map/.test(leggi('.github/workflows/pagine.yml')));
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
