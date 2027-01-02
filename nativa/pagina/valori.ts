/* I VALORI DEL CSS: variabili, calcoli, colori. Da «calc(var(--s4) * 2)» a 32.
   Una lunghezza esce come numero di pixel, come «50%», o come { px, pc } quando le
   mescola: quella la scioglie chi conosce la misura del contenitore. */
export type Lunghezza = number | string | { px: number; pc: number };
export interface Ambito { em: number; rem: number; vw: number; vh: number; colore: string; v: (nome: string) => string | undefined; sicuro: { top: number; bottom: number; left: number; right: number } }

export function pezzi(s: string, sep: ',' | ' ' | '/'): string[] {
  const o: string[] = []; let p = 0, t = '';
  for (const c of s) {
    if (c === '(') p++; else if (c === ')') p--;
    if (!p && (sep === ' ' ? /\s/.test(c) : c === sep)) { if (sep !== ' ' || t) o.push(t.trim()); t = ''; } else t += c;
  }
  if (t.trim()) o.push(t.trim()); return o;
}
/* mette i valori al posto delle variabili; se una manca e non ha ripiego, niente */
export function sciogli(s: string, a: Ambito, giro = 0): string | undefined {
  let i: number; if (giro > 24) return undefined;
  while ((i = s.indexOf('var(')) >= 0) {
    let p = 0, j = i + 3; for (; j < s.length; j++) { if (s[j] === '(') p++; else if (s[j] === ')' && !--p) break; }
    const d = s.slice(i + 4, j), k = d.indexOf(','), nome = (k < 0 ? d : d.slice(0, k)).trim(), rip = k < 0 ? undefined : d.slice(k + 1).trim();
    let v = a.v(nome); if (v !== undefined) v = sciogli(v, a, giro + 1); if (v === undefined && rip !== undefined) v = sciogli(rip, a, giro + 1);
    if (v === undefined) return undefined;
    s = s.slice(0, i) + v + s.slice(j + 1);
  }
  return s;
}
/* ------------------------------------------------------------- i conti */
type N = { n: number; pc: number; u: string };
const somma = (a: N, b: N, k: number): N => ({ n: a.n + k * b.n, pc: a.pc + k * b.pc, u: a.u || b.u });
function unita(n: number, u: string, a: Ambito): N {
  switch (u) {
    case '': return { n, pc: 0, u: '' }; case '%': return { n: 0, pc: n, u: 'px' };
    case 'px': return { n, pc: 0, u: 'px' }; case 'em': return { n: n * a.em, pc: 0, u: 'px' }; case 'rem': return { n: n * a.rem, pc: 0, u: 'px' };
    case 'ch': return { n: n * a.em * .56, pc: 0, u: 'px' }; case 'ex': return { n: n * a.em * .52, pc: 0, u: 'px' }; case 'pt': return { n: n * 4 / 3, pc: 0, u: 'px' };
    case 'vw': case 'dvw': case 'svw': return { n: n * a.vw / 100, pc: 0, u: 'px' }; case 'dvh': case 'svh': /* la pagina comincia sotto alla barra di stato, come nel browser */ return { n: n * (a.vh - a.sicuro.top) / 100, pc: 0, u: 'px' }; case 'vh': case 'lvh': return { n: n * a.vh / 100, pc: 0, u: 'px' };
    case 'vmin': return { n: n * Math.min(a.vw, a.vh) / 100, pc: 0, u: 'px' }; case 'vmax': return { n: n * Math.max(a.vw, a.vh) / 100, pc: 0, u: 'px' };
    case 's': return { n: n * 1000, pc: 0, u: 'ms' }; case 'ms': return { n, pc: 0, u: 'ms' };
    case 'turn': return { n: n * 360, pc: 0, u: 'deg' }; case 'rad': return { n: n * 180 / Math.PI, pc: 0, u: 'deg' };
    default: return { n, pc: 0, u };
  }
}
export function conto(s: string, a: Ambito): N | undefined {
  const t = s.match(/[a-z-]+\(|[()*/,]|[+-](?=\s)|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|[a-z]+)?|[a-z-]+/gi); if (!t) return undefined;
  let i = 0, male = false;
  const fattore = (): N => {
    const x = t[i++]; if (x === undefined) { male = true; return { n: 0, pc: 0, u: '' }; }
    if (x === '(' || x === 'calc(') { const r = espr(); i++; return r; }
    if (/^(min|max|clamp)\($/.test(x)) { const l = [espr()]; while (t[i] === ',') { i++; l.push(espr()); } i++; const g = (q: N): number => q.n + q.pc * a.vw / 100, m = (k: 1 | -1, r: N[]): N => r.reduce((b, c) => (k * (g(c) - g(b)) > 0 ? c : b)); return x === 'min(' ? m(-1, l) : x === 'max(' ? m(1, l) : m(1, [l[0] as N, m(-1, [l[1] as N, l[2] as N])]); }
    if (x === 'env(') { const nome = t[i++] || ''; let rip: N = { n: 0, pc: 0, u: 'px' }; if (t[i] === ',') { i++; rip = espr(); } i++; const k = /(top|bottom|left|right)$/.exec(nome); return k ? { n: a.sicuro[k[1] as 'top'], pc: 0, u: 'px' } : rip; }
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|[a-z]*)$/i.exec(x); if (!m) { male = true; return { n: 0, pc: 0, u: '' }; }
    return unita(+(m[1] as string), (m[2] || '').toLowerCase(), a);
  };
  const termine = (): N => { let r = fattore(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], f = fattore(); if (o === '*') { const k = r.u ? f.n : r.n, v = r.u ? r : f; r = { n: v.n * k, pc: v.pc * k, u: v.u }; } else r = { n: r.n / f.n, pc: r.pc / f.n, u: r.u }; } return r; };
  const espr = (): N => { let r = termine(); while (t[i] === '+' || t[i] === '-') { const o = t[i++]; r = somma(r, termine(), o === '+' ? 1 : -1); } return r; };
  const r = espr(); return male || i < t.length ? undefined : r;
}
const MEMO = new Map<string, Lunghezza | undefined>();
export function lunghezza(s: string, a: Ambito): Lunghezza | undefined {
  if (s === 'auto' || s === 'none' || s === 'normal') return s;
  if (s === '0') return 0;
  const k = /em|ch|ex|v[wh]|vm|%|env/.test(s) ? '' : s; if (k && MEMO.has(k)) return MEMO.get(k);
  const c = conto(s, a), r = !c ? undefined : c.pc && c.n ? { px: c.n, pc: c.pc } : c.pc ? c.pc + '%' : c.n;
  if (k) MEMO.set(k, r); return r;
}
/* ------------------------------------------------------------- i colori */
type Rgba = [number, number, number, number];
const NOMI: Record<string, Rgba> = { transparent: [0, 0, 0, 0], black: [0, 0, 0, 1], white: [255, 255, 255, 1], red: [255, 0, 0, 1] };
const COL = new Map<string, Rgba | undefined>();
const lin = (c: number): number => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }, gam = (c: number): number => 255 * Math.min(1, Math.max(0, c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055));
const inOk = ([r, g, b]: Rgba): number[] => { const R = lin(r), G = lin(g), B = lin(b), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const daOk = ([L, A, B]: number[]): number[] => { const l = (L! + .3963377774 * A! + .2158037573 * B!) ** 3, m = (L! - .1055613458 * A! - .0638541728 * B!) ** 3, s = (L! - .0894841775 * A! - 1.291485548 * B!) ** 3; return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)]; };
function rgba(s: string, a: Ambito): Rgba | undefined {
  s = s.trim(); if (/^currentcolor$/i.test(s)) return rgba(a.colore, a);
  if (COL.has(s) && !/currentcolor/i.test(s)) return COL.get(s);
  let r: Rgba | undefined = NOMI[s.toLowerCase()];
  if (!r && s[0] === '#') { const h = s.length < 6 ? [...s.slice(1)].map((c) => c + c).join('') : s.slice(1); r = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1) as Rgba; }
  const m = /^rgba?\((.*)\)$/.exec(s); if (!r && m) { const p = (m[1] as string).split(/[\s,/]+/).filter(Boolean), q = (x: string, k: number): number => x.endsWith('%') ? parseFloat(x) / 100 * k : +x; r = [q(p[0]!, 255), q(p[1]!, 255), q(p[2]!, 255), p[3] === undefined ? 1 : q(p[3], 1)]; }
  const x = /^color-mix\(in (\w+),(.*)\)$/.exec(s);
  if (!r && x) {
    const [u, d] = pezzi(x[2] as string, ',').map((y) => { const w = pezzi(y, ' '), i = w.findIndex((z) => /%$/.test(z) || /^calc\(/.test(z)), p = i >= 0 ? conto(w.splice(i, 1)[0]!, a) : undefined; return { c: rgba(w.join(' '), a), p: p ? (p.pc || p.n) / 100 : undefined }; });
    if (u && d && u.c && d.c) {
      const p = u.p ?? (d.p !== undefined ? 1 - d.p : .5), q = d.p ?? 1 - p, t = p + q || 1, w1 = p / t, w2 = q / t, al = u.c[3] * w1 + d.c[3] * w2, ok = x[1] === 'oklab' || x[1] === 'oklch', A = ok ? inOk(u.c) : u.c, B = ok ? inOk(d.c) : d.c;
      const c = al ? [0, 1, 2].map((i) => (A[i]! * u.c![3] * w1 + B[i]! * d.c![3] * w2) / al) : [0, 0, 0];
      r = [...(al && ok ? daOk(c) : c), al * Math.min(1, t)] as Rgba;
    }
  }
  if (!/currentcolor/i.test(s)) COL.set(s, r); return r;
}
export function colore(s: string, a: Ambito): string | undefined { const c = rgba(s, a); return c && 'rgba(' + c.slice(0, 3).map((x) => Math.round(x)).join(', ') + ', ' + +c[3].toFixed(4) + ')'; }
/* ogni colore e ogni conto dentro a un valore composto (ombre, sfumature) */
export function composto(s: string, a: Ambito): string {
  const fuori = (t: string): string => {
    t = t.trim(); const c = colore(t, a); if (c) return c;
    const m = /^([a-z-]+)\((.*)\)$/i.exec(t);
    if (m) { if (/^(calc|min|max|clamp|env)$/.test(m[1]!)) { const n = conto(t, a); return n ? (n.pc ? n.pc + '%' : n.n + (n.u || '')) : t; } return m[1] + '(' + pezzi(m[2]!, ',').map((x) => pezzi(x, ' ').map(fuori).join(' ')).join(', ') + ')'; }
    const n = /^[+-]?[\d.]+(em|rem|vw|vh|dvh|turn)$/.test(t) ? conto(t, a) : undefined; return n ? n.n + n.u : t;
  };
  return pezzi(s, ',').map((x) => pezzi(x, ' ').map(fuori).join(' ')).join(', ');
}
