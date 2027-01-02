/* CHI SI MUOVE. Transizioni e @keyframes eseguiti dal motore di animazione di React Native: il telefono riceve
   i punti della curva una volta e li percorre da solo, senza JavaScript.
   Prima lo faceva Reanimated: compilava il suo codice a ogni avvio, e una volta su duecento l'app cadeva lì. */
import { createElement as h, useLayoutEffect, useReducer, useRef } from 'react';
import type { ReactNode } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import { LATO } from '../piattaforma/gesti';
import { schermo } from './stile';
import type { Anima, Curva, Moto } from './movimento';

const dritta: Curva = (t) => t, PASSI = 14;
/* ------------------------------------------------- i valori, come numeri */
const numero = (x: any): { n: number; u: string } => (typeof x === 'number' ? { n: x, u: '' } : { n: parseFloat(x) || 0, u: /[a-z%]+$/.exec(String(x))?.[0] || '' });
const tinta = (x: any): number[] | null => { const m = /^rgba?\(([^)]+)\)$/.exec(String(x || '')); if (!m) return null; const v = m[1]!.split(',').map(Number); return v.length === 3 ? [...v, 1] : v; };
const scrivi = (v: number[]): string => `rgba(${Math.round(v[0]!)}, ${Math.round(v[1]!)}, ${Math.round(v[2]!)}, ${Math.round(v[3]! * 1000) / 1000})`;
const fermo = (k: string): any => (/^scale/.test(k) ? 1 : /^(rotate|skew)/.test(k) ? '0deg' : 0);
type Lista = Record<string, any>[];
/* le stesse mosse nello stesso ordine: quelle che mancano stanno ferme */
function pareggia(a: Lista, b: Lista): [Lista, Lista] {
  const k = (l: Lista): string[] => l.map((x) => Object.keys(x)[0]!), ka = k(a), kb = k(b), t = ka.length >= kb.length ? [...ka, ...kb.filter((x) => !ka.includes(x))] : [...kb, ...ka.filter((x) => !kb.includes(x))];
  const su = (l: Lista): Lista => t.map((n) => l.find((x) => n in x) || { [n]: fermo(n) }); return [su(a), su(b)];
}
const mescola = (a: any, b: any, q: number, lato: number): any => { const x = numero(a), y = numero(b), px = (v: { n: number; u: string }): number => (v.u === '%' ? v.n * lato / 100 : v.n); if (x.u === '%' || y.u === '%') return px(x) + (px(y) - px(x)) * q; const u = x.u || y.u, n = x.n + (y.n - x.n) * q; return u ? n + u : n; };
/* il valore a metà strada, qualunque cosa sia */
function fra(k: string, a: any, b: any, q: number, w: number, a_: number): any {
  if (k === 'transform') { const [x, y] = pareggia(a || [], b || []); return x.map((m, i) => { const n = Object.keys(m)[0]!; return { [n]: mescola(m[n], y[i]![n], q, n === 'translateX' ? w : a_) }; }); }
  const c = tinta(a), d = tinta(b); if (/olor$/.test(k)) { const x = c || (d ? [d[0]!, d[1]!, d[2]!, 0] : [0, 0, 0, 0]), y = d || [x[0]!, x[1]!, x[2]!, 0]; return scrivi(x.map((v, i) => v + (y[i]! - v) * q)); }
  return mescola(a ?? (k === 'opacity' ? 1 : 0), b ?? (k === 'opacity' ? 1 : 0), q, 0);
}
/* una fila di valori diventa una interpolazione (o una per mossa) */
function strada(v: Animated.Value, k: string, dove: number[], cosa: any[]): any {
  if (k !== 'transform') return v.interpolate({ inputRange: dove, outputRange: cosa });
  return (cosa[0] as Lista).map((m, i) => { const n = Object.keys(m)[0]!; return { [n]: v.interpolate({ inputRange: dove, outputRange: cosa.map((l: Lista) => l[i]![n]) as any }) }; });
}
const uguale = (a: any, b: any): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

