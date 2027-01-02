/* LE ANIMAZIONI DEL CSS: legge transizioni e @keyframes. Le esegue il telefono (muove.ts). */
import { Easing } from 'react-native';
import { FRAMES, ambito, schermo } from './stile';
import type { Calcolato } from './stile';
import { composto, conto, colore, lunghezza, pezzi, sciogli } from './valori';
import { trasforma } from './misure';

export type Curva = (t: number) => number;
const CURVE: Record<string, Curva> = { ease: Easing.bezier(.25, .1, .25, 1), linear: (t) => t, 'ease-in': Easing.bezier(.42, 0, 1, 1), 'ease-out': Easing.bezier(0, 0, .58, 1), 'ease-in-out': Easing.bezier(.42, 0, .58, 1) };
const FATTE = new Map<string, Curva>();
const curva = (t: string): Curva => {
  let f = CURVE[t] || FATTE.get(t); if (f) return f; f = CURVE.ease!;
  const m = /^cubic-bezier\((.*)\)$/.exec(t), l = /^linear\((.*)\)$/.exec(t);
  if (m) { const p = m[1]!.split(',').map(Number); f = Easing.bezier(p[0]!, p[1]!, p[2]!, p[3]!); }
  else if (l) { /* una molla scritta a punti: «linear(0, .5 20%, 1)» */
    const q = pezzi(l[1]!, ',').map((x) => { const y = x.trim().split(/\s+/); return { v: +y[0]!, a: y[1] ? parseFloat(y[1]) / 100 : NaN }; }); if (q.length > 1) { q[0]!.a = q[0]!.a || 0; const u = q[q.length - 1]!; if (Number.isNaN(u.a)) u.a = 1;
      for (let i = 1; i < q.length; i++) if (Number.isNaN(q[i]!.a)) { let k = i; while (Number.isNaN(q[k]!.a)) k++; const da = q[i - 1]!.a, passo = (q[k]!.a - da) / (k - i + 1); for (let z = i; z < k; z++) q[z]!.a = da + passo * (z - i + 1); }
      f = (x) => { let i = 1; while (i < q.length - 1 && q[i]!.a < x) i++; const a = q[i - 1]!, b = q[i]!; return b.a === a.a ? b.v : a.v + (b.v - a.v) * (x - a.a) / (b.a - a.a); }; } }
  FATTE.set(t, f); return f;
};
const PROP: Record<string, string[]> = { transform: ['transform'], opacity: ['opacity'], background: ['backgroundColor'], 'background-color': ['backgroundColor'], 'border-color': ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'], width: ['width'], height: ['height'], 'box-shadow': ['boxShadow'], left: ['left'], top: ['top'], right: ['right'], bottom: ['bottom'], filter: ['filter'], 'border-radius': ['borderRadius'] };
const tempo = (t: string, c: Calcolato): number => { const n = conto(t, ambito(c)); return n ? Math.round(n.n) : 0; };
const eTempo = (x: string): boolean => /^[+-]?[\d.]+m?s$/.test(x) || /^calc\(/.test(x);
function fotogrammi(nome: string, c: Calcolato): any {
  const f = FRAMES[nome]; if (!f) return undefined; const o: any = {}, a = ambito(c);
  for (const k in f) { const s: any = {}; for (const p in f[k]!) { let v = sciogli(f[k]![p]!, a); if (v === undefined) continue; v = v.trim();
    if (p === 'transform') s.transform = trasforma(composto(v, a)) || [{ scale: 1 }]; else if (p === 'opacity') s.opacity = +v; else if (p === 'background-color' || p === 'background') { const q = colore(v, a); if (q) s.backgroundColor = q; } else if (p === 'box-shadow') s.boxShadow = v === 'none' ? '0px 0px 0px transparent' : composto(v, a); else if (/^(width|height|top|left|right|bottom)$/.test(p)) s[p] = lunghezza(v, a); }
    if (Object.keys(s).length) for (const q of k.split(',')) o[q.trim()] = s; }
  return Object.keys(o).length ? o : undefined;
}
export interface Anima { f: Record<string, any>; d: number; r: number; n: number | 'infinite'; v: string; m: string; c: Curva }
export interface Moto { tr: Record<string, { d: number; r: number; c: Curva }>; an: Anima[]; chiave: string }
const MOTI = new WeakMap<Calcolato, { q: Moto | undefined; calmo: boolean }>();
export function movimento(c: Calcolato): Moto | undefined { const g = MOTI.get(c); if (g && g.calmo === schermo.calmo) return g.q; const q = leggiMoto(c); MOTI.set(c, { q, calmo: schermo.calmo }); return q; }
function leggiMoto(c: Calcolato): Moto | undefined {
  let o: Moto | undefined; const t = c.transition, n = c['animation-name'], al = c['animation-lista'];
  if (t && t !== 'none' && !schermo.calmo) { const P: string[] = [], D: number[] = [], R: number[] = [], C: any[] = []; for (const x of pezzi(t, ',')) { const q = pezzi(x, ' '), ms = q.filter(eTempo), nome = q.find((y) => PROP[y] || y === 'all' || /^[a-z-]+$/.test(y) && !CURVE[y]) || 'all', cu = q.find((y) => CURVE[y] || /\(/.test(y) && !/^calc/.test(y)) || 'ease', d = c['transition-duration'] ? tempo(c['transition-duration'], c) : ms[0] ? tempo(ms[0], c) : 0; if (!d) continue; for (const k of nome === 'all' ? ['transform', 'opacity', 'backgroundColor'] : PROP[nome] || []) { P.push(k); D.push(d); R.push(ms[1] ? tempo(ms[1], c) : 0); C.push(curva(cu)); } } if (P.length) { o = { tr: {}, an: [], chiave: '' }; P.forEach((k, i) => { o!.tr[k] = { d: D[i]!, r: R[i]!, c: C[i] }; }); } }
  if (al && al !== 'none' && n !== 'none' && !schermo.calmo) {
    const l = pezzi(al, ',').map((x) => { const q = pezzi(x, ' '), ms = q.filter(eTempo), nome = n || q.find((y) => FRAMES[y]); return { f: nome ? fotogrammi(nome, c) : undefined, d: c['animation-duration'] ? tempo(c['animation-duration'], c) : ms[0] ? tempo(ms[0], c) : 0, r: c['animation-delay'] ? tempo(c['animation-delay'], c) : ms[1] ? tempo(ms[1], c) : 0, n: q.includes('infinite') ? 'infinite' : +(q.find((y) => /^[\d.]+$/.test(y)) || 1), v: q.find((y) => /^(alternate|reverse|alternate-reverse)$/.test(y)) || 'normal', m: q.find((y) => /^(both|forwards|backwards)$/.test(y)) || 'none', c: curva(q.find((y) => CURVE[y] || /^(cubic-bezier|linear)\(/.test(y)) || 'ease') }; }).filter((x) => x.f && x.d);
    if (l.length) o = { tr: o?.tr || {}, an: l as Anima[], chiave: n + '|' + al + '|' + (c['animation-duration'] || '') + (c['animation-delay'] || '') };
  }
  return o;
}
