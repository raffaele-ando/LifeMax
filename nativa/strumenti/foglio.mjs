/* IL FOGLIO DI STILE DEL SITO, in una forma che l'app legge in fretta.
   Prende ../src/stile nell'ordine del sito (token.css, poi indice.css) e scrive
   pagina/foglio-generato.ts. Non si tocca a mano: `npm run foglio`.
   Salta quello che su Android non c'è: il passaggio del mouse, le barre di
   scorrimento, i prefissi, l'angolo continuo che qui disegna un altro pezzo. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const QUI = path.dirname(fileURLToPath(import.meta.url)), SRC = path.join(QUI, '../../src/stile');
const postcss = createRequire(path.join(QUI, '../../package.json'))('postcss');
const ordine = ['token.css', ...[...fs.readFileSync(path.join(SRC, 'indice.css'), 'utf8').matchAll(/@import '\.\/([^']+)'/g)].map((m) => m[1])];
const BASE = `
html, body, div, main, aside, section, header, footer, nav, article, form, p, h1, h2, h3, h4, ul, ol, li, details, summary, pre, figure, fieldset, blockquote { display: block }
head, script, style, option, title, template, datalist { display: none }
button, input, select, textarea { display: inline-block }
button { text-align: center; padding: 1px 6px; }
b, strong, h1, h2, h3, h4 { font-weight: 700 }
h1 { font-size: 2em; margin: .67em 0 } h2 { font-size: 1.5em; margin: .83em 0 } h3 { font-size: 1.17em; margin: 1em 0 } h4 { margin: 1.33em 0 }
p, ul, ol, pre { margin: 1em 0 } ul, ol { padding-left: 40px } pre { white-space: pre }
small { font-size: .8333em } em, i { font-style: italic } code, kbd, pre { font-family: monospace; font-size: .8125em }
a { text-decoration: underline } hr { border-top: 1px solid }
details:not([open]) > :not(summary) { display: none }
[hidden] { display: none }
svg, img { display: inline-block }
input, textarea { text-align: left }
`;
const REGOLE = [], FRAMES = {}, SALTA = /^(-webkit-|-moz-|cursor|outline|will-change|contain$|color-scheme|scrollbar|overscroll|user-select|appearance|resize|list-style|font-feature|text-wrap|text-rendering|object-fit|overflow-anchor|print|page-break)/;
const dich = (r) => { const o = []; r.each((d) => { if (d.type === 'decl' && (d.prop.startsWith('--') || !SALTA.test(d.prop))) o.push([d.prop, d.value.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim(), d.important ? 1 : 0]); }); return o; };
function giu(n, media) {
  n.each((x) => {
    if (x.type === 'atrule') {
      if (x.name === 'keyframes') { const f = {}; x.walkRules((r) => { for (const s of r.selectors) f[s === 'from' ? '0%' : s === 'to' ? '100%' : s] = Object.fromEntries(dich(r).map((d) => [d[0], d[1]])); }); FRAMES[x.params.trim()] = f; }
      else if (x.name === 'media') { if (!/print/.test(x.params)) giu(x, media ? media + ' and ' + x.params : x.params); }
      else if (x.name === 'supports') { if (!/^not/.test(x.params.trim())) giu(x, media); }
      return;
    }
    if (x.type !== 'rule') return;
    const s = x.selectors.filter((s) => !/:hover|::-webkit|::selection|::-moz|::marker/.test(s.replace(/:not\([^)]*:hover[^)]*\)/g, ''))), d = dich(x);
    if (s.length && d.length) REGOLE.push([s.join(', ').replace(/\s+/g, ' '), media, d]);
  });
}
giu(postcss.parse(BASE), ''); for (const r of REGOLE) r[1] = 'base';
for (const f of ordine) giu(postcss.parse(fs.readFileSync(path.join(SRC, f), 'utf8')), '');
giu(postcss.parse(fs.readFileSync(path.join(QUI, '../stile-app.css'), 'utf8')), '');
const testo = '/* Generato da strumenti/foglio.mjs: non si tocca a mano. */\n/* eslint-disable */\nexport type Dich = [string, string, number];\nexport const REGOLE: [string, string, Dich[]][] = [\n' + REGOLE.map((r) => JSON.stringify(r)).join(',\n') + '\n] as any;\nexport const FRAMES: Record<string, Record<string, Record<string, string>>> = ' + JSON.stringify(FRAMES) + ';\n';
const dove = path.join(QUI, '../pagina/foglio-generato.ts');
if (process.argv.includes('--controlla')) { const ok = fs.readFileSync(dove, 'utf8') === testo; console.log(ok ? 'il foglio è quello del sito' : 'IL FOGLIO È VECCHIO: npm run foglio'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(dove, testo); console.log(REGOLE.length + ' regole, ' + Object.keys(FRAMES).length + ' animazioni, ' + Math.round(testo.length / 1024) + ' KB');
