/* LA RADICE: la pagina proiettata, i tocchi che ci entrano, lo schermo che cambia. */
import { createElement as h, useEffect, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Keyboard, Platform, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CAMPI, Pagina, SCORRE, avviaProiezione, elementoDi, misura, scorrimento } from './pagina/Proiezione';
import { Elemento, Evento, mondo } from './pagina/nodi';
import { cambiaSchermo, doc, indietro } from './piattaforma/mondo';
import { salvaFile } from './piattaforma/file';
import { guardaVersione } from './piattaforma/versione';
import { Selettori } from './piattaforma/Selettori';

/* ---------------------------------------------------------------- i tocchi */
interface Dito { t: Elemento; x: number; y: number; x0: number; y0: number; premuti: Elemento[]; mosso: boolean; preso: boolean; q: number }
let dito: Dito | null = null, ultimoClic = 0;
const punto = (e: any): { x: number; y: number } => { const n = e.nativeEvent; return { x: n.pageX ?? n.touches?.[0]?.pageX ?? 0, y: (n.pageY ?? n.touches?.[0]?.pageY ?? 0) - (Platform.OS === 'web' ? 0 : 0) }; };
function manda(tipo: string, d: Dito, altro: any = {}): Evento {
  const q = { bubbles: true, cancelable: true, clientX: d.x, clientY: d.y, pageX: d.x, pageY: d.y + scorrimento.y, screenX: d.x, screenY: d.y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, detail: 1, ...altro };
  const p = { identifier: 1, target: d.t, clientX: d.x, clientY: d.y, pageX: d.x, pageY: d.y + scorrimento.y }, fine = /end|cancel/.test(tipo); if (/^touch/.test(tipo)) Object.assign(q, { touches: fine ? [] : [p], targetTouches: fine ? [] : [p], changedTouches: [p] });
  const e = new Evento(tipo, q); e.isTrusted = true; if (d.q) e.timeStamp = d.q; (/^pointer/.test(tipo) && doc.cattura ? doc.cattura : d.t).dispatchEvent(e); return e;
}
const premi = (d: Dito, si: boolean): void => { let c = false; for (const e of d.premuti) if (e.premuto !== si) { e.premuto = si; const q = siPreme(e); if (q) { doc.sporchi.add(q === 2 ? e.parentElement || e : e); c = true; } } if (c) doc.cambiato(); };
/* l'ora vera del tocco, non quella in cui arriva qui: un gesto si giudica dalla velocità */
const quando = (ev: any): number => ev.nativeEvent?.timestamp || ev.nativeEvent?.timeStamp || 0;
function giu(ev: any): void {
  if (dito || (ev.nativeEvent.touches?.length || 1) > 1) return; const t = elementoDi(ev.target) || elementoDi(ev.nativeEvent.target); if (!t) return; if (t.closest('[inert]')) return;
  const { x, y } = punto(ev), premuti: Elemento[] = []; for (let e: Elemento | null = t.closest('button, a, label, summary, select, [role="button"], [data-tocca]'); e; e = e.parentElement) premuti.push(e);
  dito = { t, x, y, x0: x, y0: y, premuti, mosso: false, preso: false, q: quando(ev) }; manda('pointerdown', dito); manda('touchstart', dito); if (premuti.length && !premuti[0]!.hasAttribute('disabled')) premi(dito, true);
  const a = doc.activeElement; if (a && a !== doc.body && /input|textarea/.test(a.localName) && !t.closest('input, textarea, select, label') && !t.closest('button')) { a.blur(); Keyboard.dismiss(); }
}
function muovi(ev: any): void { const d = dito; if (!d) return; const { x, y } = punto(ev); d.x = x; d.y = y; d.q = quando(ev); if (!d.mosso && Math.hypot(x - d.x0, y - d.y0) > 10) { d.mosso = true; premi(d, false); } const a = manda('pointermove', d), b = manda('touchmove', d); if (a.defaultPrevented || b.defaultPrevented || doc.cattura) d.preso = true; }
const dove = (): { dove: string; pannello: boolean } => ({ dove: (mondo.location.hash || '#/oggi') + ' ' + (doc.querySelector('#vista .sez-nav .attivo')?.textContent || '').replace(/\d+/g, '').trim(), pannello: !!doc.querySelector('.sheet-overlay:not([hidden])') });
function su(ev: any): void {
  const d = dito; if (!d) return; dito = null; const asp = attesa(quando(ev)), prima = dove(); d.q = quando(ev); const { x, y } = punto(ev); if (x || y) { d.x = x; d.y = y; } manda('pointerup', d, { buttons: 0 }); const f = manda('touchend', d, { buttons: 0 }); doc.cattura = null; premi(d, false);
  if (d.mosso || f.defaultPrevented || !d.t.isConnected) return; const b = d.t.closest('button, select, input, textarea'); if (b && b.hasAttribute('disabled')) return;
  dopoUnTocco(asp, prima, dove); const ora = Date.now(); const c = manda('click', d, { buttons: 0 }); if (ora - ultimoClic < 320) manda('dblclick', d); ultimoClic = ora; if (!c.defaultPrevented && d.t.isConnected) doc.dopoClic(d.t);
  const s = d.t.closest('select, input') as any; if (s && !c.defaultPrevented && (s.localName === 'select' || /^(date|time|datetime-local|month|week|file)$/.test(s.type))) doc.apriSelettore(s);
}
function via(): void { const d = dito; if (!d) return; dito = null; manda('pointercancel', d, { buttons: 0 }); manda('touchcancel', d, { buttons: 0 }); doc.cattura = null; premi(d, false); }
/* chi trascina tiene il dito: la vista che scorre non se lo prende */
const tiene = (ev: any): boolean => { const t = elementoDi(ev.target) || elementoDi(ev.nativeEvent?.target); for (let e = t; e; e = e.parentElement) if (e.__s && e.__s['touch-action'] === 'none') return true; return false; };

