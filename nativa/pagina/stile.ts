/* LO STILE DI OGNI ELEMENTO: le regole del sito, in cascata, coi valori già calcolati. */
import { FRAMES, REGOLE } from './foglio-generato';
import type { Dich } from './foglio-generato';
import type { Elemento } from './nodi';
import { corrisponde, leggi, segnaPremuti } from './selettori';
import type { Selettore } from './selettori';
import { colore, composto, conto, lunghezza, pezzi, sciogli } from './valori';
import type { Ambito, Lunghezza } from './valori';

interface Regola { peso: number; s: Selettore; media: string; d: Dich[]; n: number; u: number; su: string[] }
export interface Calcolato {
  [k: string]: any; vars: Record<string, string>; em: number; color: string; display: string;
  before?: Calcolato | undefined; after?: Calcolato | undefined; placeholder?: string | undefined;
}
export const schermo = { w: 390, h: 844, scuro: false, calmo: false, rem: 16, testo: 1, sicuro: { top: 0, bottom: 0, left: 0, right: 0 } };

/* ------------------------------------------------- le regole, per cercarle */
const perId = new Map<string, Regola[]>(), perClasse = new Map<string, Regola[]>(), perTag = new Map<string, Regola[]>(), resto: Regola[] = [];
const in_ = (m: Map<string, Regola[]>, k: string, r: Regola): void => { const l = m.get(k); if (l) l.push(r); else m.set(k, [r]); };
/* le classi che un antenato deve avere per forza: se lì sopra non ci sono, la regola non si prova neanche */
const chiede = (s: Selettore): string[] => { const o: string[] = []; for (let i = s.pezzi.length - 1; i > 0; i--) { if (s.pezzi[i]!.comb === '+' || s.pezzi[i]!.comb === '~') break; for (const k of s.pezzi[i - 1]!.classi) o.push(k); } return o; };
let quante = 0;
REGOLE.forEach(([sel, media, d], n) => { if (sel.includes(':active')) segnaPremuti(leggi(sel)); for (const s of leggi(sel)) { const u = s.pezzi[s.pezzi.length - 1]!, r: Regola = { peso: media === 'base' ? -1e9 + s.peso : s.peso, s, media: media === 'base' ? '' : media, d, n, u: quante++, su: chiede(s) }; if (u.id) in_(perId, u.id, r); else if (u.classi.length) in_(perClasse, u.classi[u.classi.length - 1]!, r); else if (u.tag) in_(perTag, u.tag, r); else resto.push(r); } });

