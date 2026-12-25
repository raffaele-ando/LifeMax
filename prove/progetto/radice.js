/* IN RETE VA IL SITO, E BASTA.

   Il sito esce dalla radice del ramo (vite.config.mts dice perché), quindi
   ogni file messo lì finisce in rete se `.assetsignore` non dice di no. È
   successo con CLAUDE.md: un documento di lavoro, aperto a chiunque sapesse
   l'indirizzo. Qui ogni voce della radice deve essere dichiarata: o è del
   sito, o è esclusa. Una voce nuova fa diventare rossa la prova finché
   qualcuno non decide.

   node prove/progetto/radice.js */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { RAMO } = require('../comune/dove');
const SITO = ['index.html', 'info.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', '_headers', 'pacco', 'icone', 'info', 'promemoria'];
let guai = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + d : '')); };
const fuori = fs.readFileSync(path.join(RAMO, '.assetsignore'), 'utf8').split('\n').map((x) => x.trim()).filter((x) => x && x[0] !== '#');
const voci = [...new Set(execFileSync('git', ['ls-files'], { cwd: RAMO, maxBuffer: 1 << 26 }).toString().trim().split('\n').map((f) => f.replace(/^"|"$/g, '').split('/')[0]))];
const nude = voci.filter((v) => !SITO.includes(v) && !fuori.includes(v));
ok('ogni voce della radice è del sito o è esclusa', !nude.length, nude.join(', ') || voci.length + ' voci');
ok('niente del sito è escluso', !SITO.some((v) => fuori.includes(v)), SITO.filter((v) => fuori.includes(v)).join(', '));
ok('tutto il sito c’è', SITO.every((v) => fs.existsSync(path.join(RAMO, v))), SITO.filter((v) => !fs.existsSync(path.join(RAMO, v))).join(', '));
ok('le mappe del codice non escono', fuori.includes('pacco/*.map'));
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