doc.salva = (u, nome) => { void salvaFile(u, nome); };
doc.fuocoNativo = (e, si) => { const v = CAMPI.get(e) || (e.__rif && vista(e)); if (v && v.focus && /input|textarea/.test(e.localName)) { if (si) { if (!v.isFocused?.()) v.focus(); } else if (v.isFocused?.()) v.blur(); } };
import { vistaDi as vista } from './pagina/Proiezione';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { attesa, avviata, dopoUnTocco } from './piattaforma/tempi';
import * as Coperta from 'expo-splash-screen';
import { schermo } from './pagina/stile';
import { siPreme } from './pagina/selettori';
import { memoria } from './piattaforma/memoria';
doc.scorri = (e, x, y, dolce) => { if (e.localName === 'html' || e.localName === 'body') { mondo.scrollTo({ top: y }); return; } e.scrollLeft_ = Math.max(0, x); e.scrollTop_ = Math.max(0, y); SCORRE.get(e)?.rif?.scrollTo?.({ x: e.scrollLeft_, y: e.scrollTop_, animated: !!dolce }); };
doc.contenuto = (e) => { const s = SCORRE.get(e); if (s) return { w: Math.round(s.cw), h: Math.round(s.ch) }; if (e.localName === 'html' || e.localName === 'body') return { w: mondo.innerWidth, h: Math.round(scorrimento.alto) }; const r = misura(e); return { w: Math.round(r.width), h: Math.round(r.height) }; };
doc.portaInVista = (e, o) => { let p = e.parentElement; while (p && !SCORRE.has(p)) p = p.parentElement; const r = misura(e), b = o && typeof o === 'object' ? o.block : 'start', dolce = o?.behavior === 'smooth'; if (p) { const q = misura(p), s = SCORRE.get(p)!; const dy = b === 'center' ? r.top - q.top - (q.height - r.height) / 2 : b === 'nearest' ? (r.top < q.top ? r.top - q.top : r.bottom > q.bottom ? r.bottom - q.bottom : 0) : r.top - q.top, dx = s.cw > s.w ? r.left - q.left - (q.width - r.width) / 2 : 0; doc.scorri(p, p.scrollLeft_ + dx, p.scrollTop_ + dy, dolce); } else { const H = mondo.innerHeight, T = schermo.sicuro.top, dy = b === 'center' ? r.top - (H - r.height) / 2 : b === 'nearest' ? (r.top < T ? r.top - T : r.bottom > H ? r.bottom - H : 0) : r.top - T; mondo.scrollTo({ top: scorrimento.y + dy, behavior: o?.behavior }); } };

