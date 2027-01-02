/* IL PROIETTORE: ogni elemento della pagina diventa una vista nativa.
   `aggiorna` ricalcola gli stili di quello che è cambiato e sveglia solo le viste toccate. */
import { lunga } from './lunghezza';
import { Fragment, createContext, createElement as h, memo, useContext, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated as Nativo, Image, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FERMO, Mosso } from './muove';
import { Sfoglia } from '../piattaforma/gesti';
import * as Svg from 'react-native-svg';
import { Campo, Elemento, Evento, Scelta, Tela } from './nodi';
import type { Documento, Nodo, Riquadro } from './nodi';
import { riquadro } from './nodi';
import { PORTANO_HA, calcola, haDipendenti, schermo, apriDiscesa, chiudiDiscesa, scendi, torna } from './stile';
import type { Calcolato } from './stile';
import { movimento } from './movimento';
import { colore, conto, pezzi, sciogli } from './valori';
import { ambito } from './stile';
import { CURVA, allinea, altezzaRiga, dentro, dipinto, eFlex, eGriglia, fuoriFlusso, giustifica, imbottitura, inLinea, margini, pillola, posto, sottoRiga, stileDi, stileTesto, trasforma } from './misure';

/* ------------------------------------------------- chi corrisponde a chi */
const VISTE = new Map<Elemento, any>(), DA_VISTA = new WeakMap<object, Elemento>(), DA_NUMERO = new Map<number, Elemento>();
export function elementoDi(t: any): Elemento | null { for (let x = t; x; x = x.parentNode || x.parentElement) { const e = DA_VISTA.get(x) || (x.__nativeTag && DA_NUMERO.get(x.__nativeTag)); if (e) return e; } return typeof t === 'number' ? DA_NUMERO.get(t) || null : null; }
/* chi si smonta toglie solo sé stesso: se l'elemento ha già una vista nuova, resta quella */
const rif = (e: Elemento) => e.__rif || (e.__rif = (v: any) => { if (!v) return undefined; VISTE.set(e, v); DA_VISTA.set(v, e); if (v.__nativeTag) DA_NUMERO.set(v.__nativeTag, e); return () => { if (v.__nativeTag) DA_NUMERO.delete(v.__nativeTag); if (VISTE.get(e) === v) VISTE.delete(e); }; });
export const vistaDi = (e: Elemento): any => VISTE.get(e);
export const SCORRE = new Map<Elemento, { rif: any; w: number; h: number; cw: number; ch: number }>();
export function misura(e: Elemento): Riquadro {
  let n: Elemento | null = e; while (n && !VISTE.get(n)) { if (n.localName === 'body' || n.localName === 'html') return riquadro(0, -scorrimento.y, schermo.w, Math.max(schermo.h, scorrimento.alto)); if (stileDi(n)?.display === 'none') return riquadro(0, 0, 0, 0); n = n.parentElement; }
  const v = n && VISTE.get(n); if (!v || !v.getBoundingClientRect) return riquadro(0, 0, 0, 0); const r = v.getBoundingClientRect(); return riquadro(r.left ?? r.x, r.top ?? r.y, r.width, r.height);
}
export const scorrimento: { y: number; alto: number; rif: any } = { y: 0, alto: 0, rif: null };

/* --------------------------------------------------- lo stile, e la sveglia */
const sveglia = (e: Elemento | null, visti: Set<Elemento>): void => { for (let n = e; n && !visti.has(n); n = n.parentElement) { visti.add(n); const c = stileDi(n); if (!c || (c.display !== 'inline' && c.display !== 'contents' && !(n.namespaceURI.endsWith('svg') && n.localName !== 'svg'))) return; } };
const FUORI = ['display', 'position', 'order', 'margin-top', 'margin-bottom', 'float', 'white-space', 'flex-grow', 'min-width', 'width', 'grid-column-start', 'grid-row-start', 'z-index'];
const uguali = (a: any, b: any): boolean => { if (a === b) return true; for (const k in a) if (k !== 'vars' && a[k] !== b[k] && typeof a[k] !== 'object') return false; for (const k in b) if (!(k in a)) return false; for (const k of ['before', 'after'] as const) if (!!a[k] !== !!b[k] || (a[k] && !uguali(a[k], b[k]))) return false; return true; };
function ristila(e: Elemento, padre: Calcolato | null, visti: Set<Elemento>): void {
  const era = e.__s as Calcolato | undefined, c = calcola(e, padre); e.__s = c; e.__ha = e.classi.size && [...e.classi].some((k) => PORTANO_HA.has(k)) ? haDipendenti(e) : '';
  if (!era || !uguali(era, c)) { sveglia(e, visti); if (!era || FUORI.some((k) => era[k] !== c[k])) sveglia(e.parentElement, visti); }
  if (c.display === 'none') { if (!era || era.display !== 'none') e.__vecchio = true; if (e.__vecchio && era?.display === 'none') return; }
  scendi(e); for (const f of e.childNodes) if (f.nodeType === 1) ristila(f as Elemento, c, visti); torna(e);
}
/* da un punto in giù, sapendo chi c'è sopra */
const daQui = (e: Elemento, padre: Calcolato | null, visti: Set<Elemento>): void => { apriDiscesa(e); try { ristila(e, padre, visti); } finally { chiudiDiscesa(); } };
let doc: Documento; export let fissi: Elemento[] = []; let ridisegnaFissi = (): void => { /* la mette la radice */ };
export function aggiorna(): void {
  const visti = new Set<Elemento>(), forma = doc.tutto || doc.sporchi.size > 0 || doc.soloStile.size > 0;
  for (let giro = 0; giro < 4 && (doc.tutto || doc.sporchi.size); giro++) {
    if (doc.tutto) { doc.tutto = false; doc.sporchi.clear(); daQui(doc.documentElement, null, visti); for (const e of VISTE.keys()) visti.add(e); }
    const l = [...doc.sporchi]; doc.sporchi.clear();
    for (const e of l) { if (!e.isConnected) continue; for (let p = e.parentElement; p; p = p.parentElement) if (p.classi.size && [...p.classi].some((k) => PORTANO_HA.has(k)) && haDipendenti(p) !== p.__ha) doc.sporchi.add(p); let su: Elemento | null = e.parentElement; while (su && !l.includes(su)) su = su.parentElement; if (su) { sveglia(e, visti); continue; } daQui(e, e.parentElement ? stileDi(e.parentElement) || null : null, visti); sveglia(e, visti); }
  }
  for (const [e] of doc.soloStile) { if (!e.isConnected || visti.has(e)) continue; const p = e.parentElement ? stileDi(e.parentElement) : null; if (p !== undefined) { e.__s = calcola(e, p); sveglia(e, visti); } } doc.soloStile.clear();
  for (const e of doc.valori) sveglia(e, visti); doc.valori.clear();
  if (forma) {
  const f: Elemento[] = []; const cerca = (e: Elemento): void => { const c = stileDi(e); if (!c || c.display === 'none') return; if (c.position === 'fixed') { f.push(e); return; } for (const x of e.childNodes) if (x.nodeType === 1) cerca(x as Elemento); };
  /* il corpo no: quando un pannello ferma lo sfondo diventa «fixed», e si disegnerebbe due volte */
  for (const x of doc.body.childNodes) if (x.nodeType === 1) cerca(x as Elemento);
  if (f.length !== fissi.length || f.some((x, i) => x !== fissi[i])) { fissi = f; ridisegnaFissi(); }
  }
  for (const e of visti) if (e.__agg) for (const g of e.__agg as Set<() => void>) g();
  doc.disegnato?.();
}
/* LE ANIMAZIONI SCRITTE A FOTOGRAMMI (`elemento.animate`): le usano le icone. Un orologio solo per tutte, e
   a ogni fotogramma si ridisegna l'icona che si muove e nient'altro */