const MEDIA = new Map<string, boolean>();
export function scordaMedia(): void { MEDIA.clear(); GIA = new WeakMap(); }
/* stesso genitore, stesse regole, stesso stile scritto a mano: è lo stesso stile, e non si ricalcola */
let GIA = new WeakMap<Calcolato, Map<string, Calcolato>>();
export function vale(q: string): boolean {
  let r = MEDIA.get(q); if (r !== undefined) return r;
  r = q.split(',').some((u) => u.split(/\band\b/).every((c) => {
    const m = /\(\s*([\w-]+)\s*(?::\s*([^)]+))?\)/.exec(c); if (!m) return !/print/.test(c);
    const v = (m[2] || '').trim(), px = parseFloat(v) * (/em$/.test(v) ? 16 : 1);
    /* ingrandire il testo è avere meno schermo: come con lo zoom di un browser, valgono le regole degli schermi stretti */
    const z = Math.max(1, schermo.testo), w = schermo.w / z, a = schermo.h / z;
    switch (m[1]) {
      case 'max-width': return w <= px; case 'min-width': return w >= px; case 'max-height': return a <= px; case 'min-height': return a >= px;
      case 'pointer': case 'any-pointer': return v === 'coarse'; case 'hover': case 'any-hover': return v === 'none';
      case 'prefers-color-scheme': return v === (schermo.scuro ? 'dark' : 'light'); case 'prefers-reduced-motion': return v === (schermo.calmo ? 'reduce' : 'no-preference');
      case 'orientation': return v === (schermo.w > schermo.h ? 'landscape' : 'portrait'); case 'display-mode': return v === 'standalone'; default: return false;
    }
  }));
  MEDIA.set(q, r); return r;
}
/* ------------------------------------------------------ le forme abbreviate */
const LATI = ['top', 'right', 'bottom', 'left'];
const quattro = (v: string[]): string[] => [v[0]!, v[1] ?? v[0]!, v[2] ?? v[0]!, v[3] ?? v[1] ?? v[0]!];
const STILI = /^(none|solid|dashed|dotted|double|hidden)$/;
type Coppie = [string, string][];
const ABBR: Record<string, (v: string) => Coppie> = {
  margin: (v) => quattro(pezzi(v, ' ')).map((x, i) => ['margin-' + LATI[i], x]), padding: (v) => quattro(pezzi(v, ' ')).map((x, i) => ['padding-' + LATI[i], x]), inset: (v) => quattro(pezzi(v, ' ')).map((x, i) => [LATI[i]!, x]),
  'margin-inline': (v) => { const p = pezzi(v, ' '); return [['margin-left', p[0]!], ['margin-right', p[1] ?? p[0]!]]; }, 'margin-block': (v) => { const p = pezzi(v, ' '); return [['margin-top', p[0]!], ['margin-bottom', p[1] ?? p[0]!]]; },
  'padding-inline': (v) => { const p = pezzi(v, ' '); return [['padding-left', p[0]!], ['padding-right', p[1] ?? p[0]!]]; }, 'padding-block': (v) => { const p = pezzi(v, ' '); return [['padding-top', p[0]!], ['padding-bottom', p[1] ?? p[0]!]]; }, 'inset-inline': (v) => { const p = pezzi(v, ' '); return [['left', p[0]!], ['right', p[1] ?? p[0]!]]; }, 'inset-block': (v) => { const p = pezzi(v, ' '); return [['top', p[0]!], ['bottom', p[1] ?? p[0]!]]; },
  border: (v) => LATI.flatMap((l) => ABBR['border-' + l]!(v)),
  'border-width': (v) => quattro(pezzi(v, ' ')).map((x, i) => ['border-' + LATI[i] + '-width', x]), 'border-style': (v) => quattro(pezzi(v, ' ')).map((x, i) => ['border-' + LATI[i] + '-style', x]), 'border-color': (v) => quattro(pezzi(v, ' ')).map((x, i) => ['border-' + LATI[i] + '-color', x]),
  'border-radius': (v) => quattro(pezzi(pezzi(v, '/')[0]!, ' ')).map((x, i) => [['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'][i]!, x]),
  flex: (v) => { if (v === 'none') return [['flex-grow', '0'], ['flex-shrink', '0'], ['flex-basis', 'auto']]; if (v === 'auto') return [['flex-grow', '1'], ['flex-shrink', '1'], ['flex-basis', 'auto']]; const p = pezzi(v, ' '), n = p.filter((x) => /^[\d.]+$/.test(x)), b = p.find((x) => !/^[\d.]+$/.test(x)); return [['flex-grow', n[0] ?? '1'], ['flex-shrink', n[1] ?? '1'], ['flex-basis', b ?? n[2] ?? '0%']]; },
  'flex-flow': (v) => pezzi(v, ' ').map((x) => [/wrap/.test(x) ? 'flex-wrap' : 'flex-direction', x]),
  gap: (v) => { const p = pezzi(v, ' '); return [['row-gap', p[0]!], ['column-gap', p[1] ?? p[0]!]]; }, overflow: (v) => { const p = pezzi(v, ' '); return [['overflow-x', p[0]!], ['overflow-y', p[1] ?? p[0]!]]; },
  'place-items': (v) => { const p = pezzi(v, ' '); return [['align-items', p[0]!], ['justify-items', p[1] ?? p[0]!]]; }, 'place-content': (v) => { const p = pezzi(v, ' '); return [['align-content', p[0]!], ['justify-content', p[1] ?? p[0]!]]; }, 'place-self': (v) => { const p = pezzi(v, ' '); return [['align-self', p[0]!], ['justify-self', p[1] ?? p[0]!]]; },
  'grid-column': (v) => { const p = pezzi(v, '/'); return [['grid-column-start', p[0]!], ['grid-column-end', p[1] ?? 'auto']]; }, 'grid-row': (v) => { const p = pezzi(v, '/'); return [['grid-row-start', p[0]!], ['grid-row-end', p[1] ?? 'auto']]; },
  background: (v) => { const g = pezzi(v, ','), u = g[g.length - 1]!, im = g.filter((x) => /gradient\(|url\(/.test(x)), c = pezzi(u, ' ').find((x) => !/gradient\(|url\(|^\d|^(no-repeat|repeat|center|top|left|cover|none|border-box|padding-box|content-box)$/.test(x) && x !== '/'); return [['background-color', c ?? 'transparent'], ['background-image', im.length ? im.join(', ') : 'none']]; },
  font: (v) => { if (v === 'inherit') return ['font-style', 'font-weight', 'font-size', 'line-height', 'font-family'].map((x) => [x, 'inherit']); const m = /^(.*?)\s*([\d.]+(?:px|em|rem)|calc\([^ ]*\)|\d+)(?:\s*\/\s*([\d.]+(?:px|em)?))?\s+(.+)$/.exec(v); if (!m) return []; const p = pezzi(m[1]!, ' '); return [['font-style', p.includes('italic') ? 'italic' : 'normal'], ['font-weight', p.find((x) => /^\d{3}$|bold/.test(x)) ?? '400'], ['font-size', m[2]!], ['line-height', m[3] ?? 'normal'], ['font-family', m[4]!]]; },
  transition: (v) => [['transition', v]], animation: (v) => [['animation-lista', v]], 'text-decoration': (v) => [['text-decoration-line', pezzi(v, ' ').filter((x) => /underline|line-through|none|inherit/.test(x)).join(' ') || 'none']]
};
for (const l of LATI) ABBR['border-' + l] = (v) => { if (v === 'inherit') return []; const p = pezzi(v, ' '), st = p.find((x) => STILI.test(x)), w = p.find((x) => /^[\d.]|^calc\(|^(thin|medium|thick)$/.test(x)), c = p.find((x) => x !== st && x !== w); return [['border-' + l + '-width', v === '0' ? '0' : w ?? '3px'], ['border-' + l + '-style', st ?? 'none'], ['border-' + l + '-color', c ?? 'currentcolor']]; };
/* i nomi lunghi che ognuna tocca: servono quando il valore ha dentro una variabile */
const LUNGHI: Record<string, string[]> = {}; for (const [k, v] of Object.entries({ margin: '1px', padding: '1px', inset: '1px', 'margin-inline': '1px', 'margin-block': '1px', 'padding-inline': '1px', 'padding-block': '1px', 'inset-inline': '1px', 'inset-block': '1px', border: '1px solid red', 'border-top': '1px solid red', 'border-right': '1px solid red', 'border-bottom': '1px solid red', 'border-left': '1px solid red', 'border-width': '1px', 'border-style': 'solid', 'border-color': 'red', 'border-radius': '1px', flex: '1', gap: '1px', overflow: 'auto', 'place-items': 'center', 'place-content': 'center', 'place-self': 'center', 'grid-column': '1', 'grid-row': '1', background: 'red', font: 'inherit', transition: 'x', animation: 'x', 'text-decoration': 'none' })) LUNGHI[k] = ABBR[k]!(v).map((x) => x[0]);

const EREDITA = ['color', 'font-size', 'font-weight', 'font-style', 'font-family', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'font-variant-numeric', 'text-transform', 'overflow-wrap', 'word-break', 'pointer-events', 'visibility', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
const EREDI = new Set(EREDITA);
const COLORI = /color$|^fill$|^stroke$/, LUNGHE = /^(margin|padding|top|right|bottom|left|width|height|min-|max-|flex-basis|row-gap|column-gap|letter-spacing|stroke-width|text-underline)|radius$|-width$/;
const PARZIALI = new Map<string, Coppie>();
type Vince = Record<string, { v: string; da?: string }>;
function metti(o: Vince, p: string, v: string): void {
  const f = ABBR[p]; if (!f) { o[p] = { v }; return; }
  if (v.includes('var(')) { const l = LUNGHI[p]; if (l) { for (const n of l) o[n] = { v, da: p }; return; } }
  const k = p + '|' + v; let c = PARZIALI.get(k); if (!c) PARZIALI.set(k, c = f(v)); for (const [n, x] of c) o[n] = { v: x };
}
/* le classi degli antenati, mentre si scende: le tiene chi ricalcola la pagina (Proiezione.tsx) */
let sopra: Map<string, number> | null = null;
const conta = (e: Elemento): void => { for (const k of e.classi) sopra!.set(k, (sopra!.get(k) || 0) + 1); };
export function apriDiscesa(e: Elemento): void { sopra = new Map(); for (let p = e.parentElement; p; p = p.parentElement) conta(p); }
export function chiudiDiscesa(): void { sopra = null; }
export const scendi = (e: Elemento): void => { if (sopra) conta(e); };
export function torna(e: Elemento): void { if (sopra) for (const k of e.classi) { const n = sopra.get(k)! - 1; if (n) sopra.set(k, n); else sopra.delete(k); } }
const puo = (l: string[]): boolean => { if (!sopra) return true; for (const k of l) if (!sopra.has(k)) return false; return true; };
function raccogli(e: Elemento): Regola[] {
  const o: Regola[] = [], prova = (l: Regola[] | undefined): void => { if (l) for (const r of l) if ((!r.su.length || puo(r.su)) && (!r.media || vale(r.media)) && corrisponde(e, r.s)) o.push(r); };
  if (e.attr.has('id')) prova(perId.get(e.id)); for (const c of e.classi) prova(perClasse.get(c)); prova(perTag.get(e.localName)); prova(resto);
  return o.sort((a, b) => a.peso - b.peso || a.n - b.n);
}
export function ambito(c: Calcolato): Ambito { return { em: c.em, rem: schermo.rem, vw: schermo.w, vh: schermo.h, colore: c.color, v: (n) => c.vars[n], sicuro: schermo.sicuro }; }
const RADICE: Calcolato = { vars: {}, em: 16, color: 'rgba(0, 0, 0, 1)', display: 'block', 'font-size': 16, 'font-weight': '400', 'line-height': 'normal', 'text-align': 'left', 'white-space': 'normal' };

function risolvi(regole: Regola[], linea: Record<string, string> | null, padre: Calcolato, svg: boolean, attr?: Record<string, string>): Calcolato {
  const o: Vince = {}, vars: Record<string, string> = {}; let ha = false;
  if (attr) for (const k in attr) o[k] = { v: attr[k]! };
  const passa = (forte: number): void => { for (const r of regole) for (const [p, v, f] of r.d) if (f === forte) { if (p.startsWith('--')) { vars[p] = v; ha = true; } else metti(o, p, v); } };
  passa(0);
  if (linea) for (const p in linea) { const v = linea[p]!; if (p.startsWith('--')) { vars[p] = v; ha = true; } else metti(o, p, v); }
  passa(1);
  const c: Calcolato = { vars: ha ? Object.assign(Object.create(padre.vars), vars) : padre.vars, em: padre.em, color: padre.color, display: 'inline' };
  for (const k of EREDITA) if (padre[k] !== undefined) c[k] = padre[k];
  const a = ambito(c); a.em = padre.em;
  const val = (k: string): string | undefined => {
    const x = o[k]; if (!x) return undefined; let v: string | undefined = x.v;
    if (v.includes('var(')) { v = sciogli(v, a); if (v === undefined) return undefined; if (x.da) { const q = ABBR[x.da]!(v).find((y) => y[0] === k); v = q ? q[1] : undefined; } }
    if (v === 'inherit' || (v === 'unset' && EREDI.has(k))) return '\u0001'; if (v === 'initial' || v === 'unset' || v === 'revert') return undefined; return v;
  };
  const fs = val('font-size'); if (fs && fs !== '\u0001') { const n = lunghezza(fs, a); c.em = typeof n === 'number' ? n : typeof n === 'string' && n.endsWith('%') ? padre.em * parseFloat(n) / 100 : padre.em; } c['font-size'] = c.em; a.em = c.em;
  const col = val('color'); if (col && col !== '\u0001') c.color = colore(col, a) ?? c.color; a.colore = c.color;
  for (const k in o) {
    if (k === 'font-size' || k === 'color') continue;
    const v = val(k); if (v === undefined) { if (EREDI.has(k) && o[k]!.v === 'initial') delete c[k]; continue; } if (v === '\u0001') { if (padre[k] !== undefined) c[k] = padre[k]; continue; }
    if (k === 'line-height') { c[k] = /^[\d.]+$/.test(v) ? +v : v === 'normal' ? v : (lunghezza(v, a) as number) / c.em; const t = lunghezza(v, a); if (typeof t === 'string' && t.endsWith('%')) c[k] = parseFloat(t) / 100; else if (!/^[\d.]+$/.test(v) && typeof t === 'number') c[k] = t + 'px'; }
    else if (COLORI.test(k)) c[k] = v === 'none' ? 'none' : colore(v, a) ?? (v.startsWith('url') ? v : undefined);
    else if (LUNGHE.test(k)) c[k] = /content$/.test(v) ? v : lunghezza(v, a);
    else if (k === 'box-shadow' || k === 'background-image' || k === 'filter' || k === 'backdrop-filter' || k === 'clip-path' || k === 'background-size' || k === 'background-position') c[k] = v === 'none' ? undefined : /url\(/.test(v) ? v : composto(v, a);
    else if (k === 'opacity' || k === 'z-index' || k === 'flex-grow' || k === 'flex-shrink' || k === 'order') { const n = conto(v, a); c[k] = n ? (n.pc ? n.pc / 100 : n.n) : v; }
    else c[k] = v.replace(/^(un)?safe /, '');
  }
  if (svg && o['font-size'] === undefined) { /* il testo nei grafici prende la misura dall'attributo */ }
  return c;
}
/* gli attributi di un disegno valgono come stile, ma pesano meno di ogni regola */
const DISEGNO = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'text-anchor', 'stroke-dasharray', 'stroke-dashoffset', 'fill-opacity', 'stroke-opacity', 'stop-color', 'stop-opacity', 'color', 'visibility'];
export function calcola(e: Elemento, padre: Calcolato | null): Calcolato {
  const p = padre || RADICE, r = raccogli(e), svg = e.namespaceURI.endsWith('svg');
  let attr: Record<string, string> | undefined; if (svg) { attr = {}; for (const k of DISEGNO) { const v = e.attr.get(k); if (v !== undefined) attr[k] = v; } }
  let m = GIA.get(p); if (!m) GIA.set(p, m = new Map()); let k = svg ? 's' : ''; for (const x of r) k += x.u + ','; const linea = e.style.dati; for (const x in linea) k += x + ':' + linea[x] + ';'; if (attr) for (const x in attr) k += x + '=' + attr[x] + ';';
  const gia = m.get(k); if (gia) return gia; const c = intero(r, linea, p, svg, attr); if (m.size > 400) m.clear(); m.set(k, c); return c;
}
function intero(r: Regola[], linea: Record<string, string>, p: Calcolato, svg: boolean, attr?: Record<string, string>): Calcolato {
  const c = risolvi(r.filter((x) => !x.s.pseudo), linea, p, svg, attr);
  if (!r.some((x) => x.s.pseudo)) return c;
  for (const q of ['before', 'after'] as const) { const l = r.filter((x) => x.s.pseudo === q); if (l.length) { const x = risolvi(l, null, c, false); if (x.content && x.content !== 'none' && x.content !== 'normal') c[q] = x; } }
  if (r.some((x) => x.s.pseudo === 'first-letter')) c['prima-maiuscola'] = true;
  const ph = r.filter((x) => x.s.pseudo === 'placeholder'); if (ph.length) c.placeholder = risolvi(ph, null, c, false).color;
  return c;
}
export const haDipendenti = (e: Elemento): string => { let s = ''; const g = (l: Regola[] | undefined): void => { if (l) for (const r of l) if (r.s.ha) s += corrisponde(e, r.s) ? 1 : 0; }; for (const c of e.classi) g(perClasse.get(c)); g(perTag.get(e.localName)); if (e.attr.has('id')) g(perId.get(e.id)); g(resto); return s; };
/* le regole col :has() dentro a un antenato («.a:has(.b) .c») si vedono dalla classe di chi lo porta */
export const PORTANO_HA = new Set<string>(); for (const [s] of REGOLE) for (const x of leggi(s)) if (x.ha) for (const p of x.pezzi) for (const k of p.classi) PORTANO_HA.add(k);
export { FRAMES }; export type { Lunghezza };
