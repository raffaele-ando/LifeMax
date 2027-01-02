/* LE PAROLE DELL'APP: nessun testo che si vede parla di browser, di pagina da ricaricare o di schermata
   Home. Legge ../src con il lettore di Babel, lo stesso che costruisce l'app, quindi i commenti non contano.
   node prove/parole.ts */
import { readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path'; import { createRequire } from 'node:module';
const r = createRequire(import.meta.url), { parseSync, traverse } = r('@babel/core') as any, { PAROLE, FUORI, parola } = r('../parole-app.js') as { PAROLE: string[][]; FUORI: string[][]; parola(t: string): string };
const SRC = join(import.meta.dirname, '..', '..', 'src'), testi: [string, string][] = [];
for (const f of readdirSync(SRC, { recursive: true }) as string[]) {
  if (!/\.tsx?$/.test(f) || /\.d\.ts$/.test(f)) continue; const albero = parseSync(readFileSync(join(SRC, f), 'utf8'), { filename: f, configFile: false, babelrc: false, parserOpts: { plugins: ['typescript', ...(/x$/.test(f) ? ['jsx'] : [])] } });
  const metti = (t: string): void => { testi.push([f.replace(/\\/g, '/'), t]); }; traverse(albero, { StringLiteral(p: any) { metti(p.node.value); }, JSXText(p: any) { metti(p.node.value); }, TemplateElement(p: any) { metti(p.node.value.cooked || ''); } });
}
let ko = 0; const no = (t: string): void => { ko++; console.log('  KO  ' + t); };
for (const [da] of PAROLE) if (!testi.some(([, t]) => t.includes(da!))) no('«' + da + '» non c’è più nel sito: aggiorna parole-app.js');
for (const [f, t] of testi) { const d = parola(t); if (/ /.test(d.trim()) && /\b(browser|ricarica(re)? la pagina|schermata home)\b/i.test(d) && !FUORI.some(([q]) => f.startsWith(q!) || d.includes(q!))) no(f + ': ' + d.trim().slice(0, 160)); }
console.log(ko ? `\n>>> ${ko} PROBLEMI` : `>>> TUTTO A POSTO (${testi.length} testi, ${PAROLE.length} cambiati)`); process.exit(ko ? 1 : 0);
