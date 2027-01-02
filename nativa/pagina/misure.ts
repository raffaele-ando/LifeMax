/* DA UNO STILE DEL SITO A UNO DI REACT NATIVE. Qui le differenze fra i due modi di impaginare:
   il blocco, il margine che si fonde, l'elemento che non si stringe sotto al suo contenuto. */
import type { Elemento, Nodo } from './nodi';
import type { Calcolato } from './stile';
import { Platform } from 'react-native';
import { CARATTERI, LARGHEZZE } from './larghezze-generate';
import { ambito, schermo } from './stile';
import { colore, pezzi, sciogli } from './valori';

export const stileDi = (e: Elemento): Calcolato => e.__s as Calcolato;
export const inLinea = (c: Calcolato): boolean => c.display === 'inline' || c.display.startsWith('inline-');
export const fuoriFlusso = (c: Calcolato): boolean => c.position === 'absolute' || c.position === 'fixed';
export const eFlex = (c: Calcolato): boolean => c.display === 'flex' || c.display === 'inline-flex';
export const eGriglia = (c: Calcolato): boolean => c.display === 'grid' || c.display === 'inline-grid';
const num = (v: any): number => typeof v === 'number' ? v : 0;
const lung = (v: any): any => v && typeof v === 'object' ? undefined : v === 'none' || v === 'normal' ? undefined : v;
/* `calc(100% - 12px)`: senza la misura del padre si scioglie sulla larghezza dello schermo */
const sciolta = (v: any): any => v && typeof v === 'object' ? (v.pc === 100 && v.px <= 0 ? '100%' : schermo.w * v.pc / 100 + v.px) : lung(v);

