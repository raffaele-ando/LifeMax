/* LO SCHELETRO DELLA PAGINA, preso da ../src/index.html: `npm run foglio` lo riscrive. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const Q = path.dirname(fileURLToPath(import.meta.url)), h = fs.readFileSync(path.join(Q, '../../src/index.html'), 'utf8');
const b = /<body>([\s\S]*)<\/body>/.exec(h)[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/>\s+</g, '><').trim();
fs.writeFileSync(path.join(Q, '../pagina/scheletro-generato.ts'), '/* Generato da strumenti/scheletro.mjs: non si tocca a mano. */\nexport const SCHELETRO = ' + JSON.stringify(b) + ';\n'); console.log('scheletro: ' + b.length + ' caratteri');