/* ------------------------------------------------- un @keyframes intero */
function posa(x: Anima, k: string, t: number, base: any, w: number, a: number): any {
  const q: { a: number; v: any }[] = Object.keys(x.f).filter((y) => k in x.f[y]).map((y) => ({ a: y === 'from' ? 0 : y === 'to' ? 1 : parseFloat(y) / 100, v: x.f[y][k] })).sort((y, z) => y.a - z.a);
  if (!q.length) return base; if (q[0]!.a > 0) q.unshift({ a: 0, v: base }); if (q[q.length - 1]!.a < 1) q.push({ a: 1, v: base });
  let i = 1; while (i < q.length - 1 && q[i]!.a < t) i++; const da = q[i - 1]!, al = q[i]!; return fra(k, da.v, al.v, x.c((t - da.a) / (al.a - da.a || 1)), w, a);
}
function percorso(an: Anima[], base: any, w: number, a: number): { v: Animated.Value; st: any; dura: number; gira: boolean; resta: boolean } {
  const inf = an.find((x) => x.n === 'infinite'), l = inf ? [inf] : an, dura = inf ? inf.d : Math.max(...l.map((x) => x.r + x.d * (x.n as number))), v = new Animated.Value(0), T = new Set<number>([0, dura]), passo = Math.max(16, dura / (inf ? 24 : 36));
  for (let t = 0; t < dura; t += passo) T.add(t); for (const x of l) if (!inf) { T.add(x.r); T.add(Math.min(dura, x.r + x.d * (x.n as number))); } const tempi = [...T].sort((x, y) => x - y), nomi = new Set(l.flatMap((x) => Object.values(x.f).flatMap((y: any) => Object.keys(y)))), st: any = {};
  /* la forma più lunga della trasformazione vale per tutti i punti */
  let modello: Lista = base.transform || []; for (const x of l) for (const y of Object.values(x.f) as any[]) if (y.transform) modello = pareggia(modello, y.transform)[0];
  for (const k of nomi) { const b = base[k] ?? (k === 'opacity' ? 1 : k === 'transform' ? [] : undefined); if (b === undefined && !/olor$/.test(k)) continue;
    const cosa = tempi.map((t) => { let o = k === 'transform' ? fra(k, b, modello, 0, w, a) : b; for (const x of l) { const n = inf ? 1 : x.n as number, q = (t - (inf ? 0 : x.r)) / x.d; let p: number; if (q < 0) { if (!/both|backwards/.test(x.m)) continue; p = 0; } else if (q > n && !(Math.abs(q - n) < 1e-6)) { if (!/both|forwards/.test(x.m)) continue; p = 1; } else p = q >= n ? 1 : q % 1; if (/^reverse/.test(x.v) || (/alternate/.test(x.v) && Math.floor(q) % 2 === 1)) p = 1 - p; o = posa(x, k, p, b, w, a); } return k === 'transform' ? pareggia(modello, o).map((z) => z)[1] : o; });
    st[k] = strada(v, k, tempi.map((t) => t / dura), cosa); }
  return { v, st, dura, gira: !!inf, resta: /both|forwards/.test(l[l.length - 1]!.m) };
}
const perCento = (an: Anima[]): boolean => an.some((x) => Object.values(x.f).some((y: any) => y.transform?.some((m: any) => /%$/.test(String(Object.values(m)[0])))));

