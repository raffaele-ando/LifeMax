/* LE MISURE — una scala sola, e niente fuori dalla scala senza un perché.

   Nasce dalla revisione del sistema (dicembre 2026): `app.css` aveva una
   trentina di grandezze di carattere coi mezzi pixel, un centinaio di pesi e
   ottanta raggi scritti a numero, mentre docs/design.md diceva che non ce n'erano.
   Nessuna prova leggeva il foglio; questa sì.

   Le eccezioni sono di due tipi: le famiglie di `ESENTI` (griglie orarie,
   grafici, la miniatura dell'app nel primo avvio, dove la misura è il dato) e
   la singola regola col suo motivo, scritto in un commento `misura: …` nella
   stessa regola.

   node prove/design/misure.ts */
/* ALTRO DA SAPERE

   la scala delle misure letta nel foglio: caratteri, pesi, spazi, raggi, cornici e
   interlinee sono token definiti una volta sola, e chi ne esce porta scritto il motivo.
   Non apre l'app. */
import { foglioDiStile } from '../comune/dove.ts';
import fs from 'fs';
import path from 'path';
import postcss from 'postcss';
const S = path.join(import.meta.dirname, '..', '..', 'src');
const css = postcss.parse(foglioDiStile());
const ESENTI = /\.(tl-|wk-|me-|an-mese|lm-|bv-ant|trasc-|festa|gio-so-drop)/;
let guai = 0;
const ok = (n, l) => { if (l.length) guai++; console.log('  ' + (l.length ? 'KO  ' : 'ok  ') + n + (l.length ? '  → ' + l.length + ' · ' + l.slice(0, 12).join(' | ') : '')); };
const F = { caratteri: [], pesi: [], spazi: [], raggi: [], bordi: [], ritmo: [], doppi: [] };
const token = {};
css.walkDecls((d) => {
  const r: any = d.parent, sel = (r.selector || '').replace(/\s+/g, ' '), dove = d.source.start.line + ' ' + sel.slice(0, 40) + ' ' + d.value.slice(0, 40), p = d.prop, v = d.value;
  if (p.startsWith('--')) { if (/^--(s\d|f-|r-|i-|l-|peso-)/.test(p) && !/data-skin/.test(sel)) (token[p] = token[p] || []).push(d.source.start.line); return; }
  if (r.some((c) => c.type === 'comment' && /misura:/.test(c.text))) return;
  if (p === 'font-size' && /\d(px|em|rem)/.test(v) && !/clamp/.test(v)) F.caratteri.push(dove);
  if (p === 'font-weight' && /^\d/.test(v)) F.pesi.push(dove);
  if ((p === 'line-height' && /^\d/.test(v) && v !== '1' && !/px/.test(v)) || (p === 'letter-spacing' && /[1-9]/.test(v) && !/var/.test(v))) F.ritmo.push(dove);
  if (ESENTI.test(sel)) return;
  if (p === 'border-radius' && /(^|[^\d.])([4-9]|\d\d)(\.\d+)?px/.test(v)) F.raggi.push(dove);
  if (/^(border(-\w+)?|outline)$/.test(p) && /(^|\s)(\d*\.\d+|[3-9])px/.test(v)) F.bordi.push(dove);
  if (/^(gap|row-gap|column-gap|padding|margin)(-\w+)?$/.test(p)) {
    const n = (v.replace(/env\([^)]*\)/g, '').match(/-?\d*\.?\d+px/g) || []).map((x) => Math.abs(parseFloat(x)));
    if (n.some((x) => ![0, 2, 4, 8, 12, 16, 24, 32, 40].includes(x) && !(x > 40 && x % 4 === 0))) F.spazi.push(dove);
  }
});
for (const k in token) if (token[k].length > 1) F.doppi.push(k + ' alle righe ' + token[k].join(', '));
/* e gli stili scritti a mano dentro le schermate */
const mano = [];
(function gira(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'lab') gira(q); continue; } if (!/\.tsx?$/.test(f.name)) continue;
  fs.readFileSync(q, 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/style=("[^"]*"|\{\{[^}]*\}\})/g)) { const n = m[1].match(/(?:padding|margin|gap|font-?size)[^;,}]*?(\d+(?:\.\d+)?)px/i); if (n && ![0, 2, 4, 8, 12, 16, 24, 32, 40].includes(+n[1])) mano.push(f.name + ':' + (i + 1) + ' ' + m[1].slice(0, 40)); } }); } })(S);
console.log('UNA SCALA SOLA');
ok('ogni carattere è un token --f-*', F.caratteri);
ok('ogni peso è uno dei quattro', F.pesi);
ok('interlinea e spaziatura vengono dai tre passi', F.ritmo);
ok('ogni spazio sta su 0/2/4/8/12/16/24/32/40', F.spazi);
ok('ogni raggio è un token --r-*', F.raggi);
ok('le cornici sono da 1 o da 2', F.bordi);
ok('ogni misura è definita una volta sola', F.doppi);
ok('nessuna misura fuori scala scritta a mano nelle schermate', mano);
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