interface Mossa { e: Elemento; f: Record<string, string>[]; dur: number; ritardo: number; da: number; playState: string; currentTime: number; onfinish: (() => void) | null; finished: Promise<void>; fatta: () => void; cancel(): void; finish(): void }
const MOSSE = new Set<Mossa>(); let orologio = false;
const ridisegna = (toccati: Set<Elemento>): void => { const visti = new Set<Elemento>(); for (const e of toccati) sveglia(e, visti); for (const e of visti) if (e.__agg) for (const g of e.__agg as Set<() => void>) g(); };
function fotogramma(): void {
  const ora = performance.now(), toccati = new Set<Elemento>(), finite: Mossa[] = [];
  for (const m of MOSSE) { m.currentTime = ora - m.da; const u = (m.currentTime - m.ritardo) / (m.dur || 1); toccati.add(m.e); if (u >= 1 || !m.e.isConnected) { MOSSE.delete(m); m.playState = 'finished'; m.e.__mosso = undefined; finite.push(m); } else m.e.__mosso = m.f[Math.max(0, Math.round(u * (m.f.length - 1)))]; }
  ridisegna(toccati); for (const m of finite) { m.onfinish?.(); m.fatta(); } if (MOSSE.size) requestAnimationFrame(fotogramma); else orologio = false;
}
function anima(e: Elemento, f: any, o: any): any {
  if (!Array.isArray(f) || !f.length) return null; let fatta = (): void => { /* la dà la promessa */ }; const finished = new Promise<void>((ok) => { fatta = ok; });
  const m: Mossa = { e, f, dur: (typeof o === 'number' ? o : o?.duration) || 0, ritardo: o?.delay || 0, da: performance.now(), playState: 'running', currentTime: 0, onfinish: null, finished, fatta, cancel() { if (!MOSSE.delete(m)) return; m.playState = 'idle'; e.__mosso = undefined; ridisegna(new Set([e])); }, finish() { m.da = -1e9; } };
  e.__mosso = f[0]; MOSSE.add(m); if (!orologio) { orologio = true; requestAnimationFrame(fotogramma); } return m;
}
let attesa = false;
export function avviaProiezione(d: Documento): void { doc = d; d.misura = misura; d.anima = anima; d.tutto = true; aggiorna(); d.cambiato = () => { if (!attesa) { attesa = true; queueMicrotask(() => { attesa = false; aggiorna(); }); } }; }
function usaElemento(e: Elemento): void { const [, rifai] = useReducer((n: number) => n + 1, 0); useLayoutEffect(() => { const s: Set<() => void> = e.__agg || (e.__agg = new Set()); s.add(rifai); return () => { s.delete(rifai); }; }, [e]); }