const PESI = (w: any): any => { const n = w === 'bold' ? 700 : w === 'normal' ? 400 : +w || 400; return String(n >= 850 ? 800 : n >= 700 ? 700 : Math.round(n / 100) * 100); };
/* i caratteri di sistema: su Android il senza grazie è Roboto, quello a spaziatura fissa è «monospace» */
const FAMIGLIA = (f: any): string | undefined => !f ? undefined : /mono|consol|courier|menlo/i.test(f) ? 'monospace' : /^(ui-serif|"?new york|georgia|cambria)/i.test(f) ? 'serif' : undefined;
export function stileTesto(c: Calcolato): any {
  const s: any = { color: c.color, fontSize: c.em, fontWeight: PESI(c['font-weight']), includeFontPadding: false };
  const l = c['line-height']; s.lineHeight = l === 'normal' || l === undefined ? c.em * 1.17 : typeof l === 'string' ? parseFloat(l) : l * c.em;
  if (c['font-style'] === 'italic') s.fontStyle = 'italic'; const f = FAMIGLIA(c['font-family']); if (f) s.fontFamily = f;
  const ls = num(c['letter-spacing']); if (ls) s.letterSpacing = ls; if (/tabular/.test(c['font-variant-numeric'] || '')) s.fontVariant = ['tabular-nums'];
  const a = c['text-align']; s.textAlign = a === 'center' || a === 'right' || a === 'justify' ? a : a === 'end' ? 'right' : 'left';
  if (c['text-transform'] && c['text-transform'] !== 'none') s.textTransform = c['text-transform'];
  const d = c['text-decoration-line']; if (d && d !== 'none') s.textDecorationLine = d; return s;
}
export const altezzaRiga = (c: Calcolato): number => { const l = c['line-height']; return l === 'normal' || l === undefined ? c.em * 1.17 : typeof l === 'string' ? parseFloat(l) : l * c.em; };

export function trasforma(t: string): any[] | undefined {
  if (!t || t === 'none') return undefined; const o: any[] = [];
  for (const m of t.matchAll(/([a-zA-Z0-9]+)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
    const n = m[1]!, v = pezzi(m[2]!, ',').map((x) => x.trim()), q = (x: string | undefined): any => x === undefined ? 0 : /%$/.test(x) ? x : /vw$/.test(x) ? parseFloat(x) * schermo.w / 100 : parseFloat(x) || 0, g = (x: string): string => /rad$|deg$/.test(x) ? x : /turn$/.test(x) ? parseFloat(x) * 360 + 'deg' : (parseFloat(x) || 0) + 'deg';
    if (n === 'translate' || n === 'translate3d') { o.push({ translateX: q(v[0]) }); if (v[1] !== undefined) o.push({ translateY: q(v[1]) }); } else if (n === 'translateX') o.push({ translateX: q(v[0]) }); else if (n === 'translateY') o.push({ translateY: q(v[0]) });
    else if (n === 'scale') { if (v[1] === undefined) o.push({ scale: q(v[0]) }); else o.push({ scaleX: q(v[0]) }, { scaleY: q(v[1]) }); } else if (n === 'scaleX') o.push({ scaleX: q(v[0]) }); else if (n === 'scaleY') o.push({ scaleY: q(v[0]) });
    else if (n === 'rotate' || n === 'rotateZ') o.push({ rotate: g(v[0]!) }); else if (n === 'rotateX') o.push({ rotateX: g(v[0]!) }); else if (n === 'rotateY') o.push({ rotateY: g(v[0]!) }); else if (n === 'skewX') o.push({ skewX: g(v[0]!) }); else if (n === 'perspective') o.push({ perspective: q(v[0]) });
  }
  return o.length ? o : undefined;
}
const LATI = [['top', 'Top'], ['right', 'Right'], ['bottom', 'Bottom'], ['left', 'Left']] as const;
const ANG = [['top-left', 'TopLeft'], ['top-right', 'TopRight'], ['bottom-right', 'BottomRight'], ['bottom-left', 'BottomLeft']] as const;
const ALLINEA: Record<string, string> = { start: 'flex-start', end: 'flex-end', 'self-start': 'flex-start', normal: 'stretch', 'flex-start': 'flex-start', 'flex-end': 'flex-end', center: 'center', stretch: 'stretch', baseline: 'baseline', 'first baseline': 'baseline' };
const GIUSTI: Record<string, string> = { start: 'flex-start', left: 'flex-start', end: 'flex-end', right: 'flex-end', normal: 'flex-start', stretch: 'flex-start', 'flex-start': 'flex-start', 'flex-end': 'flex-end', center: 'center', 'space-between': 'space-between', 'space-around': 'space-around', 'space-evenly': 'space-evenly' };
export const allinea = (v: any): any => ALLINEA[v] || 'stretch'; export const giustifica = (v: any): any => GIUSTI[v] || 'flex-start';

/* L'ANGOLO CONTINUO. Sul sito è una superellisse; qui un arco di cerchio che in diagonale toglie
   la stessa punta: (1 - 2^-1/4) / (1 - 2^-1/2). Cambia di meno di un pixel (DIFFERENZE.md). */
export const CURVA = .543;
/* una pillola con l'angolo continuo non è mezza altezza: serve la misura vera */
export const pillola = (c: Calcolato): boolean => c['corner-shape'] === 'squircle' && typeof c['border-top-left-radius'] === 'number' && c['border-top-left-radius'] >= 40;
/* il vetro sfocato (la barra): la stessa tinta, piena, stesa sul colore della pagina. Un velo no: dietro si
   deve continuare a vedere (DIFFERENZE.md) */
const pieno = (f: string, c: Calcolato): string => { const n = f.match(/[\d.]+/g)!.map(Number), g = (colore(sciogli('var(--pagina)', ambito(c)) || '#fff', ambito(c)) || 'rgba(255, 255, 255, 1)').match(/[\d.]+/g)!.map(Number), a = n[3] ?? 1; return a < .65 ? f : 'rgba(' + [0, 1, 2].map((i) => Math.round(n[i]! * a + g[i]! * (1 - a))).join(', ') + ', 1)'; };
/* quello che si dipinge: fondo, bordo, raggi, ombra, trasparenza */
export function dipinto(c: Calcolato, s: any = {}): any {
  let f = c['background-color']; if (c['backdrop-filter'] && f) f = pieno(f, c); if (f && !/, 0\)$/.test(f)) s.backgroundColor = f;
  if (c['background-image']) { const g = pezzi(c['background-image'], ',').filter((x: string) => /^(repeating-)?(linear|radial)-gradient/.test(x)); if (g.length) { s.experimental_backgroundImage = g.join(', '); if (c['background-size']) s.experimental_backgroundSize = c['background-size']; if (c['background-position']) s.experimental_backgroundPosition = c['background-position']; } }
  let st = ''; for (const [l, L] of LATI) { const w = c['border-' + l + '-style'], n = num(c['border-' + l + '-width']); if (w && w !== 'none' && n) { s['border' + L + 'Width'] = n; s['border' + L + 'Color'] = c['border-' + l + '-color'] || c.color; if (w === 'dashed' || w === 'dotted') st = w; } } if (st) s.borderStyle = st;
  /* un anello fatto svuotando un riquadro pieno (`mask-composite: exclude`): le maschere qui non ci sono, è un bordo */
  if (c['mask-composite'] === 'exclude' && s.backgroundColor) { s.borderWidth = num(c['padding-top']); s.borderColor = s.backgroundColor; delete s.backgroundColor; }
  /* un raggio non supera mai metà del lato, e la curva si applica dopo: se no un quadratino di 10 px diventa un tondo */
  const mezzo = Math.min(typeof c.width === 'number' ? c.width : 1e4, typeof c.height === 'number' ? c.height : 1e4) / 2, lung_ = (x: any): any => { const v = lung(x) ?? 0; return typeof v === 'number' ? Math.min(v, mezzo) : v; };
  let r: any; let pari = true; for (const [a] of ANG) { const v = lung_(c['border-' + a + '-radius']); if (r === undefined) r = v; else if (r !== v) pari = false; }
  const q = c['corner-shape'] === 'squircle' ? CURVA : 1, raggio = (v: any): any => typeof v === 'string' ? parseFloat(v) * q + '%' : v * q;
  if (pari) { if (r) s.borderRadius = raggio(r); } else for (const [a, A] of ANG) s['border' + A + 'Radius'] = raggio(lung_(c['border-' + a + '-radius']));
  if (c['box-shadow']) s.boxShadow = c['box-shadow']; if (typeof c.opacity === 'number' && c.opacity !== 1) s.opacity = c.opacity; if (c.visibility === 'hidden') s.opacity = 0;
  const t = trasforma(c.transform); if (t) { s.transform = t; if (c['transform-origin']) s.transformOrigin = c['transform-origin']; }
  if (c.filter && !/drop-shadow/.test(c.filter)) s.filter = c.filter; return s;
}
/* dove sta nel contenitore. `g` è lo stile del padre, `colonna` se il padre impila */
export function posto(c: Calcolato, g: Calcolato | null, colonna: boolean, e: Elemento | null, s: any = {}): any {
  const pf = !!g && eFlex(g), fuori = fuoriFlusso(c);
  s.position = fuori ? 'absolute' : c.position === 'relative' || c.position === 'sticky' ? 'relative' : 'static';
  if (c.transform && c.transform !== 'none' && s.position === 'static') s.position = 'relative';
  if (c.position && c.position !== 'static' && c.position !== 'sticky') for (const [l] of LATI) { const v = sciolta(c[l]); if (v !== undefined && v !== 'auto') s[l] = v; }
  if (c['z-index'] !== undefined && c['z-index'] !== 'auto' && (c.position && c.position !== 'static' || pf)) s.zIndex = +c['z-index'];
  for (const [l, L] of LATI) { const v = lung(c['margin-' + l]); if (v) s['margin' + L] = v; }
  const w = c.width, h = c.height; if (w !== undefined && w !== 'auto') { if (/content$/.test(w)) s.alignSelf = 'flex-start'; else if (fuori && typeof w === 'object' && w.pc === 100 && typeof c.left === 'number') s.right = -w.px - c.left; else s.width = sciolta(w); } if (h !== undefined && h !== 'auto' && !/content$/.test(h)) s.height = sciolta(h);
  for (const [k, K] of [['min-width', 'minWidth'], ['max-width', 'maxWidth'], ['min-height', 'minHeight'], ['max-height', 'maxHeight']] as const) { const v = sciolta(c[k]); if (v !== undefined && v !== 'auto' && !/content$/.test(v)) s[K] = v; }
  if (c['aspect-ratio'] && c['aspect-ratio'] !== 'auto') s.aspectRatio = c['aspect-ratio'];
  if (c['box-sizing'] === 'content-box') s.boxSizing = 'content-box';
  if (fuori) return s;
  /* il 100% di un padre largo quanto il suo contenuto: il browser lo sa fare, Yoga lo prende per «auto».
     Stirarsi è la stessa cosa. */
  if (s.width === '100%' && colonna && e && e.parentElement && stretto(e.parentElement)) { delete s.width; s.alignSelf = 'stretch'; return Object.assign(s, { flexShrink: 0 }); }
  if (pf) {
    if (c['flex-grow']) s.flexGrow = c['flex-grow']; const b = c['flex-basis']; if (b !== undefined && b !== 'auto' && !/content$/.test(b) && !(colonna && typeof g!.height !== 'number' && typeof g!.height !== 'string' && (b === '0%' || b === 0))) s.flexBasis = b === '0%' ? 0 : sciolta(b);
    const sh = c['flex-shrink'] ?? 1, nasconde = /hidden|auto|scroll|clip/.test((c['overflow-x'] || '') + (c['overflow-y'] || '')); s.flexShrink = sh;
    if (!colonna && e && s.minWidth === undefined && !nasconde && (sh || s.flexBasis === 0)) { const q = minimo(e) - num(c['margin-left']) - num(c['margin-right']); if (q > 0) s.minWidth = Math.ceil(typeof s.width === 'number' ? Math.min(q, s.width) : q); }
    if (colonna && !nasconde && c['min-height'] !== 0) s.flexShrink = 0;
    /* in una colonna alta quanto il suo contenuto non c'è spazio da riempire: Yoga arriverebbe al tetto */
    if (colonna && s.flexGrow && g!['max-height'] !== undefined && g!['max-height'] !== 'none' && (g!.height === undefined || g!.height === 'auto') && !num(g!['min-height'])) s.flexGrow = 0;
    const a = c['align-self']; if (a && a !== 'auto' && a !== 'normal') s.alignSelf = allinea(a);
  } else if (g && !eGriglia(g)) {
    /* un blocco centrato coi margini automatici riempie fino al suo massimo */
    if ((c['margin-left'] === 'auto' || c['margin-right'] === 'auto') && !inLinea(c) && s.width === undefined) s.width = '100%';
    if (s.width === undefined && e && /^(button|select|input|textarea)$/.test(e.localName) && !inLinea(c)) s.alignSelf = 'flex-start';
    if (inLinea(c) || c['margin-left'] === 'auto') { if (c['margin-left'] !== 'auto') s.alignSelf = 'flex-start'; } s.flexShrink = 0;
  }
  return s;
}
function stretto(e: Elemento): boolean { const c = stileDi(e), n = e.parentElement, g = n && stileDi(n); return !!g && (c.width === undefined || c.width === 'auto') && eFlex(g) && /^column/.test(g['flex-direction'] || '') && allinea((c['align-self'] && c['align-self'] !== 'auto' ? c['align-self'] : g['align-items']) || 'stretch') !== 'stretch'; }
export function imbottitura(c: Calcolato, s: any = {}): any { for (const [l, L] of LATI) { const v = lung(c['padding-' + l]); if (v) s['padding' + L] = v; } return s; }
/* come si dispongono i figli */
export function dentro(c: Calcolato, s: any = {}): any {
  if (eFlex(c)) {
    s.flexDirection = c['flex-direction'] || 'row'; if (c['flex-wrap'] && c['flex-wrap'] !== 'nowrap') s.flexWrap = c['flex-wrap']; s.alignItems = allinea(c['align-items'] || 'stretch'); s.justifyContent = giustifica(c['justify-content'] || 'normal'); if (s.flexWrap) s.alignContent = !c['align-content'] || /^(normal|stretch)$/.test(c['align-content']) ? 'stretch' : giustifica(c['align-content']);
    if (num(c['row-gap'])) s.rowGap = c['row-gap']; if (num(c['column-gap'])) s.columnGap = c['column-gap'];
  }
  if (/^(hidden|clip)$/.test(c['overflow-x'] || '') || /^(hidden|clip)$/.test(c['overflow-y'] || '')) s.overflow = 'hidden'; return s;
}
/* NON SCENDE SOTTO AL SUO CONTENUTO. Nel browser un elemento in una riga non diventa più stretto
   della sua parola più lunga (min-content); Yoga lo stringe e spezza la parola. Qui si calcola
   quella misura, con le larghezze vere dei caratteri. */
const POSTO = new Map([...CARATTERI].map((c, i) => [c, i]));
export function larga(t: string, c: Calcolato): number {
  const w = LARGHEZZE[+PESI(c['font-weight']) >= 800 ? 800 : +PESI(c['font-weight']) >= 700 ? 700 : +PESI(c['font-weight']) >= 600 ? 600 : 400]!, tab = /tabular/.test(c['font-variant-numeric'] || ''); let n = 0;
  for (const k of c['text-transform'] === 'uppercase' ? t.toUpperCase() : t) { const i = POSTO.get(k); n += i === undefined ? 560 : tab && k >= '0' && k <= '9' ? w[16]! : w[i]!; }
  return n / 1000 * c.em * LARGO * (c.vars['--testo-fermo'] ? 1 : schermo.testo) + num(c['letter-spacing']) * t.length;
}
/* nel browser delle prove il carattere è un altro, un poco più largo */
const LARGO = Platform.OS === 'web' ? 1.02 : 1;
const lati = (c: Calcolato): number => ['padding-left', 'padding-right'].reduce((t, k) => t + num(c[k]), 0) + ['left', 'right'].reduce((t, l) => t + (c['border-' + l + '-style'] && c['border-' + l + '-style'] !== 'none' ? num(c['border-' + l + '-width']) : 0), 0);
export function minimo(e: Elemento): number {
  const c = stileDi(e); if (!c || c.display === 'none') return 0; const m = num(c['margin-left']) + num(c['margin-right']), tetto = typeof c['max-width'] === 'number' ? c['max-width'] : Infinity;
  if (typeof c.width === 'number') return Math.min(tetto, c.width) + m; if (e.localName === 'svg') return (num(c.width) || parseFloat(e.attr.get('width') || '') || 0) + m; if (e.localName === 'select' || e.localName === 'input' || e.localName === 'textarea') return num(c['min-width']) + m;
  const nw = c['white-space'] === 'nowrap', riga = (eFlex(c) && !/^column/.test(c['flex-direction'] || '') && !/^wrap/.test(c['flex-wrap'] || '')), spezza = /anywhere|break-all/.test((c['overflow-wrap'] || '') + (c['word-break'] || '')); let somma = 0, max = 0, n = 0, testo = 0;
  for (const f of e.childNodes) {
    if (f.nodeType === 3) { const t = (f.nodeValue || '').replace(/\s+/g, ' '); if (!t.trim()) { if (nw) testo += larga(' ', c); continue; } const w = nw ? larga(t, c) : spezza ? 0 : Math.max(...t.trim().split(/[\s\u2013\u2014-]/).map((x) => larga(x, c))); if (riga) { somma += nw ? larga(t.trim(), c) : w; n++; } else if (nw) testo += w; else max = Math.max(max, w); continue; }
    if (f.nodeType !== 1) continue; const k = stileDi(f as Elemento); if (!k || k.display === 'none' || fuoriFlusso(k)) continue;
    const w = /^(hidden|auto|scroll|clip)$/.test(k['overflow-x'] || '') && riga ? 0 : minimo(f as Elemento); if (riga) { somma += typeof k['min-width'] === 'number' && !(typeof k.width === 'number') ? Math.max(k['min-width'], k['min-width'] === 0 ? 0 : w) : w; n++; } else if (nw && inLinea(k)) testo += w; else max = Math.max(max, w);
  }
  const corpo = riga ? somma + Math.max(0, n - 1) * num(c['column-gap']) : Math.max(max, testo); return Math.min(tetto, Math.max(num(c['min-width']), corpo + lati(c))) + m;
}
/* I MARGINI CHE SI FONDONO: fra due blocchi vicini vale il più grande, e quello del primo figlio
   passa al padre se in mezzo non c'è né spazio né bordo. */
const blocco = (c: Calcolato): boolean => /^(block|list-item)$/.test(c.display) && !fuoriFlusso(c);
const attraversa = (c: Calcolato, l: 'top' | 'bottom'): boolean => c.display === 'block' && !fuoriFlusso(c) && !num(c['padding-' + l]) && !(num(c['border-' + l + '-width']) && c['border-' + l + '-style'] !== 'none') && !/auto|scroll|hidden|clip/.test((c['overflow-y'] || '') + (c['overflow-x'] || '')) && (l === 'top' || (c.height === undefined || c.height === 'auto'));
function estremo(e: Elemento, l: 'top' | 'bottom'): Elemento | null {
  const n = l === 'top' ? e.childNodes : e.childNodes.slice().reverse();
  for (const f of n) { if (f.nodeType === 8) continue; if (f.nodeType === 3) { if ((f.nodeValue || '').trim()) return null; continue; } const c = stileDi(f as Elemento); if (!c || c.display === 'none' || fuoriFlusso(c)) continue; return blocco(c) || eFlex(c) && c.display === 'flex' || c.display === 'grid' ? f as Elemento : null; } return null;
}
const fondi = (a: number, b: number): number => a >= 0 && b >= 0 ? Math.max(a, b) : a < 0 && b < 0 ? Math.min(a, b) : a + b;
export function margine(e: Elemento, l: 'top' | 'bottom'): number { const c = stileDi(e), m = num(c['margin-' + l]); if (!attraversa(c, l)) return m; const f = estremo(e, l); return f ? fondi(m, margine(f, l)) : m; }
/* i margini da dare davvero a un figlio, in un padre che impila a blocchi */
export function margini(padre: Elemento, figli: Elemento[], i: number, prima = false, dopo = false): { marginTop?: number; marginBottom?: number } | undefined {
  if (i < 0) return undefined; const e = figli[i]!, p = stileDi(padre), o: any = {};
  const su = prima ? margine(e, 'top') : i > 0 ? fondi(margine(figli[i - 1]!, 'bottom'), margine(e, 'top')) : attraversa(p, 'top') && estremo(padre, 'top') === e && padre.localName !== 'body' && !nonFonde(padre) ? 0 : margine(e, 'top');
  const giu = dopo ? margine(e, 'bottom') : i < figli.length - 1 ? 0 : attraversa(p, 'bottom') && estremo(padre, 'bottom') === e && !nonFonde(padre) ? 0 : margine(e, 'bottom');
  if (su) o.marginTop = su; else o.marginTop = 0; o.marginBottom = giu || 0; return o;
}
/* dentro a un flex o a una griglia il margine del primo figlio resta dentro */
const nonFonde = (e: Elemento): boolean => { const p = e.parentElement, c = p && stileDi(p); return !!c && (eFlex(c) || eGriglia(c)) || inLinea(stileDi(e)); };
export type { Nodo };

/* un disegno in una riga di testo poggia sulla linea di base: sotto resta lo spazio delle discendenti */
export const sottoRiga = (c: Calcolato, va: any): number => { const d = typeof va === 'string' && /^-?[\d.]+(px|em)?$/.test(va) ? parseFloat(va) * (/em$/.test(va) ? c.em : 1) : 0; return Math.max(0, (altezzaRiga(c) - c.em * 1.17) / 2 + c.em * .244 + d); };
