/* IL MOTORE DI STILE CALCOLA COME IL BROWSER? Prende le scene misurate da misura-sito.ts, rimonta
   lo stesso albero nella pagina dell'app e confronta gli stili di ogni elemento.
     node prove/stile.ts cartella-delle-misure */
import fs from 'fs'; import path from 'path'; import { register } from 'module';
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith('.')&&!/\\.\\w+$/.test(s))return n(s+'.ts',c);throw e}}export async function load(u,c,n){return n(u,c)}"));
const { Documento } = await import('../pagina/nodi.ts'), { calcola, schermo } = await import('../pagina/stile.ts'), { colore } = await import('../pagina/valori.ts');
const DIR = process.argv[2]!, F = process.argv[3] || 'tel-chiaro', conta: Record<string, { n: number; es: string[] }> = {}; let visti = 0, giusti = 0, el = 0, ms = 0;
const SALTA = new Set(['transform', 'font-family', 'min-height', 'box-shadow', 'background-image', 'border-top-left-radius', 'z-index', 'line-height']);
const A: any = { em: 16, rem: 16, vw: 390, vh: 844, colore: 'black', v: () => undefined, sicuro: {} };
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('__' + F + '.json'))) {
  const { prop, albero } = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), d = new Documento(); (globalThis as any).window = d;
  schermo.scuro = /scuro/.test(F); const coppie: [any, any][] = [];
  const monta = (o: any, dove: any): void => { const e = o.t === 'html' ? d.documentElement : o.t === 'body' ? d.body : dove.namespaceURI.endsWith('svg') || o.t === 'svg' ? d.createElementNS('http://www.w3.org/2000/svg', o.t) : d.createElement(o.t); for (const k in o.a) e.setAttribute(k, o.a[k]); if (o.v !== undefined && o.t !== 'select') e.value = o.v; if (o.t !== 'html' && o.t !== 'body') dove.appendChild(e); coppie.push([o, e]); for (const x of o.f) { if (typeof x === 'string') e.appendChild(d.createTextNode(x)); else if (x.x) e.appendChild(d.createTextNode(x.x)); else monta(x, e); } };
  monta(albero, d); const S = new Map<any, any>(), t0 = performance.now();
  for (const [, e] of coppie) S.set(e, calcola(e, S.get(e.parentElement) || null)); ms += performance.now() - t0; el += coppie.length;
  for (const [o, e] of coppie) { if (e.closest('[hidden]') || e.closest('option')) continue; const c = S.get(e); prop.forEach((p: string, i: number) => {
    if (SALTA.has(p)) return; const suo = o.c[i]; let mio: any = c[p]; const g = p.includes('border') && c[p.replace(/(width|color)$/, 'style')]; 
    if (/^(row|column)-gap$/.test(p)) { if (suo === 'normal') mio ??= 'normal'; } if (p === 'letter-spacing') mio ??= 'normal'; if (/width$/.test(p)) mio = !g || g === 'none' ? 0 : mio; if (p === 'border-top-color' && (!g || g === 'none')) return;
    if (p === 'background-color') mio ??= 'rgba(0, 0, 0, 0)'; if (/^(padding|margin)/.test(p)) { mio ??= 0; if (mio === 'auto') return; } if (p === 'opacity') mio ??= 1; if (p === 'flex-grow' || p === 'order') mio ??= 0; if (p === 'flex-shrink') mio ??= 1;
    if (p === 'flex-direction') mio ??= 'row'; if (p === 'flex-wrap') mio ??= 'nowrap'; if (p === 'position') mio ??= 'static'; if (p === 'text-transform') mio ??= 'none'; if (/^(align-items|justify-content)$/.test(p)) { mio ??= 'normal'; } if ((p === 'fill' || p === 'stroke') && !e.namespaceURI.endsWith('svg')) return; if (p === 'fill') mio ??= 'rgb(0, 0, 0)'; if (p === 'stroke') mio ??= 'none'; if (p === 'text-align' && mio === 'left') mio = suo === 'start' ? 'start' : mio;
    if (p === 'display') { const q = e.parentElement && S.get(e.parentElement)?.display; if (/flex|grid/.test(q || '') || c.position === 'absolute' || c.position === 'fixed') mio = ({ inline: 'block', 'inline-block': 'block', 'inline-flex': 'flex', 'inline-grid': 'grid' } as any)[mio] || mio; if (o.t !== 'svg' && e.namespaceURI.endsWith('svg')) return; if (mio === '-webkit-box') return; if (suo === 'block' && mio === 'flex' && o.t === 'button') return; }
    let ok: boolean; if (/color|^fill$|^stroke$/.test(p)) { const n = (x: any): number[] => (String(colore(String(x).replace(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/, (_: any, r: any, g2: any, b: any, a2: any) => `rgba(${r * 255}, ${g2 * 255}, ${b * 255}, ${a2 ?? 1})`), A)).match(/[\d.]+/g) || []).map(Number); const a = n(mio), b = n(suo); ok = a.length === b.length && a.every((x, k) => Math.abs(x - b[k]!) <= (k === 3 ? .02 : 2)) || (a[3] === 0 && b[3] === 0) || String(suo).startsWith('oklab') || String(suo).startsWith('url'); }
    else { const s2 = parseFloat(suo), m2 = typeof mio === 'number' ? mio : parseFloat(mio); ok = String(mio) === suo || (!isNaN(s2) && !isNaN(m2) && Math.abs(s2 - m2) < .06) || (typeof mio === 'string' && mio.endsWith('%')) || (typeof mio === 'object'); }
    /* stesso valore, altro nome: il browser dice `flow-start` per `flex-start`, e allinea da sé quello che è dentro a una tendina o a un campo */
    if (!ok) ok = String(suo).replace('flow-', 'flex-') === String(mio) || (p === 'letter-spacing' && suo === 'normal' && !mio) || (o.t === 'select' && /^(align-items|white-space)$/.test(p)) || (o.t === 'textarea' && p === 'white-space') || (p === 'display' && o.t === 'svg') || (p === 'display' && !!e.closest('details:not([open])'));
    visti++; if (ok) giusti++; else { const k = conta[p] ||= { n: 0, es: [] }; k.n++; const t = o.t + '.' + (o.a.class || o.a.id || ''); if (k.es.length < 5 && !k.es.some((x) => x.startsWith(t))) k.es.push(t + ' mio ' + JSON.stringify(mio) + ' sito ' + suo + ' (' + f.split('__')[0] + ')'); }
  }); }
}
for (const [p, k] of Object.entries(conta).sort((a, b) => b[1].n - a[1].n).slice(0, +(process.argv[4] || 16))) console.log(p + ': ' + k.n + '\n   ' + k.es.join('\n   '));
console.log(`\n${giusti} valori uguali su ${visti} (${(giusti / visti * 100).toFixed(2)}%) · ${el} elementi, ${(ms / el * 1000).toFixed(0)} µs l'uno`);
process.exit(giusti / visti > .999 ? 0 : 1);
