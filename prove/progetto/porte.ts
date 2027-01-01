/* DUE PROVE NON HANNO LA STESSA PORTA.

   Ogni prova alza un server suo su una porta fissa. Finché giravano in fila, due con la
   stessa non davano fastidio a nessuno, e infatti ce n'erano cinque coppie. Da quando
   `tutte.ts` ne gira più d'una alla volta, la seconda cadrebbe con «porta occupata», ma
   solo quando capitano insieme: il guasto peggiore da capire. Qui si legge il codice.

   Le prove del cloud ne prendono cento a testa (`comune/emulatore.ts`), e quelle che si
   dividono ne hanno una per parte (`SPOSTA`, in `comune/parti.ts`).

   node prove/progetto/porte.ts */
/* ALTRO DA SAPERE

   DUE PROVE NON HANNO LA STESSA PORTA. In fila non si vedeva, e ce n'erano sei coppie;
   girando insieme la seconda cade, ma solo quando capitano vicine. */
import { guai, ok } from '../comune/conto.ts';
import fs from 'fs';
import path from 'path';

const QUI = path.join(import.meta.dirname, '..');

const di = new Map<number, string>(), doppie: string[] = [], senza: string[] = [];
let prove = 0;
const prendi = (porta: number, chi: string) => {
  const altra = di.get(porta);
  if (altra && altra !== chi) doppie.push(porta + ': ' + altra + ' e ' + chi); else di.set(porta, chi);
};
for (const c of fs.readdirSync(QUI, { withFileTypes: true })) {
  if (!c.isDirectory() || ['comune', 'strumenti'].includes(c.name) || c.name[0] === '.') continue;
  for (const f of fs.readdirSync(path.join(QUI, c.name)).filter((x) => x.endsWith('.ts'))) {
    const chi = c.name + '/' + f, src = fs.readFileSync(path.join(QUI, c.name, f), 'utf8');
    const parti = +(/si divide in (\d+) parti/.exec(src) || [0, 1])[1];
    const cento = [...src.matchAll(/\.accendi\((\d+)/g)].map((m) => +m[1]);
    const una = [...src.matchAll(/(?:\bPORTA\w*[^;\n]{0,40}?[= ]|\.listen\(|\bservi\()(\d{4,5})\b/g)].map((m) => +m[1]);
    if (/\.listen\(|\.accendi\(|\bservi\(/.test(src)) { prove++; if (!cento.length && !una.length && !/(listen|servi)\(0/.test(src)) senza.push(chi); }
    for (let k = 0; k < parti; k++) {
      const s = k ? 2000 + 1000 * (k % 20) : 0;
      cento.forEach((p) => { for (let i = 0; i < 100; i++) prendi(p + s + i, chi); });
      una.forEach((p) => prendi(p + s, chi));
    }
    if (parti > 1) ok(chi + ' si divide, e ogni parte ha le sue porte', /SPOSTA/.test(src) && /mio\(/.test(src));
  }
}
ok('ho trovato le prove che alzano un server', prove > 40, prove + ' prove');
ok('di ognuna so leggere la porta', !senza.length, senza.join(', ') || 'tutte');
ok('nessuna porta è di due prove', !doppie.length, [...new Set(doppie)].slice(0, 8).join(' — ') || di.size + ' porte');
ok('e stanno sotto quelle che il sistema prende per sé', Math.max(...di.keys()) < 32768, 'la più alta è ' + Math.max(...di.keys()));

console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