/* -------------------------------------------------------------- i testi */
const CONSERVA = /^pre/;
const spazi = (t: string, c: Calcolato): string => CONSERVA.test(c['white-space'] || '') ? t : t.replace(/[ \t\n\r\f]+/g, ' ');
const vuoto = (n: Nodo): boolean => n.nodeType === 8 || (n.nodeType === 3 && !(n.nodeValue || '').trim());
const scatolina = (c: Calcolato): boolean => c.display !== 'inline' || c.position === 'relative' && !!(c.before || c.after) || !!(c['padding-left'] || c['padding-right'] || c['border-left-width'] && c['border-left-style'] !== 'none');
function visibile(n: Nodo): boolean { if (n.nodeType !== 1) return n.nodeType === 3; const c = stileDi(n as Elemento); return !!c && c.display !== 'none'; }
/* una fila di pezzi in linea: `stato.dopo` dice se l'ultimo carattere era uno spazio */
function inFila(l: Nodo[], c: Calcolato, stato: { dopo: boolean }): ReactNode[] {
  const o: ReactNode[] = [];
  l.forEach((n, i) => {
    if (n.nodeType === 3) { let t = spazi(n.nodeValue || '', c); if (!CONSERVA.test(c['white-space'] || '') && stato.dopo) t = t.replace(/^ /, ''); if (t) { stato.dopo = / $/.test(t); o.push(t); } return; }
    if (n.nodeType !== 1) return; const e = n as Elemento, k = stileDi(e); if (!k || k.display === 'none' || fuoriFlusso(k)) return;
    if (e.localName === 'br') { o.push('\n'); stato.dopo = true; return; }
    if (scatolina(k) || e.localName === 'svg' || e.localName === 'img') { o.push(h(Vista, { e, key: 'e' + e.n, inTesto: true })); stato.dopo = false; return; }
    const d = inFila(e.childNodes, k, stato); if (k.before) d.unshift(h(Text, { key: 'b' }, testoDi(k.before))); if (k.after) d.push(h(Text, { key: 'a' }, testoDi(k.after)));
    const s = stileTesto(k); delete s.textAlign; if (k['background-color'] && !/, 0\)$/.test(k['background-color'])) s.backgroundColor = k['background-color']; if (typeof k.opacity === 'number' && k.opacity !== 1) s.opacity = k.opacity;
    o.push(h(Text, { key: 'e' + e.n, ref: rif(e), style: s }, ...d)); void i;
  });
  return o;
}
const testoDi = (c: Calcolato): string => { const m = /^["'](.*)["']$/.exec(c.content || ''); return m ? m[1]!.replace(/\\([0-9a-f]{2,6})\s?/gi, (_x, k) => String.fromCodePoint(parseInt(k, 16))) : ''; };
function Riga({ l, c, chiave, s }: { l: Nodo[]; c: Calcolato; chiave: string; s?: any }): ReactNode {
  const d = inFila(l, c, { dopo: true }); if (!d.length) return null;
  const u = d.length - 1; if (typeof d[u] === 'string' && !CONSERVA.test(c['white-space'] || '')) { d[u] = (d[u] as string).replace(/ +$/, ''); if (!d[u]) d.pop(); if (!d.length) return null; }
  if (c['prima-maiuscola']) { const i = d.findIndex((x) => typeof x === 'string'); if (i >= 0) d[i] = (d[i] as string).replace(/^\s*\S/, (x) => x.toUpperCase()); }
  /* solo scatole, niente parole: una riga che va a capo */
  if (d.every((x) => typeof x !== 'string' && (x as any).props?.inTesto)) return h(View, { key: chiave, style: [{ flexDirection: 'row', /* una scatola sola non ha a chi allinearsi, e Yoga con la linea di base le sbaglia l'altezza */ flexWrap: d.length > 1 ? 'wrap' : 'nowrap', alignItems: d.length > 1 ? 'baseline' : 'flex-start', justifyContent: c['text-align'] === 'center' ? 'center' : c['text-align'] === 'right' ? 'flex-end' : 'flex-start', position: 'static', minHeight: l.length && !eFlex(c) ? altezzaRiga(c) : undefined }, s] }, ...d.map((x: any) => h(Vista, { ...x.props, key: x.key, inTesto: false, inRiga: true, riga: c })));
  const una = c['white-space'] === 'nowrap', limite = c['-webkit-line-clamp'] || c['line-clamp'];
  return h(Text, { key: chiave, allowFontScaling: !c.vars['--testo-fermo'], textBreakStrategy: c['text-align'] === 'center' ? 'balanced' : 'highQuality', style: [stileTesto(c), { flexShrink: 1, position: 'static' }, s], ...(una ? { numberOfLines: 1, ellipsizeMode: c['text-overflow'] === 'ellipsis' ? 'tail' : 'clip' } : limite ? { numberOfLines: +limite } : {}) } as any, ...d);
}
/* un elemento fisso sta sopra a tutto, attaccato allo schermo; dentro a un altro fisso resta lì con lui,
   se no il velo di un pannello finirebbe sotto alla barra */
const daSolo = (e: Elemento, c: Calcolato): boolean => { if (c.position !== 'fixed') return false; for (let n = e.parentElement; n; n = n.parentElement) if (n.localName !== 'body' && n.localName !== 'html' && stileDi(n)?.position === 'fixed') return false; return true; };
/* ------------------------------------------------------------- i figli */
function figliDi(e: Elemento, c: Calcolato): ReactNode[] {
  const o: ReactNode[] = [], flex = eFlex(c); if (eGriglia(c)) return [h(Griglia, { key: 'g', e, c })];
  let fila: Nodo[] = []; const assoluti: ReactNode[] = [];
  const chiudi = (): void => { if (fila.some((n) => !vuoto(n))) o.push(Riga({ l: fila, c, chiave: 't' + o.length, s: flex && c['white-space'] === 'nowrap' && c['text-overflow'] !== 'ellipsis' ? { flexShrink: 0 } : undefined })); fila = []; };
  const mettiPseudo = (k: Calcolato | undefined, q: string): void => { if (!k || k.display === 'none') return; const v = h(Finto, { key: q, c: k, g: c }); if (!flex && !fuoriFlusso(k) && inLinea(k) && testoDi(k)) { o.push(v); return; } if (flex) chiudi(); (fuoriFlusso(k) ? (q === 'before' ? o : assoluti) : o).push(v); };
  mettiPseudo(c.before, 'before');
  let figli = e.childNodes.filter((n) => visibile(n)); const nelFlusso = figli.filter((n) => n.nodeType === 1 && !fuoriFlusso(stileDi(n as Elemento))) as Elemento[];
  if (flex && nelFlusso.some((x) => stileDi(x).order)) figli = figli.map((n, i) => ({ n, i, k: n.nodeType === 1 ? stileDi(n as Elemento).order || 0 : 0 })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.n);
  const colonna = /^column/.test(c['flex-direction'] || ''), blocchi = nelFlusso.filter((y) => !inLinea(stileDi(y)));
  for (const n of figli) {
    if (n.nodeType === 3) { fila.push(n); continue; }
    const x = n as Elemento, k = stileDi(x);
    if (daSolo(x, k)) continue;
    if (k.display === 'contents') { chiudi(); o.push(...figliDi(x, { ...k, display: c.display, 'flex-direction': c['flex-direction'] } as any)); continue; }
    if (fuoriFlusso(k)) { const v = h(Vista, { e: x, key: 'e' + x.n, g: c }); if (+k['z-index'] < 0) o.unshift(v); else if (flex) { chiudi(); o.push(v); } else assoluti.push(v); continue; }
    if (!flex && inLinea(k)) { fila.push(n); continue; }
    chiudi(); o.push(h(Vista, { e: x, key: 'e' + x.n, g: c, colonna, mar: flex ? undefined : margini(e, blocchi, blocchi.indexOf(x), inMezzo(figli, x, -1), inMezzo(figli, x, 1)) }));
  }
  chiudi(); mettiPseudo(c.after, 'after'); return o.concat(assoluti);
}
/* fra due blocchi c'è del testo o una scatola in linea? Allora i loro margini non si fondono */
function inMezzo(l: Nodo[], x: Elemento, verso: 1 | -1): boolean { for (let i = l.indexOf(x) + verso; i >= 0 && i < l.length; i += verso) { const n = l[i]!; if (vuoto(n)) continue; if (n.nodeType === 3) return true; const k = stileDi(n as Elemento); if (fuoriFlusso(k)) continue; return inLinea(k); } return false; }
/* ::before e ::after */
function Finto({ c, g }: { c: Calcolato; g: Calcolato }): ReactNode {
  const t = testoDi(c), s: any = dipinto(c, imbottitura(c, posto(c, g, /^column/.test(g['flex-direction'] || ''), null))), m = movimento(c); dentro(c, s);
  return h((m ? Mosso : View) as any, { ...(m ? { tipo: Nativo.View, moto: m } : null), style: s, pointerEvents: 'none' }, t ? h(Text, { allowFontScaling: !c.vars['--testo-fermo'], style: stileTesto(c) }, t) : conico(c));
}
/* le fette dei cerchi: l'anello del timer e quelli dei giorni */
function conico(c: Calcolato): ReactNode {
  const b = c['background-image']; if (!b || !/conic-gradient/.test(b)) return null;
  const m = /conic-gradient\((.*)\)$/.exec(pezzi(b, ',').find((x: string) => /conic/.test(x))!)!, p = pezzi(m[1]!, ','), [col, fino] = pezzi(p[0]!, ' '), sotto = pezzi(p[1] || 'transparent 0', ' ')[0]!, g = Math.min(359.99, Math.max(0, parseFloat(fino || '0'))), a = (g - 90) * Math.PI / 180;
  return h(Svg.Svg, { viewBox: '-50 -50 100 100', style: StyleSheet.absoluteFill, pointerEvents: 'none' } as any, h(Svg.Circle, { cx: 0, cy: 0, r: 50, fill: sotto }), g > .3 ? h(Svg.Path, { d: `M0 0 L0 -50 A50 50 0 ${g > 180 ? 1 : 0} 1 ${50 * Math.cos(a)} ${50 * Math.sin(a)} Z`, fill: col }) : null);
}
/* ------------------------------------------------------------- la griglia */
interface Traccia { fr: number; px?: number | undefined; min?: number | undefined; auto: boolean }
function tracce(t: string | undefined, c: Calcolato, largo: number, gap: number): Traccia[] {
  if (!t || t === 'none') return []; const a = ambito(c), o: Traccia[] = [], px = (x: string): number | undefined => { const n = conto(x, a); return n && n.u === 'px' ? n.n + n.pc * largo / 100 : undefined; };
  const una = (x: string): Traccia => { const m = /^minmax\((.*)\)$/.exec(x); if (m) { const [mi, ma] = pezzi(m[1]!, ','), r = una(ma!); return { ...r, min: px(mi!) || 0 }; } const f = /^([\d.]+)fr$/.exec(x); if (f) return { fr: +f[1]!, auto: false }; if (/^(auto|min-content|max-content|fit-content.*)$/.test(x)) return { fr: 0, auto: true }; return { fr: 0, px: px(x), auto: false }; };
  for (const x of pezzi(t, ' ')) { const m = /^repeat\(\s*([^,]+),(.*)\)$/.exec(x); if (!m) { if (x[0] !== '[') o.push(una(x)); continue; } const l = pezzi(m[2]!.trim(), ' ').map(una); let n = +m[1]!; if (!n) { const w = l.reduce((s, y) => s + (y.px ?? y.min ?? 0), 0) || 100; n = Math.max(1, Math.floor((largo + gap) / (w + gap))); } for (let i = 0; i < n; i++) o.push(...l); }
  return o;
}
function Griglia({ e, c }: { e: Elemento; c: Calcolato }): ReactNode {
  const [largo, metti] = useState(0), [auto, mettiAuto] = useState<Record<number, number>>({}), visti = useRef<Record<string, number>>({});
  const gx = typeof c['column-gap'] === 'number' ? c['column-gap'] : 0, gy = typeof c['row-gap'] === 'number' ? c['row-gap'] : 0, riempi = /auto-fi/.test(c['grid-template-columns'] || '');
  const voci: { n: Nodo[]; e: Elemento | null; k: Calcolato | null }[] = [], assoluti: ReactNode[] = []; let fila: Nodo[] = [];
  const chiudi = (): void => { if (fila.some((n) => !vuoto(n))) voci.push({ n: fila, e: null, k: null }); fila = []; };
  for (const q of ['before', 'after'] as const) if (c[q] && c[q]!.display !== 'none') assoluti.push(h(Finto, { key: q, c: c[q]!, g: c }));
  for (const n of e.childNodes) { if (!visibile(n)) continue; if (n.nodeType === 3) { fila.push(n); continue; } const x = n as Elemento, k = stileDi(x); chiudi(); if (daSolo(x, k)) continue; if (fuoriFlusso(k)) { assoluti.push(h(Vista, { e: x, key: 'e' + x.n, g: c })); continue; } if (k.display === 'contents') { for (const y of x.children) if (visibile(y)) voci.push({ n: [y], e: y, k: stileDi(y) }); continue; } voci.push({ n: [n], e: x, k }); } chiudi();
  voci.sort((a, b) => (a.k?.order || 0) - (b.k?.order || 0));
  const col = c['grid-auto-flow'] && /column/.test(c['grid-auto-flow']); let T = tracce(c['grid-template-columns'], c, largo || schermo.w - 64, gx);
  if (col && !T.length) T = voci.map(() => tracce(c['grid-auto-columns'] || 'auto', c, largo, gx)[0]!); if (!T.length) T = [{ fr: 1, auto: false }];
  const fileFisse = col && c['grid-template-rows'] && c['grid-template-rows'] !== 'none' ? tracce(c['grid-template-rows'], c, 0, gy).length : 0; if (fileFisse) { const n = Math.ceil(voci.length / fileFisse); while (T.length < n) T.push(tracce(c['grid-auto-columns'] || 'auto', c, largo, gx)[0]!); }
  /* ognuno al suo posto */
  const preso = new Set<string>(), posti = voci.map((v) => ({ v, r: 0, c: 0, sc: 1, sr: 1 })); let cr = 0, cc = 0;
  const campata = (a: any, b: any, tot: number): [number | undefined, number] => { const s = /^span (\d+)/.exec(String(a || '')), s2 = /^span (\d+)/.exec(String(b || '')), i = a !== undefined && a !== 'auto' && !s ? +a : undefined, f = b !== undefined && b !== 'auto' && !s2 ? +b : undefined, I = i === undefined ? undefined : (i < 0 ? tot + 1 + i : i - 1), F = f === undefined ? undefined : (f < 0 ? tot + 1 + f : f - 1); return [I, s ? +s[1]! : s2 ? +s2[1]! : I !== undefined && F !== undefined ? Math.max(1, F - I) : 1]; };
  const libero = (r: number, k: number, sc: number, sr: number): boolean => { if (k + sc > T.length) return false; for (let i = 0; i < sr; i++) for (let j = 0; j < sc; j++) if (preso.has((r + i) + ',' + (k + j))) return false; return true; };
  const occupa = (p: typeof posti[0]): void => { for (let i = 0; i < p.sr; i++) for (let j = 0; j < p.sc; j++) preso.add((p.r + i) + ',' + (p.c + j)); };
  const conR: [typeof posti[0], number | undefined, number | undefined][] = posti.map((p) => { const [a, sc] = campata(p.v.k?.['grid-column-start'], p.v.k?.['grid-column-end'], T.length), [b, sr] = campata(p.v.k?.['grid-row-start'], p.v.k?.['grid-row-end'], 1); p.sc = Math.min(sc, T.length); p.sr = sr; return [p, a, b]; });
  for (const [p, a, b] of conR) if (a !== undefined && b !== undefined) { p.c = a; p.r = b; occupa(p); }
  if (fileFisse) posti.forEach((p, i) => { p.r = i % fileFisse; p.c = Math.floor(i / fileFisse); occupa(p); });
  else for (const [p, a, b] of conR) { if (a !== undefined && b !== undefined) continue; if (b !== undefined) { p.r = b; let k = 0; while (!libero(b, k, p.sc, p.sr) && k < T.length) k++; p.c = k; occupa(p); continue; } if (a !== undefined) { let r = a < cc ? cr + 1 : cr; while (!libero(r, a, p.sc, p.sr)) r++; p.r = r; p.c = a; cr = r; cc = a + p.sc; occupa(p); continue; } while (!libero(cr, cc, p.sc, p.sr)) { cc++; if (cc + p.sc > T.length) { cc = 0; cr++; } } p.r = cr; p.c = cc; cc += p.sc; occupa(p); }
  const righe = posti.reduce((m, p) => Math.max(m, p.r + p.sr), 0), ai = c['align-items'], ji = c['justify-items'];
  const cella = (p: typeof posti[0], chiave: string, largaPropria = true): ReactNode => {
    const t = T.slice(p.c, p.c + p.sc), fr = t.reduce((s, x) => s + x.fr, 0), fisse = t.reduce((s, x) => s + (x.px ?? (x.auto ? auto[T.indexOf(x)] || 0 : 0)), 0) + gx * (p.sc - 1), au = !fr && t.some((x) => x.auto), K = p.v.k;
    const s: any = { flexDirection: 'column', position: 'static' }; if (largaPropria) { if (fr) { s.flexGrow = fr; s.flexBasis = fisse; s.flexShrink = 1; s.minWidth = t[0]!.min || 0; } else if (au) { s.flexShrink = 0; if (T.every((x) => !x.fr) && !/start|center|end|space|left|right/.test(c['justify-content'] || '')) s.flexGrow = 1; s.minWidth = t.length > 1 ? fisse : Math.max(t[0]!.min || 0, righe > 1 ? auto[p.c] || 0 : 0); } else { s.width = fisse; s.flexShrink = 0; } }
    const a = K?.['align-self'] && K['align-self'] !== 'auto' ? K['align-self'] : ai, j = K?.['justify-self'] && K['justify-self'] !== 'auto' ? K['justify-self'] : ji; s.alignItems = allinea(j || 'stretch'); if (a && !/^(stretch|normal|baseline)$/.test(a)) s.justifyContent = giustifica(a); const tira = !a || a === 'stretch' || a === 'normal';
    const misuraAuto = au && t.length === 1 && righe > 1 ? (ev: any) => { const w = ev.nativeEvent.layout.width; visti.current[p.r + ',' + p.c] = w; if (w > (auto[p.c] || 0) + .5) mettiAuto((o) => ({ ...o, [p.c]: Math.max(o[p.c] || 0, w) })); } : undefined;
    return h(View, { key: chiave, style: s, onLayout: misuraAuto } as any, p.v.e ? h(Vista, { e: p.v.e, g: c, key: 'e' + p.v.e.n, cella: tira ? 'tira' : 'sta' }) : Riga({ l: p.v.n, c, chiave: 't' }));
  };
  const riga = (l: typeof posti, r: number, da: number, a: number): ReactNode => { const o: ReactNode[] = []; let k = da; for (const p of l.slice().sort((x, y) => x.c - y.c)) { while (k < p.c) { o.push(vuota(k)); k++; } o.push(cella(p, 'c' + (p.v.e ? p.v.e.n : p.c))); k = p.c + p.sc; } while (k < a) { o.push(vuota(k)); k++; } return h(View, { key: 'r' + r, style: { flexDirection: 'row', columnGap: gx, alignItems: 'stretch', position: 'static', justifyContent: T.some((x) => x.fr) ? 'flex-start' : giustifica(c['justify-content'] || 'normal'), flexGrow: c.height || c['min-height'] || righe === 1 ? 1 : 0 } }, ...o); };
  const vuota = (k: number): ReactNode => { const t = T[k]!; return h(View, { key: 'v' + k, style: t.fr ? { flexGrow: t.fr, flexBasis: 0, minWidth: t.min || 0 } : { width: t.px ?? auto[k] ?? 0, flexShrink: 0 } }); };
  let corpo: ReactNode[]; const alti = posti.filter((p) => p.sr > 1);
  if (T.length === 1) corpo = posti.slice().sort((a, b) => a.r - b.r).map((p) => { const x: any = cella(p, 'c' + (p.v.e ? p.v.e.n : p.r), false); return h(View, { ...x.props, key: x.key, style: [x.props.style, { flexGrow: righe === 1 ? 1 : 0 }] }); });
  else if (alti.length) {
    /* chi occupa più righe sta in una colonna sua, accanto al resto */
    const cA = alti[0]!.c, resto = posti.filter((p) => p.sr === 1), prima = resto.filter((p) => p.c < cA), dopo = resto.filter((p) => p.c >= cA + alti[0]!.sc), blocco = (l: typeof posti, da: number, a: number, k: string): ReactNode => { if (!l.length) return null; const t = T.slice(da, a), fr = t.reduce((s, x) => s + x.fr, 0), R = [...new Set(l.map((p) => p.r))].sort((x, y) => x - y); return h(View, { key: k, style: { rowGap: gy, position: 'static', ...(fr ? { flexGrow: fr, flexBasis: 0, flexShrink: 1, minWidth: 0 } : { flexShrink: 0 }) } }, ...R.map((r) => riga(l.filter((p) => p.r === r), r, da, a))); };
    corpo = [h(View, { key: 'x', style: { flexDirection: 'row', columnGap: gx, position: 'static', flexGrow: 1 } }, blocco(prima, 0, cA, 'p'), cella(alti[0]!, 'alto'), blocco(dopo, cA + alti[0]!.sc, T.length, 'd'))];
  } else corpo = Array.from({ length: righe }, (_x, r) => riga(posti.filter((p) => p.r === r), r, 0, T.length));
  return h(View, { style: { position: 'static', flexDirection: 'column', rowGap: gy, flexGrow: 1, alignSelf: 'stretch' }, onLayout: riempi ? (ev: any) => metti(ev.nativeEvent.layout.width) : undefined } as any, ...corpo, ...assoluti);
}
/* ------------------------------------------------------------- i disegni */
const SV: Record<string, any> = { svg: Svg.Svg, g: Svg.G, path: Svg.Path, circle: Svg.Circle, rect: Svg.Rect, line: Svg.Line, text: Svg.Text, tspan: Svg.TSpan, defs: Svg.Defs, linearGradient: Svg.LinearGradient, radialGradient: Svg.RadialGradient, stop: Svg.Stop, clipPath: Svg.ClipPath, mask: Svg.Mask, polyline: Svg.Polyline, polygon: Svg.Polygon, ellipse: Svg.Ellipse, use: Svg.Use };
const GEO = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'id', 'offset', 'gradientUnits', 'gradientTransform', 'clipPathUnits', 'fx', 'fy', 'transform', 'mask'];
function disegno(e: Elemento, soloLui?: unknown): ReactNode {
  const T = SV[e.localName], c0 = stileDi(e), q = e.__mosso as Record<string, string> | undefined, c: Calcolato = q && c0 ? { ...c0, transform: q.transform ?? c0.transform, opacity: q.opacity !== undefined ? +q.opacity : c0.opacity, 'stroke-dasharray': q.strokeDasharray ?? c0['stroke-dasharray'], 'stroke-dashoffset': q.strokeDashoffset ?? c0['stroke-dashoffset'], 'stroke-width': q.strokeWidth !== undefined ? +q.strokeWidth : c0['stroke-width'] } : c0; if (!T || !c || c.display === 'none' || (c.visibility === 'hidden' && e.localName !== 'g' && e.localName !== 'svg')) return null; const p: any = { key: e.n };
  for (const k of GEO) { const v = e.attr.get(k); if (v !== undefined) p[k] = /^[+-]?\.\d+$/.test(v) ? String(+v) : v; } for (const k of ['r', 'cx', 'cy', 'x', 'y', 'width', 'height', 'rx']) if (typeof c[k] === 'number') p[k] = c[k];
  const cp = e.attr.get('clip-path') || (c['clip-path'] && /^url/.test(c['clip-path']) ? c['clip-path'] : ''); if (cp) p.clipPath = cp; p.fill = e.attr.get('fill')?.startsWith('url') && !/url/.test(c.fill || '') ? e.attr.get('fill') : c.fill ?? '#000'; p.stroke = 'none'; if (c.stroke && c.stroke !== 'none') { p.stroke = e.attr.get('stroke')?.startsWith('url') ? e.attr.get('stroke') : c.stroke; p.strokeWidth = typeof c['stroke-width'] === 'string' ? parseFloat(c['stroke-width']) : c['stroke-width'] ?? 1; if (c['stroke-linecap']) p.strokeLinecap = c['stroke-linecap']; if (c['stroke-linejoin']) p.strokeLinejoin = c['stroke-linejoin']; const pl = e.attr.get('pathLength') ?? e.attr.get('pathlength'), tratto = pl && p.d ? lunga(p.d) / +pl : 1; if (c['stroke-dasharray'] && c['stroke-dasharray'] !== 'none') p.strokeDasharray = String(c['stroke-dasharray']).split(/[\s,]+/).map((v) => parseFloat(v) * tratto); if (c['stroke-dashoffset'] !== undefined) p.strokeDashoffset = parseFloat(c['stroke-dashoffset']) * tratto; }
  if (typeof c.opacity === 'number') p.opacity = c.opacity; else if (c.opacity !== undefined) p.opacity = +c.opacity; for (const [a, b] of [['fill-opacity', 'fillOpacity'], ['stroke-opacity', 'strokeOpacity'], ['stop-opacity', 'stopOpacity']] as const) if (c[a] !== undefined) p[b] = +c[a]; if (c['stop-color']) p.stopColor = c['stop-color'];
  const tr = trasforma(c.transform); if (tr) { const o = c['transform-origin'] ? pezzi(c['transform-origin'], ' ').map(parseFloat) : null; delete p.transform; for (const t of tr) { const k = Object.keys(t)[0]!; const v = t[k]; if (k === 'translateX') p.translateX = (p.translateX || 0) + v; else if (k === 'translateY') p.translateY = (p.translateY || 0) + v; else if (k === 'scale') p.scale = v; else if (k === 'scaleX') p.scaleX = v; else if (k === 'scaleY') p.scaleY = v; else if (k === 'rotate') p.rotation = parseFloat(v); } if (o) { p.originX = o[0]; p.originY = o[1]; } }
  if (e.localName === 'text' || e.localName === 'tspan') { p.fontSize = c.em; p.fontWeight = stileTesto(c).fontWeight; p.textAnchor = c['text-anchor'] || 'start'; const dy = e.attr.get('dy'); if (dy) p.y = parseFloat(String(p.y ?? 0)) + parseFloat(dy) * (/em/.test(dy) ? c.em : 1); const db = e.attr.get('dominant-baseline') || c['dominant-baseline']; if (/central|middle/.test(db || '')) p.y = parseFloat(String(p.y ?? 0)) + c.em * .355; else if (/hanging|before/.test(db || '')) p.y = parseFloat(String(p.y ?? 0)) + c.em * .8; /* il contorno sotto alla scritta (`paint-order: stroke`): Android lo mette sopra e la cancella, quindi si scrive due volte */
    if (/^stroke/.test(c['paint-order'] || '') && p.stroke !== 'none') return h(Svg.G, { key: e.n } as any, h(T, { ...p, key: 'c' }, e.textContent), h(T, { ...p, key: 's', stroke: 'none' }, e.textContent));
    return h(T, p, e.textContent); }
  return h(T, p, ...(soloLui === true ? [] : tratti(e)));
}
const tratti = (e: Elemento): ReactNode[] => unisci(e.children.map((x) => disegno(x)));
/* ogni tratto è una vista di Android: quelli vicini con lo stesso stile diventano uno solo. Un'icona ne aveva
   anche cinque, una schermata quasi cento. Chi si muove (`__mosso`) o ha qualcosa di suo resta da solo */
/* un cerchio come tratto, sempre nello stesso verso: così anche i puntini pieni si uniscono senza bucarsi */
function comeTratto(x: any): any {
  if (x.type !== Svg.Circle) return x; const { cx = 0, cy = 0, r, ...p } = x.props, a = +cx, b = +cy, q = +r; if (!(q > 0) || Number.isNaN(a + b)) return x;
  return h(Svg.Path, { ...p, key: x.key, d: `M${a - q} ${b}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0z`, tondo: 1 });
}
function unisci(l: ReactNode[]): ReactNode[] {
  const o: any[] = []; let firma = '';
  for (const y of l as any[]) {
    if (!y) continue; const x = comeTratto(y), t = x.type === Svg.Path && x.props.opacity === undefined && !x.props.strokeDasharray && !x.props.id && !x.props.clipPath && !x.props.mask && (x.props.fill === 'none' || (x.props.tondo && x.props.stroke === 'none')), q = t ? JSON.stringify({ ...x.props, d: 0, tondo: 0 }) : '', u = o[o.length - 1];
    if (q && q === firma && /^M/.test(x.props.d)) o[o.length - 1] = h(Svg.Path, { ...u.props, key: u.key, d: u.props.d + x.props.d }); else { o.push(x); firma = q; }
  }
  return o;
}
const misuraSvg = (e: Elemento, c: Calcolato): any => { const n = (k: 'width' | 'height'): any => { const v = c[k]; return v !== undefined && v !== 'auto' ? v : (e.attr.get(k) && !/%/.test(e.attr.get(k)!) ? +parseFloat(e.attr.get(k)!) : undefined); }, w = n('width'), a = n('height'), vb = (e.attr.get('viewBox') || '').split(/[\s,]+/).map(Number), s: any = {}; if (w !== undefined) s.width = w; else s.width = '100%'; if (a !== undefined) s.height = a; else if (vb.length === 4) s.aspectRatio = vb[2]! / vb[3]!; return s; };

/* la freccetta delle tendine: nel sito è un disegno scritto nel foglio di stile, e qui è proprio quello */
function freccia(c: Calcolato): ReactNode {
  const f = c['background-image']; if (!f || !/url\(/.test(f)) return null; const col = /stroke='%23([0-9a-fA-F]{6})'/.exec(f), d = /\bd='([^']+)'/.exec(f), m = parseFloat(c['background-size'] || '') || 15, r = /right\s+([\d.]+)px/.exec(c['background-position'] || ''); if (!d) return null;
  return h(View, { style: { position: 'absolute', right: r ? +r[1]! : 10, top: 0, bottom: 0, justifyContent: 'center' }, pointerEvents: 'none' }, h(Svg.Svg, { width: m, height: m, viewBox: '0 0 24 24' } as any, h(Svg.Path, { d: d[1]!, fill: 'none', stroke: col ? '#' + col[1] : c.color, strokeWidth: 2.2, strokeLinecap: 'round' })));
}
/* ------------------------------------------------------------- i campi */
let apriScelta: (e: Elemento) => void = () => { /* la mette la radice */ }; export function mettiScelta(f: typeof apriScelta): void { apriScelta = f; }
/* il campo nativo di ogni elemento: il fuoco va a lui, non alla scatola che lo contiene */
export const CAMPI = new WeakMap<Elemento, any>();
const DATA = /^(date|time|datetime-local|month|week)$/;
const PROTO = Object.getOwnPropertyDescriptor(Campo.prototype, 'value')!;
/* scrive come chi usa il campo, non come il codice: React se ne accorge da qui */
export function scriviCampo(e: Elemento, v: string): void { PROTO.set!.call(e, v); (e as Campo).oggetto = true; e.dispatchEvent(new Evento('input', { bubbles: true, inputType: 'insertText', data: v })); }
const TASTI: Record<string, string> = { numeric: 'number-pad', decimal: 'decimal-pad', email: 'email-address', url: 'url', tel: 'phone-pad', search: 'default' };
function CampoVivo({ e, c, s }: { e: Campo; c: Calcolato; s: any }): ReactNode {
  /* il fuoco può essere arrivato prima della vista */
  const vivo = useRef<any>(null); useEffect(() => { if (doc.activeElement === e) { const v = vivo.current; const t = setTimeout(() => { if (doc.activeElement === e && v && !v.isFocused?.()) v.focus(); }, 60); return () => clearTimeout(t); } return undefined; }, [e]);
  const area = e.localName === 'textarea', t = e.type, righe = +(e.getAttribute('rows') || 2), ts = stileTesto(c); if (!area) { if (s.height === undefined) s = { ...s, height: Math.max(s.minHeight || 0, altezzaRiga(c) + (s.paddingTop || 0) + (s.paddingBottom || 0) + (s.borderTopWidth || 0) + (s.borderBottomWidth || 0)) }; delete ts.lineHeight; } const libera = c['field-sizing'] === 'content';
  const cresce = area && (libera || e.style.dati.height !== undefined), { height: _h, ...sc } = s; if (cresce) s = sc;
  const campo = (stile: any, intero = false): ReactNode => h(TextInput, { ...(intero ? { scrollEnabled: false } : null),
    ref: (v: any) => { vivo.current = v; if (v) CAMPI.set(e, v); return cresce || !v ? undefined : rif(e)(v); }, style: cresce ? stile : [s, ts, area ? { textAlignVertical: 'top', minHeight: Math.max(s.minHeight || 0, (libera ? 1 : righe) * altezzaRiga(c) + (s.paddingTop || 0) + (s.paddingBottom || 0)) } : { textAlignVertical: 'center', /* la riga sta già al centro dell'altezza: col margine dentro, Android la taglia sopra e sotto */ paddingTop: 0, paddingBottom: 0, paddingLeft: s.paddingLeft || 0, paddingRight: s.paddingRight || 0 }], value: e.value, multiline: area, placeholder: e.placeholder, placeholderTextColor: c.placeholder || c.color, editable: !e.disabled && !e.readOnly, secureTextEntry: t === 'password',
    keyboardType: TASTI[e.getAttribute('inputmode') || ''] || (t === 'number' ? 'numeric' : TASTI[t] || 'default'), returnKeyType: ({ done: 'done', enter: 'default', go: 'go', next: 'next', search: 'search', send: 'send' } as any)[e.getAttribute('enterkeyhint') || (area ? 'enter' : 'done')], autoCapitalize: t === 'url' || t === 'email' ? 'none' : 'sentences', autoCorrect: t !== 'url' && t !== 'email', maxLength: e.hasAttribute('maxlength') ? +e.getAttribute('maxlength')! : undefined,
    submitBehavior: area ? 'newline' : 'submit', underlineColorAndroid: 'transparent', accessibilityLabel: nome(e), onChangeText: (v: string) => scriviCampo(e, v), onFocus: () => doc.mettiFuoco(e), onBlur: () => doc.togliFuoco(e), onSelectionChange: (x: any) => { e.selectionStart = x.nativeEvent.selection.start; e.selectionEnd = x.nativeEvent.selection.end; },
    onSubmitEditing: () => { const k = new Evento('keydown', { bubbles: true, cancelable: true, key: 'Enter', code: 'Enter', keyCode: 13 }); if (!e.dispatchEvent(k)) return; if (e.form) e.form.requestSubmit(); else if (e.oggetto) { e.oggetto = false; e.dispatchEvent(new Evento('change', { bubbles: true })); } }
  } as any);
  if (!cresce) return campo(null);
  /* la misura la dà il testo, scritto sotto e trasparente: il campo gli sta sopra, uguale */
  const pad: any = {}, fuori: any = { position: 'relative' }; for (const k in s) (/^padding/.test(k) ? pad : fuori)[k] = s[k]; if (fuori.position === 'static') fuori.position = 'relative';
  return h(View, { ref: rif(e), style: fuori }, h(Text, { style: [ts, pad, { opacity: 0, paddingRight: (pad.paddingRight || 0) + 3, minHeight: altezzaRiga(c) + (pad.paddingTop || 0) + (pad.paddingBottom || 0) }], 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' } as any, (e.value || e.placeholder) + (/\n$/.test(e.value) ? ' ' : '')), campo([StyleSheet.absoluteFill, ts, pad, { textAlignVertical: 'top' }], true));
}
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export const scrittaData = (t: string, v: string): string => !v ? (t === 'time' ? '--:--' : 'gg/mm/aaaa') : t === 'date' ? v.split('-').reverse().join('/') : t === 'month' ? MESI[+v.slice(5, 7) - 1] + ' ' + v.slice(0, 4) : v.replace('T', ' ');

/* ---------------------------------------------------------- accessibilità */
const RUOLI: Record<string, string> = { button: 'button', a: 'link', h1: 'header', h2: 'header', h3: 'header', img: 'image', select: 'combobox', summary: 'button' }, RU: Record<string, string> = { button: 'button', switch: 'switch', checkbox: 'checkbox', radio: 'radio', tab: 'tab', img: 'image', heading: 'header', link: 'link', alert: 'alert', menuitem: 'menuitem', progressbar: 'progressbar', slider: 'adjustable', dialog: 'none' };
const nome = (e: Elemento): string | undefined => { const a = e.getAttribute('aria-label'); if (a) return a; const d = e.getAttribute('aria-labelledby'), x = d && doc.getElementById(d.split(' ')[0]!); if (x) return x.textContent; if (e.id && /input|select|textarea/.test(e.localName)) { const l = doc.querySelector('label[for="' + e.id + '"]'); if (l) return l.textContent.trim(); } return e.getAttribute('title') || undefined; };
function accesso(e: Elemento): any {
  const r = e.getAttribute('role'), ruolo = r ? RU[r] : RUOLI[e.localName], tocca = /^(button|a|select|summary)$/.test(e.localName) || r === 'button' || e.localName === 'input', p: any = { };
  if (e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('inert')) { p.importantForAccessibility = 'no-hide-descendants'; p['aria-hidden'] = true; return p; }
  if (ruolo) p.accessibilityRole = ruolo; if (tocca || r === 'img' || r === 'switch') p.accessible = true; const n = nome(e); if (n) p.accessibilityLabel = n;
  const st: any = {}; const q = (k: string): boolean | undefined => { const v = e.getAttribute(k); return v === null ? undefined : v === 'true' || v === 'page'; }; const ch = q('aria-checked') ?? (e.localName === 'input' && /checkbox|radio/.test((e as Campo).type) ? (e as Campo).checked : undefined), se = q('aria-pressed') ?? q('aria-selected') ?? q('aria-current'), ex = q('aria-expanded'); if (ch !== undefined) st.checked = ch; if (se !== undefined) st.selected = se; if (ex !== undefined) st.expanded = ex; if (e.hasAttribute('disabled')) st.disabled = true; if (Object.keys(st).length) p.accessibilityState = st;
  if (tocca) p.onAccessibilityTap = () => e.click(); const lv = e.getAttribute('aria-live'); if (lv && lv !== 'off') p.accessibilityLiveRegion = lv; if (r === 'dialog' || r === 'alertdialog') p.accessibilityViewIsModal = true; return p;
}
/* un bersaglio più grande del disegno: nel sito lo fa uno ::before che sporge */
const sporge = (c: Calcolato): any => { const o: any = {}; for (const k of [c.before, c.after]) if (k && k.position === 'absolute' && !/[^, 0()rgba]/.test(k['background-color'] || '')) for (const l of ['top', 'right', 'bottom', 'left']) if (typeof k[l] === 'number' && k[l] < 0) o[l] = Math.max(o[l] || 0, -k[l]); return Object.keys(o).length ? o : undefined; };

/* `flex-basis: calc(100% - 48px)`: ci vuole la misura vera del padre */
function usaBase(e: Elemento, c: Calcolato | undefined): number {
  const m = c && c['flex-basis'] && typeof c['flex-basis'] === 'object' ? c['flex-basis'] : null, [base, metti] = useState(0);
  useLayoutEffect(() => { if (!m || !e.parentElement) return; const p = stileDi(e.parentElement), w = misura(e.parentElement).width - ['padding-left', 'padding-right', 'border-left-width', 'border-right-width'].reduce((t, k) => t + (typeof p[k] === 'number' ? p[k] : 0), 0), n = w * m.pc / 100 + m.px; if (n > 0 && Math.abs(n - base) > .5) metti(n); });
  return m ? base : 0;
}
/* un'etichetta dentro a una frase è alta quanto il suo carattere, non quanto la riga che la ospita */
const IN_RIGA = new WeakMap<Calcolato, Calcolato>(); const inRigaDi = (c: Calcolato): Calcolato => { let r = IN_RIGA.get(c); if (!r) IN_RIGA.set(c, r = { ...c, 'line-height': 'normal' }); return r; };
/* ------------------------------------------------------------- una vista */
interface PV { e: Elemento; g?: Calcolato | null; colonna?: boolean; mar?: any; inTesto?: boolean; inRiga?: boolean; riga?: Calcolato; cella?: 'tira' | 'sta' }
export const Vista = memo(function Vista({ e, g, colonna, mar, inTesto, inRiga, riga, cella }: PV): ReactNode {
  usaElemento(e); const [lato, mettiLato] = useState(0), [serve, mettiServe] = useState(false), c0 = stileDi(e), c = inTesto && c0 && c0.display === 'inline' && c0['line-height'] !== 'normal' ? inRigaDi(c0) : c0, base = usaBase(e, c); if (!c || c.display === 'none') return null;
  const s = posto(c, g || null, !!colonna, e); if (base) s.flexBasis = base;
  /* chi parte da zero e cresce (flex: 1) si divide lo spazio in parti uguali, e il minimo conta solo se non ci sta:
     Yoga invece lo somma prima di dividere, e le voci della barra venivano larghe diverse */
  const minimoSuo = s.flexBasis === 0 && s.flexGrow && s.minWidth && c!['min-width'] === undefined ? s.minWidth : 0; if (minimoSuo && !serve) delete s.minWidth; if (mar) { Object.assign(s, mar); } if (cella === 'tira' && !fuoriFlusso(c) && s.height === undefined) s.flexGrow = 1; if (inTesto && e.localName !== 'svg' && e.localName !== 'img' && e.textContent.trim()) s.transform = [{ translateY: (typeof c['padding-bottom'] === 'number' ? c['padding-bottom'] : 0) + Math.max(0, (altezzaRiga(c) - c.em * 1.17) / 2 + c.em * .244) }];
  if (inTesto || inRiga) { delete s.alignSelf; if (inRiga) { s.flexShrink = duroAlmeno(e); const va = c['vertical-align']; if (va === 'middle') s.alignSelf = 'center'; else if (riga && (e.localName === 'svg' || e.localName === 'img' || e.localName === 'textarea')) { if (va === 'top') s.alignSelf = 'flex-start'; else { s.alignSelf = 'flex-end'; s.marginBottom = (s.marginBottom || 0) + sottoRiga(riga, va); } } } }
  if (e.localName === 'svg') { const d = (disegno(e, true) as any)?.props; const m = misuraSvg(e, c), v = { ...d, ...(m.width !== undefined ? { width: m.width } : {}), ...(m.height !== undefined ? { height: m.height } : {}) }; delete v.transform; delete v.translateX; delete v.translateY; delete v.scale; delete v.scaleX; delete v.scaleY; delete v.rotation; delete v.opacity; const mo = movimento(c); if (/%/.test(String(v.width))) v.width = '100%'; if (e.attr.get('preserveAspectRatio')) v.preserveAspectRatio = e.attr.get('preserveAspectRatio'); v.viewBox = e.attr.get('viewBox') || undefined; if (v.height === undefined && m.aspectRatio) v.height = '100%'; return h((mo ? Mosso : View) as any, { ...(mo ? { tipo: Nativo.View, moto: mo, rif: rif(e) } : { ref: rif(e) }), style: [s, dipinto(c), m, s.position === 'static' && { flexShrink: 0 }], pointerEvents: 'none', ...accesso(e) }, h(Svg.Svg, v, ...tratti(e))); }
  imbottitura(c, s); const giu = s.transform; dipinto(c, s); if (giu && !c.transform) s.transform = giu; const pil = pillola(c); if (pil) s.borderRadius = (lato || Math.min(typeof c.width === 'number' ? c.width : 1e3, typeof c.height === 'number' ? c.height : Math.max(typeof c['min-height'] === 'number' ? c['min-height'] : 0, altezzaRiga(c) + (s.paddingTop || 0) + (s.paddingBottom || 0)))) * CURVA / 2;
  const quantoPil = pil || minimoSuo ? (x: any): void => { const q = x.nativeEvent.layout, n = Math.min(q.width, q.height); if (pil && Math.abs(n - lato) > .5) mettiLato(n); if (minimoSuo && !serve && q.width + .5 < minimoSuo) mettiServe(true); } : undefined; const pe = c['pointer-events'] === 'none' ? 'none' : undefined;
  if (e instanceof Tela) return h(View, { style: [s, { position: 'absolute', top: 0, left: 0, width: schermo.w, height: schermo.h }], pointerEvents: 'none' }, h(Svg.Svg, { width: schermo.w, height: schermo.h }, ...[...e.pezzi].map(([k, d]) => h(Svg.Path, { key: k, d, fill: k }))));
  if (e.localName === 'img') return h(Image, { ref: rif(e), style: s, source: { uri: e.getAttribute('src') || '' }, accessibilityLabel: e.getAttribute('alt') || undefined } as any);
  if (e.localName === 'input' || e.localName === 'textarea') {
    const i = e as Campo; if (i.type === 'hidden') return null;
    if (/^(checkbox|radio|file|range|button|submit)$/.test(i.type)) return h(View, { ref: rif(e), style: s, ...accesso(e) });
    if (!DATA.test(i.type)) return h(CampoVivo, { e: i, c, s });
    return h(View, { ref: rif(e), style: [s, { justifyContent: 'center' }, s.width === undefined && !s.flexGrow && !((s.minWidth || 0) >= 100) && { minWidth: Math.max(s.minWidth || 0, c.em * (i.type === 'time' ? 7.3 : 10.3)) }], ...accesso(e), accessibilityValue: { text: i.value } }, h(Text, { style: [stileTesto(c), c.vars['--inchiostro-1'] && !/, 0\)$/.test(c.color) && { color: colore(sciogli('var(--inchiostro-1)', ambito(c)) || '', ambito(c)) || c.color }], numberOfLines: 1 } as any, scrittaData(i.type, i.value)));
  }
  if (e.localName === 'select') { if (s.position === 'static') s.position = 'relative'; const o = (e as Scelta).options[(e as Scelta).selectedIndex]; return h(View, { ref: rif(e), style: [s, { justifyContent: 'center' }, dentro({ ...c, display: 'block' } as any)], onLayout: quantoPil, ...accesso(e), accessibilityValue: { text: o ? o.text : '' } }, h(Text, { style: [stileTesto(c), { textAlign: c['text-align'] === 'right' || c['text-align'] === 'end' ? 'right' : c['text-align'] === 'center' ? 'center' : 'left' }], numberOfLines: 1 } as any, o ? o.text : ''), s.width === undefined ? h(Text, { style: [stileTesto(c), { height: 0, opacity: 0 }], numberOfLines: 1, 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' } as any, (e as Scelta).options.reduce((m: string, x: any) => x.text.length > m.length ? x.text : m, '')) : null, freccia(c)); }
  const m = movimento(c), yy = /^(auto|scroll)$/.test(c['overflow-y'] || ''), xx = /^(auto|scroll)$/.test(c['overflow-x'] || ''), a = accesso(e), hs = sporge(c);
  if ((yy || xx) && e.localName !== 'body') return h(Scorrevole, { e, c, s, m, lato: xx && !yy, a });
  dentro(c, s);
  if (e.localName === 'button' && !eFlex(c) && !eGriglia(c)) s.justifyContent = 'center';
  if (c.position === 'sticky' && !m && (typeof c.top === 'number' || typeof c.bottom === 'number')) return h(Incollato, { e, c, s, resto: { pointerEvents: pe, hitSlop: hs, ...a }, figli: [conico(c), ...figliDi(e, c)] });
  /* chi si è mosso una volta resta una vista che si muove: cambiare tipo rimonterebbe tutto quello che ha dentro */
  const diLato = e.parentElement?.id === 'vista' && !/\b(topbar|testa-porta|porta-nav)\b/.test(e.getAttribute('class') || ''); if (m || diLato) e.__siMuove = true; if (e.__siMuove) return h(Mosso, { diLato, tipo: Nativo.View, moto: m || FERMO, rif: rif(e), style: s, pointerEvents: pe, hitSlop: hs, onLayout: quantoPil, ...a } as any, conico(c), ...figliDi(e, c));
  return h(View, { ref: rif(e), style: s, pointerEvents: pe, hitSlop: hs, onLayout: quantoPil, ...a }, conico(c), ...figliDi(e, c));
}, (a, b) => a.e === b.e && a.g === b.g && a.colonna === b.colonna && a.inTesto === b.inTesto && a.inRiga === b.inRiga && a.cella === b.cella && a.mar?.marginTop === b.mar?.marginTop && a.mar?.marginBottom === b.mar?.marginBottom);
const duroAlmeno = (e: Elemento): number => (stileDi(e)['flex-shrink'] === 0 ? 0 : 1);
/* CHI RESTA FERMO MENTRE SI SCORRE (`position: sticky`): i giorni della Settimana, «Continua» nel primo avvio.
   Lo sposta il telefono insieme allo scorrimento, senza passare da JavaScript: se no tremerebbe */
interface Scorre { y: Nativo.Value; ora: () => number; alto: () => number; sopra: () => number }
const Scorrendo = createContext<Scorre | null>(null);
function Incollato({ e, c, s, resto, figli }: { e: Elemento; c: Calcolato; s: any; resto: any; figli: ReactNode[] }): ReactNode {
  const k = useContext(Scorrendo), [lim, metti] = useState<[number, number] | null>(null), su = typeof c.top === 'number', d = (su ? c.top : c.bottom) as number;
  const conta = (): void => { if (!k || !e.parentElement) return; const a = misura(e), p = misura(e.parentElement), y = k.ora(), nat = a.top + y - k.sopra(), fine = p.bottom + y - k.sopra(); const n: [number, number] = su ? [nat - d - Math.max(0, schermo.sicuro.top - k.sopra()), Math.max(0, fine - nat - a.height)] : [nat + a.height + d - k.alto(), Math.max(0, nat - (p.top + y - k.sopra()))]; if (!lim || Math.abs(n[0] - lim[0]) > 1 || Math.abs(n[1] - lim[1]) > 1) metti(n); };
  const t = k && lim && lim[1] > 0 ? su ? k.y.interpolate({ inputRange: [lim[0], lim[0] + lim[1]], outputRange: [0, lim[1]], extrapolate: 'clamp' }) : k.y.interpolate({ inputRange: [lim[0] - lim[1], lim[0]], outputRange: [-lim[1], 0], extrapolate: 'clamp' }) : 0;
  return h(Nativo.View, { ...resto, ref: rif(e), style: [s, { transform: [{ translateY: t }] }], onLayout: () => { requestAnimationFrame(conta); } } as any, ...figli);
}
function Scorrevole({ e, c, s, m, lato, a }: { e: Elemento; c: Calcolato; s: any; m: any; lato: boolean; a: any }): ReactNode {
  const r = useRef<any>(null), fuori: any = {}, in_: any = {}; for (const k in s) (/^padding/.test(k) ? in_ : fuori)[k] = s[k];
  const q = SCORRE.get(e) || { rif: null, w: 0, h: 0, cw: 0, ch: 0 }; useEffect(() => { q.rif = r.current; SCORRE.set(e, q); if (e.scrollTop_ || e.scrollLeft_) r.current?.scrollTo?.({ x: e.scrollLeft_, y: e.scrollTop_, animated: false }); return () => { SCORRE.delete(e); }; }, [e]);
  dentro({ ...c, 'overflow-x': 'visible', 'overflow-y': 'visible' } as any, in_); if (!eFlex(c)) in_.flexDirection = 'column'; if (lato) in_.minWidth = '100%'; else if (eFlex(c)) in_.flexGrow = 1; /* non minHeight: 100%, che Android calcola sull'altezza massima: ogni pannello si allungava fino in cima */
  const S: any = m ? Mosso : lato ? ScrollView : Nativo.ScrollView, y = useRef(new Nativo.Value(0)).current, k = useRef<Scorre>({ y, ora: () => e.scrollTop_, alto: () => q.h, sopra: () => misura(e).top }).current;
  const scorso = (x: any): void => { e.scrollTop_ = x.nativeEvent.contentOffset.y; e.scrollLeft_ = x.nativeEvent.contentOffset.x; e.dispatchEvent(new Evento('scroll')); }, ev = useRef(lato ? scorso : Nativo.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web', listener: scorso })).current;
  const presa = useRef((v: any) => { r.current = v; return v ? rif(e)(v.getNativeScrollRef ? v.getNativeScrollRef() || v : v) : undefined; }).current;
  return h(S, { ...(m ? { tipo: Nativo.ScrollView, moto: m, rif: presa } : { ref: presa }), style: [{ flexGrow: 0, flexShrink: 1 }, fuori], contentContainerStyle: in_, horizontal: lato, nestedScrollEnabled: true, keyboardShouldPersistTaps: 'handled', showsVerticalScrollIndicator: false, showsHorizontalScrollIndicator: false, overScrollMode: 'never', scrollEventThrottle: 16, scrollEnabled: !e.hasAttribute('data-fermo'), onLayout: (x: any) => { q.w = x.nativeEvent.layout.width; q.h = x.nativeEvent.layout.height; }, onContentSizeChange: (w: number, k: number) => { q.cw = w; q.ch = k; }, onScroll: ev, ...a }, h(Scorrendo.Provider, { value: lato ? null : k }, ...figliDi(e, c)));
}
/* ------------------------------------------------------------- la pagina */
const sfocaDietro = (c: Calcolato): number => { const m = /blur\(([\d.]+)px\)/.exec(c['backdrop-filter'] || ''), a = +((c['background-color'] || '').match(/[\d.]+/g) || [])[3]!; return m && a < .65 ? +m[1]! : 0; };
export function Pagina({ fermo, onScorri }: { fermo: boolean; onScorri: () => void }): ReactNode {
  const [, rifai] = useReducer((n: number) => n + 1, 0); ridisegnaFissi = rifai; usaElemento(doc.body); const r = useRef<any>(null), y = useRef(new Nativo.Value(0)).current, k = useRef<Scorre>({ y, ora: () => scorrimento.y, alto: () => schermo.h, sopra: () => 0 }).current, scorso = useRef(onScorri); scorso.current = onScorri;
  const ev = useRef(Nativo.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web', listener: (x: any) => { scorrimento.y = x.nativeEvent.contentOffset.y; scorso.current(); } })).current;
  useEffect(() => { scorrimento.rif = r.current; }); const c = stileDi(doc.body), z = (e: Elemento): number => +stileDi(e)['z-index'] || 0, l = fissi.map((e, i) => ({ e, i })).sort((a, b) => z(a.e) - z(b.e) || a.i - b.i).map((x) => x.e), primaDi = (e: Elemento): boolean => z(e) < 0 || (z(e) === 0 && e.haClasse('fondo')), sotto = l.filter(primaDi), su = l.filter((e) => !primaDi(e)), in_: any = imbottitura(c); dentro({ ...c, 'overflow-x': 'visible' } as any, in_); in_.minHeight = '100%';
  /* quello che sta sotto a un velo sfocato è uno strato solo, e si sfoca lui: è la stessa cosa vista da davanti */
  const veli = su.filter((e) => sfocaDietro(stileDi(e)) > 0), n = veli.length ? sfocaDietro(stileDi(veli[0]!)) : 0;
  /* dietro all'ora e alla batteria non scorre niente: una striscia del colore della pagina, sotto ai pannelli e ai veli */
  const senza = su.filter((e) => !veli.includes(e)), bassi = senza.filter((e) => z(e) < 100), alti = senza.filter((e) => z(e) >= 100), cima = schermo.sicuro.top ? h(View, { key: 'cima', pointerEvents: 'none', style: { position: 'absolute', zIndex: 99, top: 0, left: 0, right: 0, height: schermo.sicuro.top, backgroundColor: c['background-color'] } } as any) : null;
  return h(Fragment, null, h(View, { key: 'strato', style: [StyleSheet.absoluteFill, n ? { filter: [{ blur: n }] } : null], pointerEvents: 'box-none' } as any, ...sotto.map((e) => h(Vista, { e, key: 'e' + e.n })), h(Sfoglia, { key: 'sfoglia' } as any, h(Nativo.ScrollView, { key: 'pagina', ref: r, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, contentContainerStyle: in_, scrollEnabled: !fermo, keyboardShouldPersistTaps: 'handled', showsVerticalScrollIndicator: false, overScrollMode: 'never', scrollEventThrottle: 16, onContentSizeChange: (_w: number, a: number) => { scorrimento.alto = a; }, onScroll: ev } as any, h(Scorrendo.Provider, { value: k }, ...figliDi(doc.body, c)))), ...bassi.map((e) => h(Vista, { e, key: 'e' + e.n })), cima, ...alti.map((e) => h(Vista, { e, key: 'e' + e.n }))), ...veli.map((e) => h(Vista, { e, key: 'e' + e.n })));
}
export { apriScelta };
