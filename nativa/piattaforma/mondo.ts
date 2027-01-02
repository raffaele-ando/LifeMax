/* LA FINESTRA: quello che nel browser sta su `window`, qui. Il codice di ../../src la trova
   come globalThis.__pagina (lo fa babel.config.js). */
import { riassunto } from './tempi';
import { AppState, Appearance, Dimensions, Linking, Platform, Vibration } from 'react-native';
import { Documento, Elemento, Etichetta, Campo, Comando, Evento, Grafico, Modulo, Nodo, Osservatore, Scelta, mondo, riquadro, scriviMarcatura } from '../pagina/nodi';
import { SCHELETRO } from '../pagina/scheletro-generato';
import { ambito, scordaMedia, schermo, vale } from '../pagina/stile';
import { colore, conto, sciogli } from '../pagina/valori';
import { scorrimento } from '../pagina/Proiezione';
import { memoria } from './memoria';
import { BASE } from './base';
import { collega, ritorno } from './collega';
import { condividi, lascia, tieni } from './file';
import { avviaNotifiche } from './notifiche';
import { chiedi } from './rete';
import { Suono } from './suoni';

const doc = new Documento(), W = mondo;
/* ------------------------------------------------------------ l'indirizzo */
let pezzo = '#/oggi';
const vaiA = (h: string, rimpiazza?: boolean): void => { const n = h && h[0] !== '#' ? '#' + h : h; if (n === pezzo) return; const da = BASE + pezzo; pezzo = n; if (!rimpiazza) storia.push(n); else storia[storia.length - 1] = n; setTimeout(() => W.dispatchEvent(new Evento('hashchange', { oldURL: da, newURL: BASE + n })), 0); };
export const storia: string[] = ['#/oggi'];
export function indietro(): boolean { if (storia.length < 2) return false; storia.pop(); const h = storia[storia.length - 1]!; const da = pezzo; pezzo = h; W.dispatchEvent(new Evento('hashchange', { oldURL: BASE + da, newURL: BASE + h })); return true; }
W.location = { get hash() { return pezzo; }, set hash(v: string) { vaiA(v); }, get href() { return BASE + pezzo; }, set href(v: string) { const i = v.indexOf('#'); if (i >= 0) vaiA(v.slice(i)); else void Linking.openURL(v); }, origin: BASE.slice(0, -1), hostname: BASE.split('/')[2]!.split(':')[0]!, host: BASE.split('/')[2]!, protocol: BASE.split('/')[0]!, pathname: '/', search: ritorno(), assign(u: string) { if (/\/api\/calendari\//.test(u)) void collega(u); else void Linking.openURL(u); }, replace(u: string) { const i = u.indexOf('#'); if (i >= 0) vaiA(u.slice(i), true); }, reload() { ricarica(); }, toString() { return BASE + pezzo; } };
W.history = { get length() { return storia.length; }, state: null, pushState(_s: any, _t: string, u?: string) { if (u && u.includes('#')) { pezzo = u.slice(u.indexOf('#')); storia.push(pezzo); } }, replaceState(_s: any, _t: string, u?: string) { if (u && u.includes('#')) pezzo = storia[storia.length - 1] = u.slice(u.indexOf('#')); }, back() { indietro(); } };
export let ricarica = (): void => { /* la mette App */ }; export function mettiRicarica(f: () => void): void { ricarica = f; }
/* -------------------------------------------------------------- lo schermo */
const richieste = new Set<any>();
W.matchMedia = (q: string): any => { const m: any = new Evento(''); const b: any = { media: q, get matches() { return vale(q); }, ascolti: [] as any[], addEventListener(_t: string, f: any) { b.ascolti.push(f); richieste.add(b); }, removeEventListener(_t: string, f: any) { b.ascolti = b.ascolti.filter((x: any) => x !== f); }, addListener(f: any) { b.addEventListener('change', f); }, removeListener(f: any) { b.removeEventListener('change', f); } }; b.era = b.matches; void m; return b; };
export function cambiaSchermo(s: Partial<typeof schermo>): void {
  let x = false; for (const k in s) if (JSON.stringify((schermo as any)[k]) !== JSON.stringify((s as any)[k])) { (schermo as any)[k] = (s as any)[k]; x = true; } if (!x) return;
  scordaMedia(); doc.tutto = true; doc.cambiato(); for (const b of richieste) { const ora = b.matches; if (ora !== b.era) { b.era = ora; for (const f of b.ascolti) f({ matches: ora, media: b.media }); } } W.dispatchEvent(new Evento('resize'));
}
const dim = Dimensions.get('window'); Object.assign(schermo, { w: dim.width, h: dim.height, scuro: Appearance.getColorScheme() === 'dark' });
const vivo = (k: string, f: () => any): void => { Object.defineProperty(W, k, { get: f, configurable: true }); };
vivo('innerWidth', () => schermo.w); vivo('innerHeight', () => schermo.h); vivo('outerWidth', () => schermo.w); vivo('devicePixelRatio', () => Dimensions.get('window').scale); vivo('scrollY', () => scorrimento.y); vivo('pageYOffset', () => scorrimento.y); W.scrollX = 0;
W.scrollTo = (a: any, b?: number): void => { const o = typeof a === 'object' ? a : { top: b }; const y = Math.max(0, o.top || 0); scorrimento.y = y; scorrimento.rif?.scrollTo?.({ y, animated: o.behavior === 'smooth' }); }; W.scroll = W.scrollTo; W.scrollBy = (a: any, b?: number): void => { const o = typeof a === 'object' ? a : { top: b }; W.scrollTo({ top: scorrimento.y + (o.top || 0), behavior: o.behavior }); };
/* ------------------------------------------------- il telefono, e chi è */
let rete = true; export function mettiRete(si: boolean): void { if (si === rete) return; rete = si; W.dispatchEvent(new Evento(si ? 'online' : 'offline')); }
const appunti = { writeText: async (t: string): Promise<void> => { const C = await import('expo-clipboard'); await C.setStringAsync(t); }, readText: async (): Promise<string> => { const C = await import('expo-clipboard'); return C.getStringAsync(); } };
W.navigator = { userAgent: 'LifeMax/' + Platform.OS + ' ' + String(Platform.Version ?? '') + ' (' + ((Platform.constants as any)?.Model || 'telefono') + '; Android; Mobile)', platform: 'Android', language: 'it-IT', languages: ['it-IT'], maxTouchPoints: 5, standalone: true, cookieEnabled: true, get onLine() { return rete; }, vibrate(m: number | number[]) { Vibration.vibrate(Array.isArray(m) ? [0, ...m] : m); return true; }, clipboard: appunti };
AppState.addEventListener('change', (s) => { const via = s !== 'active'; if (via === doc.hidden) return; doc.hidden = via; doc.visibilityState = via ? 'hidden' : 'visible'; doc.dispatchEvent(new Evento('visibilitychange', { bubbles: true })); W.dispatchEvent(new Evento(via ? 'pagehide' : 'pageshow')); W.dispatchEvent(new Evento(via ? 'blur' : 'focus')); });
/* ------------------------------------------------------------ i mattoni */
class CustomEvent extends Evento { constructor(t: string, o?: any) { super(t, o); this.detail = o?.detail ?? null; } }
/* chi osserva una misura la ricontrolla solo dopo un disegno o un cambio di schermo, mai a orologio */
const osservano = new Set<CambioMisura>(); let giroMisure = false;
function ricontrolla(): void { if (giroMisure || !osservano.size) return; giroMisure = true; requestAnimationFrame(() => { giroMisure = false; for (const o of [...osservano]) o.guarda(); }); }
doc.disegnato = (): void => { if (osservano.size) { ricontrolla(); setTimeout(ricontrolla, 60); } };
class CambioMisura { f: any; l = new Map<Elemento, string>(); constructor(f: any) { this.f = f; } guarda(): void { const o: any[] = []; for (const [x, era] of this.l) { const r = x.getBoundingClientRect(), k = r.width + 'x' + r.height; if (k !== era) { this.l.set(x, k); o.push({ target: x, contentRect: r }); } } if (o.length) this.f(o, this); } observe(e: Elemento): void { this.l.set(e, ''); osservano.add(this); doc.disegnato!(); } unobserve(e: Elemento): void { this.l.delete(e); } disconnect(): void { osservano.delete(this); this.l.clear(); } }
class SempreInVista { f: any; constructor(f: any) { this.f = f; } observe(e: Elemento): void { setTimeout(() => this.f([{ target: e, isIntersecting: true, intersectionRatio: 1 }], this), 0); } unobserve(): void { /* niente */ } disconnect(): void { /* niente */ } }
class Blob_ { testo: string; type: string; constructor(p: any[], o: any = {}) { this.testo = p.map(String).join(''); this.type = o.type || ''; } get size(): number { return this.testo.length; } async text(): Promise<string> { return this.testo; } }
class FileReader_ { result: any = null; onload: any; onerror: any; readAsText(f: any): void { Promise.resolve(f.text()).then((t) => { this.result = t; this.onload?.({ target: this }); }, (e) => this.onerror?.(e)); } }
/* una variabile letta dal codice: coi riferimenti sciolti, e i colori e i conti già fatti */
const valoreDi = (c: any, k: string): string => { const a = ambito(c), v = sciogli(c.vars[k] ?? '', a); if (!v) return ''; const q = colore(v, a); if (q) return q; const n = /^calc\(/.test(v) ? conto(v, a) : undefined; return n ? n.n + n.u : v; };
const sessione = new Map<string, string>();
Object.assign(W, { LM_TEMPI: riassunto,
  window: W, self: W, document: doc, localStorage: memoria, sessionStorage: { getItem: (k: string) => sessione.get(k) ?? null, setItem: (k: string, v: string) => { sessione.set(k, String(v)); }, removeItem: (k: string) => { sessione.delete(k); }, clear: () => sessione.clear() },
  Event: Evento, CustomEvent, PointerEvent: Evento, MouseEvent: Evento, KeyboardEvent: Evento, TouchEvent: Evento, InputEvent: Evento, MutationObserver: Osservatore, ResizeObserver: CambioMisura, IntersectionObserver: SempreInVista,
  Node: Nodo, Element: Elemento, HTMLElement: Elemento, HTMLInputElement: Campo, HTMLTextAreaElement: Campo, HTMLSelectElement: Scelta, HTMLLabelElement: Etichetta, HTMLButtonElement: Comando, HTMLFormElement: Modulo, HTMLIFrameElement: class { /* mai */ }, HTMLAnchorElement: Elemento, SVGElement: Grafico, SVGSVGElement: Grafico,
  setTimeout: (f: any, ms?: number, ...x: any[]) => setTimeout(f, ms, ...x), setInterval: (f: any, ms?: number, ...x: any[]) => setInterval(f, ms, ...x), clearTimeout: (t: any) => clearTimeout(t), clearInterval: (t: any) => clearInterval(t), Blob: Blob_, File: Blob_, FileReader: FileReader_, CSS: { supports: () => false, escape: (s: string) => s.replace(/([^\w-])/g, '\\$1') }, crypto: (globalThis as any).crypto, getSelection: () => null, requestIdleCallback: (f: any) => setTimeout(() => f({ timeRemaining: () => 8, didTimeout: false }), 1),
  getComputedStyle: (e: Elemento) => { const c = e.__s || {}; const v = (k: string): string => { const x = k.startsWith('--') ? (c.vars ? valoreDi(c, k) : '') : c[k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())]; return x === undefined || (x && typeof x === 'object') ? '' : typeof x === 'number' && !/opacity|weight|index|grow|shrink|order|line-height/.test(k) ? x + 'px' : String(x); }; return new Proxy({}, { get: (_o, k: string) => k === 'getPropertyValue' ? v : v(k) }); },
  open: (u: string) => { void Linking.openURL(u); return null; }, alert: () => { /* niente */ }, confirm: () => true, importa: async (u: string) => { const { moduli } = await import('./moduli'); return moduli(u); }
});
W.fetch = chiedi; W.AudioContext = Platform.OS === 'web' ? undefined : Suono; W.navigator.share = condividi;
W.URL = class extends (globalThis as any).URL { static createObjectURL(b: any): string { return tieni(b); } static revokeObjectURL(u: string): void { lascia(u); } };
W.visualViewport = undefined; doc.defaultView = W; (globalThis as any).__pagina = W;
/* nelle prove l'ora la dice la prova (telefono.ts): `prova.ora` all'avvio, `__ora` dopo */
if (process.env.EXPO_PUBLIC_PROVE) { const D = Date; let scarto = 0; (globalThis as any).__ora = (q: string): void => { scarto = new D(q).getTime() - D.now(); }; class F extends D { constructor(...a: any[]) { if (!a.length) super(D.now() + scarto); else super(...(a as [any])); } static now(): number { return D.now() + scarto; } } (globalThis as any).Date = F; (globalThis as any).__ora(memoria.getItem('prova.ora') || '2026-08-18T10:30:00+02:00'); }
W.innerText = ''; scriviMarcatura(doc.body, SCHELETRO); doc.documentElement.setAttribute('lang', 'it');
avviaNotifiche();
void riquadro; export { doc };
