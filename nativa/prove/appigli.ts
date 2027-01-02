/* GLI APPIGLI: tutto quello che il codice del sito chiede al browser (`window.x`, `navigator.x`) c'è anche
   nell'app? Un nome che manca non si vede: l'app va avanti e quel pezzo non fa niente.
   node prove/appigli.ts             guarda il codice, in un secondo
   `APPIGLI` lo usa dito.ts, che li cerca nell'app che gira: un nome può stare nel testo e non nella finestra */
import { readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path'; import { createRequire } from 'node:module';
const { parseSync, traverse } = createRequire(import.meta.url)('@babel/core') as any, QUI = join(import.meta.dirname, '..'), SRC = join(QUI, '..', 'src');
const qua = ['piattaforma', 'pagina'].flatMap((d) => readdirSync(join(QUI, d)).filter((f) => /\.tsx?$/.test(f) && !/generat/.test(f)).map((f) => readFileSync(join(QUI, d, f), 'utf8'))).join('\n') + readFileSync(join(QUI, 'avvio.js'), 'utf8');
/* li mette il sito stesso, o li controlla prima di usarli */
const SUOI = /^(LM|ICO$|__|opener$)/, FACOLTATIVI = new Set(['storage', 'setAppBadge', 'clearAppBadge', 'userAgentData', 'connection', 'deviceMemory', 'hardwareConcurrency', 'webkitAudioContext', 'locks']);
const chiesti = new Map<string, string>();
for (const f of readdirSync(SRC, { recursive: true }) as string[]) { if (!/\.tsx?$/.test(f) || /\.d\.ts$|^(lab|sw)[\\/]|trasloco/.test(f)) continue; const a = parseSync(readFileSync(join(SRC, f), 'utf8'), { filename: f, configFile: false, babelrc: false, parserOpts: { plugins: ['typescript', ...(/x$/.test(f) ? ['jsx'] : [])] } });
  const v = (p: any): void => { const o = p.node.object, k = p.node.property; if (!p.node.computed && o.type === 'Identifier' && (o.name === 'window' || o.name === 'navigator') && !p.scope.hasBinding(o.name, true)) chiesti.set(o.name + '.' + k.name, f); }; traverse(a, { MemberExpression: v, OptionalMemberExpression: v }); }
const serve = [...chiesti].filter(([k]) => { const n = k.split('.')[1]!; return !SUOI.test(n) && !FACOLTATIVI.has(n); }); export const APPIGLI = serve.map(([k]) => k);
const manca = [...chiesti].filter(([k]) => { const n = k.split('.')[1]!; return !SUOI.test(n) && !FACOLTATIVI.has(n) && !new RegExp('\\b' + n + '\\b').test(qua); });
if (process.argv[1]?.endsWith('appigli.ts')) { for (const [k, f] of manca) console.log('  KO  ' + k + ' non c’è nell’app (lo usa ' + f + ')'); console.log(manca.length ? `\n>>> ${manca.length} PROBLEMI` : `>>> TUTTO A POSTO (${chiesti.size} appigli)`); process.exit(manca.length ? 1 : 0); }