/* nelle prove i bordi li decide la prova: zero, per confrontare le misure col sito, o quelli di un telefono vero */
const FINTI = process.env.EXPO_PUBLIC_PROVE ? { top: +(memoria.getItem('prova.bordo') || 0), bottom: 0, left: 0, right: 0 } : null;
const usaBordi = (): { top: number; bottom: number; left: number; right: number } => { const i = useSafeAreaInsets(); return FINTI || i; };
function Dentro(): ReactNode {
  const { width, height, fontScale } = useWindowDimensions(), ins = usaBordi(), scuro = useColorScheme() === 'dark', pronta = useRef(false), [, rifai] = useReducer((n: number) => n + 1, 0), [calmo, mettiCalmo] = useState(false);
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(mettiCalmo); const s = AccessibilityInfo.addEventListener('reduceMotionChanged', mettiCalmo); return () => s.remove(); }, []);
  cambiaSchermo({ calmo, testo: fontScale || 1, w: width, h: height, scuro, sicuro: { top: ins.top, bottom: ins.bottom, left: ins.left, right: ins.right } });
  if (!pronta.current) { pronta.current = true; avviaProiezione(doc); }
  useEffect(() => {
    let era = ''; const o = new mondo.MutationObserver(() => { const k = !!doc.querySelector('.conc') + '|' + doc.body.haClasse('sfondo-fermo') + '|' + doc.body.haClasse('sto-trascinando') + '|' + doc.documentElement.getAttribute('data-mode'); if (k !== era) { era = k; rifai(); } }); o.observe(doc.documentElement, { attributes: true, childList: true, subtree: true, attributeFilter: ['class', 'data-mode'] });
    const b = BackHandler.addEventListener('hardwareBackPress', () => { const k = new Evento('keydown', { bubbles: true, cancelable: true, key: 'Escape', code: 'Escape', keyCode: 27 }); if (doc.querySelector('.sheet-overlay:not([hidden]), .overlay:not([hidden]), .avviso-ovl, .conc') ) { (doc.activeElement || doc.body).dispatchEvent(k); return true; } return indietro(); });
    const a = Keyboard.addListener('keyboardDidShow', (e) => { doc.documentElement.style.setProperty('--tastiera', Math.max(0, Math.round(e.endCoordinates.height - ins.bottom)) + 'px'); }), c = Keyboard.addListener('keyboardDidHide', () => { doc.documentElement.style.setProperty('--tastiera', '0px'); const x = doc.activeElement; if (x && /input|textarea/.test(x.localName)) x.blur(); });
    return () => { o.disconnect(); b.remove(); a.remove(); c.remove(); };
  }, [ins.bottom]);
  useEffect(() => { const g = (): void => { void guardaVersione((o, si) => mondo.LM_AVVISO?.(o, si)); }; const t = setTimeout(g, 8000), i = setInterval(g, 6 * 3600e3); return () => { clearTimeout(t); clearInterval(i); }; }, []);
  /* l'icona d'avvio resta finché la prima schermata è disegnata: niente vuoto in mezzo */
  useEffect(() => { const t = requestAnimationFrame(() => requestAnimationFrame(() => { Coperta.hide(); avviata(); })); return () => cancelAnimationFrame(t); }, []);
  return h(View, { style: { flex: 1, backgroundColor: (doc.body.__s || {})['background-color'] || '#f6f6f6' }, onTouchStart: giu, onTouchMove: muovi, onTouchEnd: su, onTouchCancel: via, onStartShouldSetResponderCapture: tiene, onMoveShouldSetResponderCapture: () => !!dito?.preso || doc.body.haClasse('sto-trascinando'), onResponderTerminationRequest: () => false } as any,
    h(Pagina, { fermo: doc.body.haClasse('sfondo-fermo') || doc.body.haClasse('sto-trascinando'), onScorri: () => { const e = new Evento('scroll', { bubbles: true }); doc.dispatchEvent(e); } }), h(Selettori), h(StatusBar, { style: doc.documentElement.getAttribute('data-mode') === 'dark' || doc.querySelector('.conc') ? 'light' : 'dark' }));
}
export default function App(): ReactNode { return h(GestureHandlerRootView, { style: { flex: 1 } }, h(SafeAreaProvider, null, h(Dentro))); }
