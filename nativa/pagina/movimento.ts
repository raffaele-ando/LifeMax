/* LE ANIMAZIONI DEL CSS: transizioni e @keyframes, che Reanimated esegue fuori dal filo di JavaScript. */
import { cubicBezier, linear } from 'react-native-reanimated';
import { FRAMES, ambito, schermo } from './stile';
import type { Calcolato } from './stile';
import { composto, conto, colore, lunghezza, pezzi, sciogli } from './valori';
import { trasforma } from './misure';

const CURVE: Record<string, any> = { ease: 'ease', linear: 'linear', 'ease-in': 'ease-in', 'ease-out': 'ease-out', 'ease-in-out': 'ease-in-out' };
const curva = (t: string): any => { const m = /^cubic-bezier\((.*)\)$/.exec(t); if (m) { const p = m[1]!.split(',').map(Number); return cubicBezier(p[0]!, p[1]!, p[2]!, p[3]!); } const l = /^linear\((.*)\)$/.exec(t); if (l) { try { return linear(...pezzi(l[1]!, ',').map((x) => { const q = x.split(' '); return q.length > 1 ? [+q[0]!, q[1]] : +q[0]!; }) as any); } catch { return 'ease-out'; } } return CURVE[t] || 'ease'; };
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
export function movimento(c: Calcolato): any {
  let o: any; const t = c.transition, n = c['animation-name'], al = c['animation-lista'];
  if (t && t !== 'none' && !schermo.calmo) { const P: string[] = [], D: number[] = [], R: number[] = [], C: any[] = []; for (const x of pezzi(t, ',')) { const q = pezzi(x, ' '), ms = q.filter(eTempo), nome = q.find((y) => PROP[y] || y === 'all' || /^[a-z-]+$/.test(y) && !CURVE[y]) || 'all', cu = q.find((y) => CURVE[y] || /\(/.test(y) && !/^calc/.test(y)) || 'ease', d = c['transition-duration'] ? tempo(c['transition-duration'], c) : ms[0] ? tempo(ms[0], c) : 0; if (!d) continue; for (const k of nome === 'all' ? ['transform', 'opacity', 'backgroundColor'] : PROP[nome] || []) { P.push(k); D.push(d); R.push(ms[1] ? tempo(ms[1], c) : 0); C.push(curva(cu)); } } if (P.length) o = { transitionProperty: P, transitionDuration: D, transitionDelay: R, transitionTimingFunction: C }; }
  if (al && al !== 'none' && n !== 'none' && !schermo.calmo) {
    const l = pezzi(al, ',').map((x) => { const q = pezzi(x, ' '), ms = q.filter(eTempo), nome = n || q.find((y) => FRAMES[y]); return { f: nome ? fotogrammi(nome, c) : undefined, d: c['animation-duration'] ? tempo(c['animation-duration'], c) : ms[0] ? tempo(ms[0], c) : 0, r: c['animation-delay'] ? tempo(c['animation-delay'], c) : ms[1] ? tempo(ms[1], c) : 0, n: q.includes('infinite') ? 'infinite' : +(q.find((y) => /^[\d.]+$/.test(y)) || 1), v: q.find((y) => /^(alternate|reverse|alternate-reverse)$/.test(y)) || 'normal', m: q.find((y) => /^(both|forwards|backwards)$/.test(y)) || 'none', c: curva(q.find((y) => CURVE[y] || /^(cubic-bezier|linear)\(/.test(y)) || 'ease') }; }).filter((x) => x.f && x.d);
    if (l.length) o = { ...o, animationName: l.map((x) => x.f), animationDuration: l.map((x) => x.d), animationDelay: l.map((x) => x.r), animationIterationCount: l.map((x) => x.n), animationDirection: l.map((x) => x.v), animationFillMode: l.map((x) => x.m), animationTimingFunction: l.map((x) => x.c) };
  }
  return o;
}