/* ------------------------------------------------- la vista che si muove */
const IN_NATIVO = /^(transform|opacity|borderRadius|.*olor)$/, SALTA = /^(boxShadow|filter)$/;   /* ombre e sfocature cambiano di colpo: animarle costa caro e non si nota */
interface Passo { da: any; a: any; t0: number; d: number; r: number; c: Curva; st: any }
interface Stato { era: any; tr: Record<string, Passo>; an: ReturnType<typeof percorso> | null; chiave: string; via: (() => void)[]; w: number; h: number; viva: boolean }
export const FERMO: Moto = { tr: {}, an: [], chiave: '' };
export function Mosso({ tipo, moto, style, rif, children, onLayout, diLato, ...p }: { tipo: any; moto: Moto; style: any; rif: any; children?: ReactNode; onLayout?: any; diLato?: boolean; [k: string]: any }): ReactNode {
  const [, rifai] = useReducer((n: number) => n + 1, 0), r = useRef<Stato | null>(null), q = r.current || (r.current = { era: null, tr: {}, an: null, chiave: '', via: [], w: 0, h: 0, viva: true });
  const lato = useRef(LATO.v).current; const s = StyleSheet.flatten(style) as any || {}, nativo = Platform.OS !== 'web' && Object.keys(moto.tr).every((k) => IN_NATIVO.test(k) || SALTA.test(k)), ora = performance.now();
  for (const k in q.tr) if (!moto.tr[k]) delete q.tr[k];
  if (q.era) for (const k in moto.tr) {
    if (SALTA.test(k)) continue; const a = s[k], prima = q.tr[k], arrivo = prima ? prima.a : q.era[k]; if (uguale(arrivo, a)) continue; const m = moto.tr[k]!;
    let da = arrivo; if (prima) { const t = Math.min(1, Math.max(0, (ora - prima.t0 - prima.r) / prima.d)); if (t < 1) da = fra(k, prima.da, prima.a, prima.c(t), q.w, q.h); }
    const v = new Animated.Value(0), dove = Array.from({ length: PASSI + 1 }, (_x, i) => i / PASSI), cosa = dove.map((t) => fra(k, da, a, m.c(t), q.w, q.h)); if (cosa.some((x) => x === undefined)) continue;
    q.tr[k] = { da, a, t0: ora, d: m.d, r: m.r, c: m.c, st: { [k]: strada(v, k, dove, cosa) } }; q.via.push(() => Animated.timing(v, { toValue: 1, duration: m.d, delay: m.r, easing: dritta, useNativeDriver: nativo, isInteraction: false }).start());
  }
  q.era = { ...s };
  const attesa = moto.an.length > 0 && !q.h && perCento(moto.an);
  if (moto.chiave !== q.chiave && !attesa) { q.chiave = moto.chiave; q.an = null;
    if (moto.an.length) { const x = percorso(moto.an, s, q.w, q.h); q.an = x; const t = Animated.timing(x.v, { toValue: 1, duration: x.dura, easing: dritta, useNativeDriver: nativo, isInteraction: false }); q.via.push(() => (x.gira ? Animated.loop(t, { iterations: -1, resetBeforeIteration: true }) : t).start(({ finished }) => { if (finished && !x.gira && q.an === x && q.viva && !x.resta) { q.an = null; rifai(); } })); } }
  useLayoutEffect(() => { for (const f of q.via.splice(0)) f(); }); useLayoutEffect(() => { q.viva = true; return () => { q.viva = false; q.an?.v.stopAnimation(); }; }, []);
  const misura = (e: any): void => { const { width, height } = e.nativeEvent.layout, prima = q.h; q.w = width; q.h = height; if (!prima && height && moto.an.length && perCento(moto.an)) rifai(); onLayout?.(e); };
  const servono = onLayout || perCento(moto.an) || 'transform' in moto.tr;
  const st: any[] = [s, ...Object.values(q.tr).map((x) => x.st), q.an?.st, attesa && { transform: [{ translateY: schermo.h }] }];
  /* il contenuto di una sezione segue il dito che sfoglia (piattaforma/gesti.ts) */
  if (diLato && nativo !== undefined) { let t: any[] = []; for (const x of st) if (x?.transform) t = x.transform; st.push({ transform: [{ translateX: lato }, ...t] }); }
  return h(tipo, { ...p, ref: rif, onLayout: servono ? misura : undefined, style: st }, children);
}
