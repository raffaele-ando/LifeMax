/* LA PAGINA: nodi, attributi, eventi. Quel tanto del DOM che React e il codice di
   ../../src usano davvero, e niente di più. Chi disegna (Proiezione.tsx) ascolta
   `cambiato`, e chi misura mette `misura` sul documento. */
import { lunga } from './lunghezza';
import { corrisponde, leggi, primo, tutti } from './selettori';

/* ------------------------------------------------------------------ eventi */
type Ascolto = { f: any; cattura: boolean; once: boolean };
export class Evento {
  type: string; bubbles: boolean; cancelable: boolean; composed = false; target: any = null; currentTarget: any = null; srcElement: any = null;
  eventPhase = 0; defaultPrevented = false; timeStamp = performance.now(); isTrusted = false; detail: any; fermo = false; subito = false; returnValue = true; cancelBubble = false;
  constructor(type: string, o: any = {}) { this.type = type; this.bubbles = !!o.bubbles; this.cancelable = !!o.cancelable; this.detail = o.detail ?? null; for (const k in o) if (!(k in this)) (this as any)[k] = o[k]; }
  preventDefault(): void { if (this.cancelable) { this.defaultPrevented = true; this.returnValue = false; } }
  stopPropagation(): void { this.fermo = true; this.cancelBubble = true; }
  stopImmediatePropagation(): void { this.fermo = this.subito = true; }
  composedPath(): any[] { const o: any[] = []; for (let n = this.target; n; n = n.parentNode) o.push(n); return o; }
  getModifierState(): boolean { return false; }
  initEvent(t: string, b: boolean, c: boolean): void { this.type = t; this.bubbles = b; this.cancelable = c; }
}
export class Bersaglio {
  ascolti: Record<string, Ascolto[]> = {};
  addEventListener(t: string, f: any, o?: any): void {
    if (!f) return;
    const cattura = typeof o === 'boolean' ? o : !!(o && o.capture), l = this.ascolti[t] || (this.ascolti[t] = []);
    if (!l.some((x) => x.f === f && x.cattura === cattura)) l.push({ f, cattura, once: !!(o && o.once) });
  }
  removeEventListener(t: string, f: any, o?: any): void {
    const cattura = typeof o === 'boolean' ? o : !!(o && o.capture), l = this.ascolti[t];
    if (l) this.ascolti[t] = l.filter((x) => x.f !== f || x.cattura !== cattura);
  }
  chiama(e: Evento, cattura: boolean | null): void {
    const l = this.ascolti[e.type]; if (!l) return;
    e.currentTarget = this;
    for (const a of l.slice()) {
      if (cattura !== null && a.cattura !== cattura) continue;
      if (a.once) this.removeEventListener(e.type, a.f, a.cattura);
      try { if (typeof a.f === 'function') a.f.call(this, e); else a.f.handleEvent(e); } catch (x) { riferisci(x); }
      if (e.subito) return;
    }
  }
  dispatchEvent(e: Evento): boolean {
    const g = mondo, prima = g.event; g.event = e;
    e.target = e.target || this; e.srcElement = e.target;
    const via: Bersaglio[] = [];
    if (this instanceof Nodo) { for (let n: Nodo | null = this.parentNode; n; n = n.parentNode) via.push(n); if (via[via.length - 1] instanceof Documento || this instanceof Documento) via.push(finestra()); }
    e.eventPhase = 1;
    for (let i = via.length - 1; i >= 0 && !e.fermo; i--) (via[i] as Bersaglio).chiama(e, true);
    e.eventPhase = 2;
    if (!e.fermo) { this.chiama(e, true); if (!e.subito) this.chiama(e, false); }
    e.eventPhase = 3;
    if (e.bubbles) for (let i = 0; i < via.length && !e.fermo; i++) (via[i] as Bersaglio).chiama(e, false);
    e.eventPhase = 0; e.currentTarget = null; g.event = prima;
    return !e.defaultPrevented;
  }
}
/* la finestra: la riempie piattaforma/mondo.ts */
export const mondo: any = new Bersaglio();
const finestra = (): any => mondo;
function riferisci(x: unknown): void {
  const e = new Evento('error', { error: x, message: String((x as any)?.message || x) });
  try { finestra().chiama(e, null); } catch { /* chi riferisce non può cadere */ }
  console.error(process.env.EXPO_PUBLIC_PROVE ? String((x as any)?.stack || x).slice(0, 1500) : x);
}

/* -------------------------------------------------------------------- nodi */
export class Nodo extends Bersaglio {
  static ELEMENT_NODE = 1; static TEXT_NODE = 3; static DOCUMENT_POSITION_PRECEDING = 2; static DOCUMENT_POSITION_FOLLOWING = 4; static DOCUMENT_POSITION_CONTAINED_BY = 16; static DOCUMENT_POSITION_CONTAINS = 8;
  nodeType = 0; nodeName = ''; childNodes: Nodo[] = []; parentNode: Nodo | null = null; ownerDocument!: Documento;
  get nodeValue(): string | null { return null; } set nodeValue(_v: string | null) { /* solo i testi */ }
  get parentElement(): Elemento | null { return this.parentNode instanceof Elemento ? this.parentNode : null; }
  get firstChild(): Nodo | null { return this.childNodes[0] || null; }
  get lastChild(): Nodo | null { return this.childNodes[this.childNodes.length - 1] || null; }
  get nextSibling(): Nodo | null { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
  get previousSibling(): Nodo | null { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) - 1] || null : null; }
  get isConnected(): boolean { return this.getRootNode() === this.ownerDocument; }
  get textContent(): string { return this.childNodes.map((n) => n.nodeType === 8 ? '' : n.textContent).join(''); }
  set textContent(v: string) { for (const n of this.childNodes) n.parentNode = null; this.childNodes = []; if (v !== '' && v != null) this.appendChild(this.ownerDocument.createTextNode(String(v))); else this.avvisa(); }
  getRootNode(): Nodo { let n: Nodo = this; while (n.parentNode) n = n.parentNode; return n; }
  hasChildNodes(): boolean { return this.childNodes.length > 0; }
  contains(n: Nodo | null): boolean { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  appendChild<T extends Nodo>(n: T): T { return this.insertBefore(n, null); }
  insertBefore<T extends Nodo>(n: T, prima: Nodo | null): T {
    if (n.nodeType === 11) { for (const f of n.childNodes.slice()) this.insertBefore(f, prima); return n; }
    if (n.parentNode) n.parentNode.removeChild(n);
    const i = prima ? this.childNodes.indexOf(prima) : -1;
    if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n);
    n.parentNode = this; this.avvisa(n); return n;
  }
  removeChild<T extends Nodo>(n: T): T {
    const i = this.childNodes.indexOf(n); if (i < 0) throw new Error('removeChild: non è figlio');
    const d = this.ownerDocument; if (d && d.activeElement && n.contains(d.activeElement as Nodo)) d.scordaFuoco();
    this.childNodes.splice(i, 1); n.parentNode = null; this.avvisa(); return n;
  }
  replaceChild(n: Nodo, v: Nodo): Nodo { this.insertBefore(n, v); return this.removeChild(v); }
  remove(): void { if (this.parentNode) this.parentNode.removeChild(this); }
  compareDocumentPosition(n: Nodo): number {
    if (n === this) return 0; if (this.contains(n)) return 20; if (n.contains(this)) return 10;
    const via = (x: Nodo): Nodo[] => { const o: Nodo[] = []; for (let y: Nodo | null = x; y; y = y.parentNode) o.unshift(y); return o; }, a = via(this), b = via(n);
    let i = 0; while (a[i] === b[i]) i++;
    const c = (a[i - 1] as Nodo).childNodes; return c.indexOf(a[i] as Nodo) < c.indexOf(b[i] as Nodo) ? 4 : 2;
  }
  avvisa(nuovo?: Nodo): void { const d = this.ownerDocument; if (d) d.segna(this, nuovo); }
}
export class Testo extends Nodo {
  v: string;
  constructor(v: string) { super(); this.nodeType = 3; this.nodeName = '#text'; this.v = v; }
  get nodeValue(): string { return this.v; } set nodeValue(v: string) { this.v = String(v); if (this.parentNode) this.parentNode.avvisa(); }
  get data(): string { return this.v; } set data(v: string) { this.nodeValue = v; }
  get textContent(): string { return this.v; } set textContent(v: string) { this.nodeValue = v; }
}
export class Commento extends Testo { constructor(v: string) { super(v); this.nodeType = 8; this.nodeName = '#comment'; } get textContent(): string { return ''; } set textContent(_v: string) { /* niente */ } }

/* ------------------------------------------------------- stile in linea */
const trattino = (k: string): string => k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
export function stileInLinea(e: Elemento): any {
  const d: Record<string, string> = {};
  const metti = (k: string, v: any): void => {
    const n = trattino(k), t = v == null ? '' : String(v).replace(/\s*!important$/, '');
    if ((d[n] || '') === t) return;
    if (t === '') delete d[n]; else d[n] = t;
    e.ownerDocument.segnaStile(e, n);
  };
  const base: any = { dati: d, setProperty: metti, removeProperty: (k: string) => { const v = d[trattino(k)] || ''; metti(k, ''); return v; }, getPropertyValue: (k: string) => d[trattino(k)] || '' };
  return new Proxy(base, {
    get: (b, k: string) => k in b ? b[k] : k === 'cssText' ? Object.entries(d).map(([a, v]) => a + ': ' + v).join('; ') : d[trattino(k)] || '',
    set: (_b, k: string, v) => { if (k === 'cssText') { for (const n of Object.keys(d)) metti(n, ''); for (const r of String(v).split(';')) { const i = r.indexOf(':'); if (i > 0) metti(r.slice(0, i).trim(), r.slice(i + 1).trim()); } } else metti(k, v); return true; }
  });
}
/* --------------------------------------------------------------- elementi */
export interface Riquadro { x: number; y: number; left: number; top: number; right: number; bottom: number; width: number; height: number }
export const riquadro = (x: number, y: number, w: number, h: number): Riquadro => ({ x, y, left: x, top: y, right: x + w, bottom: y + h, width: w, height: h });
let numero = 0;
export class Elemento extends Nodo {
  n = ++numero; localName: string; tagName: string; namespaceURI: string; attr = new Map<string, string>(); classi: Set<string> = new Set(); premuto = false;
  private _stile: any; private _lista: any; private _dati: any; scrollTop_ = 0; scrollLeft_ = 0; eventoCattura = -1;
  [k: string]: any;
  constructor(doc: Documento, nome: string, ns = 'http://www.w3.org/1999/xhtml') {
    super(); this.nodeType = 1; this.ownerDocument = doc; this.localName = ns.endsWith('svg') ? nome : nome.toLowerCase(); this.namespaceURI = ns;
    this.tagName = this.nodeName = ns.endsWith('svg') ? nome : nome.toUpperCase();
  }
  get id(): string { return this.attr.get('id') || ''; } set id(v: string) { this.setAttribute('id', v); }
  get className(): any { return this.attr.get('class') || ''; } set className(v: string) { this.setAttribute('class', v); }
  haClasse(c: string): boolean { return this.classi.has(c); }
  get style(): any { return this._stile || (this._stile = stileInLinea(this)); } set style(v: any) { this.style.cssText = v; }
  get classList(): any {
    if (this._lista) return this._lista;
    const scrivi = (): void => { this.attr.set('class', [...this.classi].join(' ')); this.avvisaAttr('class'); };
    return (this._lista = {
      contains: (c: string) => this.classi.has(c),
      add: (...c: string[]) => { let x = false; for (const k of c) if (!this.classi.has(k)) { this.classi.add(k); x = true; } if (x) scrivi(); },
      remove: (...c: string[]) => { let x = false; for (const k of c) if (this.classi.delete(k)) x = true; if (x) scrivi(); },
      toggle: (c: string, s?: boolean) => { const v = s === undefined ? !this.classi.has(c) : !!s; if (v !== this.classi.has(c)) { if (v) this.classi.add(c); else this.classi.delete(c); scrivi(); } return v; }
    });
  }
  get dataset(): any {
    const k = (x: string): string => 'data-' + trattino(x);
    return this._dati || (this._dati = new Proxy({}, { get: (_o, x: string) => this.attr.get(k(x)), set: (_o, x: string, v) => { this.setAttribute(k(x), v); return true; }, has: (_o, x: string) => this.attr.has(k(x)), deleteProperty: (_o, x: string) => { this.removeAttribute(k(x)); return true; } }));
  }
  get attributes(): any { return [...this.attr].map(([name, value]) => ({ name, value })); }
  getAttribute(k: string): string | null { return this.attr.get(k) ?? null; }
  getAttributeNames(): string[] { return [...this.attr.keys()]; }
  hasAttribute(k: string): boolean { return this.attr.has(k); }
  setAttribute(k: string, v: any): void {
    const t = String(v); if (this.attr.get(k) === t) return;
    if (k === 'style') { this.style.cssText = t; return; }
    this.attr.set(k, t); if (k === 'class') this.classi = new Set(t.split(/\s+/).filter(Boolean)); this.avvisaAttr(k);
  }
  setAttributeNS(_n: string | null, k: string, v: any): void { this.setAttribute(k, v); }
  removeAttribute(k: string): void { if (k === 'style') { this.style.cssText = ''; return; } if (!this.attr.delete(k)) return; if (k === 'class') this.classi = new Set(); this.avvisaAttr(k); }
  toggleAttribute(k: string, s?: boolean): boolean { const v = s ?? !this.hasAttribute(k); if (v) this.setAttribute(k, ''); else this.removeAttribute(k); return v; }
  avvisaAttr(k: string): void { this.ownerDocument.segnaAttr(this, k); }
  get hidden(): boolean { return this.hasAttribute('hidden'); } set hidden(v: boolean) { this.toggleAttribute('hidden', !!v); }
  get title(): string { return this.getAttribute('title') || ''; } set title(v: string) { this.setAttribute('title', v); }
  get tabIndex(): number { return +(this.getAttribute('tabindex') ?? -1); } set tabIndex(v: number) { this.setAttribute('tabindex', v); }
  get children(): Elemento[] { return this.childNodes.filter((n) => n.nodeType === 1) as Elemento[]; }
  get firstElementChild(): Elemento | null { return this.children[0] || null; }
  get lastElementChild(): Elemento | null { const c = this.children; return c[c.length - 1] || null; }
  get childElementCount(): number { return this.children.length; }
  get nextElementSibling(): Elemento | null { for (let n = this.nextSibling; n; n = n.nextSibling) if (n.nodeType === 1) return n as Elemento; return null; }
  get previousElementSibling(): Elemento | null { for (let n = this.previousSibling; n; n = n.previousSibling) if (n.nodeType === 1) return n as Elemento; return null; }
  matches(s: string): boolean { return leggi(s).some((x) => corrisponde(this, x)); }
  closest(s: string): Elemento | null { const x = leggi(s); for (let e: Elemento | null = this; e; e = e.parentElement) if (x.some((y) => corrisponde(e as Elemento, y))) return e; return null; }
  querySelector(s: string): any { return primo(this, leggi(s)); }
  querySelectorAll(s: string): any { return tutti(this, leggi(s)); }
  getElementsByTagName(t: string): any { return tutti(this, leggi(t)); }
  getElementsByClassName(t: string): any { return tutti(this, leggi('.' + t)); }
  append(...n: (Nodo | string)[]): void { for (const x of n) this.appendChild(typeof x === 'string' ? this.ownerDocument.createTextNode(x) : x); }
  prepend(...n: (Nodo | string)[]): void { const p = this.firstChild; for (const x of n) this.insertBefore(typeof x === 'string' ? this.ownerDocument.createTextNode(x) : x, p); }
  before(n: Nodo): void { this.parentNode?.insertBefore(n, this); }
  after(n: Nodo): void { this.parentNode?.insertBefore(n, this.nextSibling); }
  replaceChildren(...n: Nodo[]): void { this.textContent = ''; this.append(...n); }
  cloneNode(tutto?: boolean): Elemento { const c = this.ownerDocument.createElementNS(this.namespaceURI, this.localName); for (const [k, v] of this.attr) c.setAttribute(k, v); c.style.cssText = this.style.cssText; if (tutto) for (const f of this.childNodes) c.appendChild(f instanceof Elemento ? f.cloneNode(true) : f instanceof Testo ? this.ownerDocument.createTextNode(f.v) : f); return c; }
  get innerHTML(): string { return this.textContent; }
  set innerHTML(t: string) { for (const f of this.childNodes.slice()) this.removeChild(f); scriviMarcatura(this, String(t)); }
  insertAdjacentHTML(_dove: string, t: string): void { scriviMarcatura(this, t); }
  insertAdjacentElement(dove: string, e: Elemento): Elemento { if (dove === 'beforebegin') this.before(e); else if (dove === 'afterend') this.after(e); else if (dove === 'afterbegin') this.prepend(e); else this.appendChild(e); return e; }
  /* le misure vere le sa chi disegna */
  getBoundingClientRect(): Riquadro { return this.ownerDocument.misura(this); }
  getClientRects(): Riquadro[] { const r = this.getBoundingClientRect(); return r.width || r.height ? [r] : []; }
  get offsetWidth(): number { return Math.round(this.getBoundingClientRect().width); }
  get offsetHeight(): number { return Math.round(this.getBoundingClientRect().height); }
  get clientWidth(): number { return this.localName === 'html' ? mondo.innerWidth : this.offsetWidth; }
  get clientHeight(): number { return this.localName === 'html' ? mondo.innerHeight : this.offsetHeight; }
  get offsetParent(): Elemento | null { return this.isConnected ? this.parentElement : null; }
  get offsetTop(): number { const p = this.parentElement; return Math.round(this.getBoundingClientRect().top - (p ? p.getBoundingClientRect().top : 0)); }
  get offsetLeft(): number { const p = this.parentElement; return Math.round(this.getBoundingClientRect().left - (p ? p.getBoundingClientRect().left : 0)); }
  get scrollHeight(): number { return this.ownerDocument.contenuto(this).h; } get scrollWidth(): number { return this.ownerDocument.contenuto(this).w; }
  get scrollTop(): number { return this.scrollTop_; } set scrollTop(v: number) { this.ownerDocument.scorri(this, this.scrollLeft_, v); }
  get scrollLeft(): number { return this.scrollLeft_; } set scrollLeft(v: number) { this.ownerDocument.scorri(this, v, this.scrollTop_); }
  scrollTo(a: any, b?: number): void { if (typeof a === 'object') this.ownerDocument.scorri(this, a.left ?? this.scrollLeft_, a.top ?? this.scrollTop_, a.behavior === 'smooth'); else this.ownerDocument.scorri(this, a, b || 0); }
  scrollBy(a: any, b?: number): void { const o = typeof a === 'object' ? a : { left: a, top: b }; this.scrollTo({ left: this.scrollLeft_ + (o.left || 0), top: this.scrollTop_ + (o.top || 0), behavior: o.behavior }); }
  scrollIntoView(o?: any): void { this.ownerDocument.portaInVista(this, o); }
  focus(_o?: any): void { this.ownerDocument.mettiFuoco(this); }
  blur(): void { this.ownerDocument.togliFuoco(this); }
  click(): void { if (!this.hasAttribute('disabled')) { const e = new Evento('click', { bubbles: true, cancelable: true, detail: 1, button: 0, clientX: 0, clientY: 0 }); this.dispatchEvent(e); if (!e.defaultPrevented) this.ownerDocument.dopoClic(this); } }
  setPointerCapture(id: number): void { this.eventoCattura = id; this.ownerDocument.cattura = this; }
  releasePointerCapture(): void { this.eventoCattura = -1; if (this.ownerDocument.cattura === this) this.ownerDocument.cattura = null; }
  hasPointerCapture(id: number): boolean { return this.eventoCattura === id; }
  animate(f: any, o: any): any { return this.ownerDocument.anima(this, f, o); }
  getAnimations(): any[] { return []; }
  attachEvent = undefined;
}
/* ------------------------------------------------------------- i campi */
const NUM = new Set(['number', 'range']);
export class Campo extends Elemento {
  _v: string | null = null; _c: boolean | null = null; selectionStart = 0; selectionEnd = 0; files: any = null; indeterminate = false; name = ''; oggetto = false;
  get type(): string { return this.localName === 'textarea' ? 'textarea' : this.getAttribute('type') || 'text'; } set type(v: string) { this.setAttribute('type', v); }
  get defaultValue(): string { return this.localName === 'textarea' ? this.textContent : this.getAttribute('value') || ''; } set defaultValue(v: string) { if (this.localName === 'textarea') this.textContent = v; else this.setAttribute('value', v); }
  get value(): string { return this._v ?? this.defaultValue; } set value(v: string) { const t = v == null ? '' : String(v); if (t === this.value && this._v !== null) return; this._v = t; this.ownerDocument.segnaAttr(this, 'value'); }
  get valueAsNumber(): number { return NUM.has(this.type) ? parseFloat(this.value) : NaN; }
  get defaultChecked(): boolean { return this.hasAttribute('checked'); } set defaultChecked(v: boolean) { this.toggleAttribute('checked', !!v); }
  get checked(): boolean { return this._c ?? this.defaultChecked; } set checked(v: boolean) { this._c = !!v; this.ownerDocument.segnaAttr(this, 'checked'); }
  get disabled(): boolean { return this.hasAttribute('disabled'); } set disabled(v: boolean) { this.toggleAttribute('disabled', !!v); }
  get readOnly(): boolean { return this.hasAttribute('readonly'); } set readOnly(v: boolean) { this.toggleAttribute('readonly', !!v); }
  get placeholder(): string { return this.getAttribute('placeholder') || ''; }
  get form(): any { return this.closest('form'); }
  select(): void { this.setSelectionRange(0, this.value.length); }
  setSelectionRange(a: number, b: number): void { this.selectionStart = a; this.selectionEnd = b; this.ownerDocument.segnaAttr(this, 'selezione'); }
  showPicker(): void { this.ownerDocument.apriSelettore(this); }
  checkValidity(): boolean { return true; }
}
export class Scelta extends Elemento {
  multiple = false; _v: string | null = null; name = '';
  get type(): string { return 'select-one'; }
  get options(): any { return tutti(this, leggi('option')); }
  get selectedIndex(): number { const o: any[] = this.options, i = o.findIndex((x) => x.selezionata); return i >= 0 ? i : o.length ? 0 : -1; } set selectedIndex(i: number) { const o = this.options[i]; if (o) this.value = o.value; }
  get value(): string { const o = this.options[this.selectedIndex]; return o ? o.value : ''; }
  set value(v: string) { for (const o of this.options) o.selezionata = o.value === String(v); this.ownerDocument.segnaAttr(this, 'value'); }
  get disabled(): boolean { return this.hasAttribute('disabled'); } set disabled(v: boolean) { this.toggleAttribute('disabled', !!v); }
  get form(): any { return this.closest('form'); }
  showPicker(): void { this.ownerDocument.apriSelettore(this); }
}
export class Opzione extends Elemento {
  selezionata = false; defaultSelected = false;
  get value(): string { return this.getAttribute('value') ?? this.textContent; } set value(v: string) { this.setAttribute('value', v); }
  get selected(): boolean { return this.selezionata; } set selected(v: boolean) { const s = this.closest('select') as Scelta | null; if (v && s) for (const o of s.options) o.selezionata = false; this.selezionata = !!v; if (s) this.ownerDocument.segnaAttr(s, 'value'); }
  get text(): string { return this.textContent; }
}
export class Comando extends Elemento {
  get disabled(): boolean { return this.hasAttribute('disabled'); } set disabled(v: boolean) { this.toggleAttribute('disabled', !!v); }
  get type(): string { return this.getAttribute('type') || 'submit'; } set type(v: string) { this.setAttribute('type', v); }
  get form(): any { return this.closest('form'); }
}
export class Etichetta extends Elemento { get htmlFor(): string { return this.getAttribute('for') || ''; } set htmlFor(v: string) { this.setAttribute('for', v); } }
export class Modulo extends Elemento {
  requestSubmit(): void { this.dispatchEvent(new Evento('submit', { bubbles: true, cancelable: true })); }
  reset(): void { /* nessuno lo usa */ }
}
export class Collegamento extends Elemento { get href(): string { return this.getAttribute('href') || ''; } set href(v: string) { this.setAttribute('href', v); } download = ''; }
export class Apribile extends Elemento { get open(): boolean { return this.hasAttribute('open'); } set open(v: boolean) { const era = this.open; this.toggleAttribute('open', !!v); if (era !== !!v) this.dispatchEvent(new Evento('toggle')); } }
export class Grafico extends Elemento {
  get className(): any { return { baseVal: this.attr.get('class') || '' }; } set className(v: any) { this.setAttribute('class', v); }
  getTotalLength(): number { return lunga(this.getAttribute('d') || ''); }
  getBBox(): Riquadro { return riquadro(0, 0, 24, 24); }
}
/* LA TELA DEI CORIANDOLI: tiene i rettangoli dell'ultimo fotogramma, uno per colore, e li disegna chi proietta */
export class Tela extends Elemento {
  width = 0; height = 0; pezzi = new Map<string, string>(); m = [1, 0, 0, 1, 0, 0]; ctx: any;
  getContext(): any {
    const io = this; return (this.ctx ||= { fillStyle: '#000', globalAlpha: 1, setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { io.m = [a, b, c, d, e, f]; }, clearRect() { io.pezzi = new Map(); io.ownerDocument.segnaAttr(io, 'value'); }, save() { /* niente */ }, restore() { /* niente */ },
      fillRect(x: number, y: number, w: number, h: number) { const [a, b, c, d, e, f] = io.m as [number, number, number, number, number, number], p = (X: number, Y: number): string => (a * X + c * Y + e).toFixed(1) + ' ' + (b * X + d * Y + f).toFixed(1); io.pezzi.set(this.fillStyle, (io.pezzi.get(this.fillStyle) || '') + 'M' + p(x, y) + 'L' + p(x + w, y) + 'L' + p(x + w, y + h) + 'L' + p(x, y + h) + 'Z'); } });
  }
}
const CLASSI: Record<string, typeof Elemento> = { canvas: Tela, input: Campo, textarea: Campo, select: Scelta, option: Opzione, button: Comando, label: Etichetta, form: Modulo, a: Collegamento, details: Apribile } as any;
const SVG = 'http://www.w3.org/2000/svg';

/* la marcatura scritta nel codice: i tracciati delle icone e lo scheletro della pagina */
const VUOTI = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'path', 'circle', 'rect', 'line', 'ellipse', 'polyline', 'polygon', 'stop', 'use']);
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', '#39': "'" };
const pulito = (t: string): string => t.replace(/&(#?\w+);/g, (x, n) => ENT[n] ?? x);
export function scriviMarcatura(dove: Elemento, t: string): void {
  let qui: Nodo = dove; const d = dove.ownerDocument, r = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = r.exec(t))) {
    if (m[5]) { qui.appendChild(d.createTextNode(pulito(m[5]))); continue; }
    if (m[1]) { let n: Nodo | null = qui; while (n && n !== dove && (n as Elemento).localName !== m[1].toLowerCase()) n = n.parentNode; if (n && n !== dove) qui = n.parentNode as Nodo; continue; }
    if (!m[2]) continue;
    const g = m[2] === 'svg' || (qui as Elemento).namespaceURI === SVG, e = g ? d.createElementNS(SVG, m[2]) : d.createElement(m[2]);
    for (const a of (m[3] || '').matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) e.setAttribute(a[1] as string, pulito(a[2] ?? a[3] ?? a[4] ?? ''));
    qui.appendChild(e);
    if (!m[4] && !VUOTI.has(m[2])) qui = e;
  }
}

/* --------------------------------------------------------------- documento */
export class Documento extends Nodo {
  documentElement!: Elemento; head!: Elemento; body!: Elemento; oninput = null; activeElement: Elemento | null = null; readyState = 'complete'; hidden = false; visibilityState = 'visible'; title = ''; cookie = ''; referrer = ''; compatMode = 'CSS1Compat'; cattura: Elemento | null = null; defaultView: any; fonts = { ready: Promise.resolve() };
  /* quello che è cambiato dall'ultimo disegno: lo svuota chi disegna */
  sporchi = new Set<Elemento>(); soloStile = new Map<Elemento, Set<string>>(); valori = new Set<Elemento>(); tutto = false; disegnato?: () => void; cambiato: () => void = () => { /* lo mette la proiezione */ };
  osservatori = new Set<Osservatore>();
  misura: (e: Elemento) => Riquadro = () => riquadro(0, 0, 0, 0);
  contenuto: (e: Elemento) => { w: number; h: number } = (e) => ({ w: e.offsetWidth, h: e.offsetHeight });
  scorri: (e: Elemento, x: number, y: number, dolce?: boolean) => void = (e, x, y) => { e.scrollLeft_ = x; e.scrollTop_ = y; };
  portaInVista: (e: Elemento, o?: any) => void = () => { /* idem */ };
  apriSelettore: (e: Elemento) => void = () => { /* idem */ };
  salva: (u: string, nome: string) => void = () => { /* idem */ };
  fuocoNativo: (e: Elemento, si: boolean) => void = () => { /* idem */ };
  anima: (e: Elemento, f: any, o: any) => any = (_e, _f, o) => { const a: any = { onfinish: null, cancel() { /* niente */ }, finish() { /* niente */ }, finished: Promise.resolve() }; setTimeout(() => { if (a.onfinish) a.onfinish(); }, (typeof o === 'number' ? o : o?.duration) || 0); return a; };
  constructor() {
    super(); this.nodeType = 9; this.nodeName = '#document'; this.ownerDocument = this;
    this.documentElement = this.createElement('html'); this.head = this.createElement('head'); this.body = this.createElement('body');
    this.appendChild(this.documentElement); this.documentElement.appendChild(this.head); this.documentElement.appendChild(this.body); this.activeElement = this.body;
  }
  createElement(t: string): any { return new (CLASSI[t.toLowerCase()] || Elemento)(this, t); }
  createElementNS(ns: string, t: string): any { return ns === SVG ? new Grafico(this, t, ns) : this.createElement(t); }
  createTextNode(t: string): Testo { const n = new Testo(String(t)); n.ownerDocument = this; return n; }
  createComment(t: string): Commento { const n = new Commento(t); n.ownerDocument = this; return n; }
  createDocumentFragment(): Nodo { const n = new Nodo(); n.nodeType = 11; n.nodeName = '#document-fragment'; n.ownerDocument = this; return n; }
  createEvent(): Evento { return new Evento(''); }
  getElementById(id: string): any { const cerca = (e: Elemento): Elemento | null => { if (e.attr.get('id') === id) return e; for (const f of e.childNodes) if (f.nodeType === 1) { const g = cerca(f as Elemento); if (g) return g; } return null; }; return cerca(this.documentElement); }
  querySelector(s: string): any { const x = leggi(s); return x.some((y) => corrisponde(this.documentElement, y)) ? this.documentElement : primo(this.documentElement, x); }
  querySelectorAll(s: string): any { return tutti(this.documentElement, leggi(s)); }
  getElementsByTagName(t: string): any { return this.querySelectorAll(t); }
  hasFocus(): boolean { return !this.hidden; }
  execCommand(): boolean { return false; }
  elementFromPoint(x: number, y: number): Elemento | null {
    let t: Elemento | null = null;
    const giu = (e: Elemento): void => { for (const f of e.children) { const r = f.getBoundingClientRect(); if (r.width && r.height && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && f.style.pointerEvents !== 'none') t = f; giu(f); } };
    giu(this.body); return t;
  }
  elementsFromPoint(x: number, y: number): Elemento[] { const o: Elemento[] = []; for (let e = this.elementFromPoint(x, y); e; e = e.parentElement) o.push(e); return o; }

  segna(n: Nodo, nuovo?: Nodo): void { if (n.nodeType === 1) { this.sporchi.add(n as Elemento); this.cambiato(); if (this.osservatori.size) for (const o of this.osservatori) o.visto({ type: 'childList', target: n, addedNodes: nuovo ? [nuovo] : [], removedNodes: [] }); } }
  segnaAttr(e: Elemento, k: string): void {
    if (k === 'value' || k === 'checked' || k === 'selezione') this.valori.add(e);
    else if (e === this.documentElement) this.tutto = true;
    else this.sporchi.add((e.parentElement || e));
    this.cambiato();
    if (this.osservatori.size) for (const o of this.osservatori) o.visto({ type: 'attributes', target: e, attributeName: k, addedNodes: [], removedNodes: [] });
  }
  segnaStile(e: Elemento, p: string): void {
    if (e === this.documentElement) { if (p.startsWith('--')) this.tutto = true; } else if (p.startsWith('--') || p === 'display' || p === 'position') this.sporchi.add(e);
    else { let s = this.soloStile.get(e); if (!s) this.soloStile.set(e, s = new Set()); s.add(p); }
    this.cambiato();
  }
  mettiFuoco(e: Elemento): void {
    const era = this.activeElement; if (era === e) return;
    if (era && era !== this.body) this.perdi(era, e);
    this.activeElement = e; this.fuocoNativo(e, true); this.sporchi.add(e.parentElement || e); this.cambiato();
    e.dispatchEvent(new Evento('focus', { relatedTarget: era })); e.dispatchEvent(new Evento('focusin', { bubbles: true, relatedTarget: era }));
  }
  private perdi(e: Elemento, verso: Elemento | null): void {
    const c = e as Campo; this.activeElement = this.body; if (c.oggetto) { c.oggetto = false; e.dispatchEvent(new Evento('change', { bubbles: true })); }
    this.fuocoNativo(e, false); this.sporchi.add(e.parentElement || e); this.cambiato();
    e.dispatchEvent(new Evento('blur', { relatedTarget: verso })); e.dispatchEvent(new Evento('focusout', { bubbles: true, relatedTarget: verso }));
  }
  togliFuoco(e: Elemento): void { if (this.activeElement === e) this.perdi(e, null); }
  scordaFuoco(): void { const e = this.activeElement; if (e && e !== this.body) { this.activeElement = this.body; this.fuocoNativo(e, false); } }
  /* quello che il browser fa da sé dopo un clic a cui nessuno ha detto di no */
  dopoClic(t: Elemento): void {
    const c = t.closest('a, button, label, summary, input') as any; if (!c) return;
    if (c.localName === 'a') { const h = c.getAttribute('href') || ''; if (c.download && /^tenuto:/.test(h)) { this.salva(h, c.download); return; } if (h.startsWith('#')) mondo.location.hash = h; else if (h) mondo.open(h); }
    else if (c.localName === 'button') { if (c.type === 'submit' && c.form && !c.disabled) c.form.requestSubmit(); }
    else if (c.localName === 'summary') { const d = c.parentElement as Apribile; d.open = !d.open; }
    else if (c.localName === 'label') { if (t.closest('input, select, textarea, button')) return; const x = c.htmlFor ? this.getElementById(c.htmlFor) : c.querySelector('input, select, textarea'); if (x) { x.click(); if (x.localName !== 'input' || !/checkbox|radio|file/.test(x.type)) x.focus(); } }
    else if (c.type === 'checkbox' || c.type === 'radio') { if (c.type === 'radio' && c.checked) return; c.checked = c.type === 'radio' ? true : !c.checked; c.dispatchEvent(new Evento('input', { bubbles: true })); c.dispatchEvent(new Evento('change', { bubbles: true })); }
    else if (c.type === 'file') this.apriSelettore(c);
  }
}
/* -------------------------------------------------------------- osservatori */
export class Osservatore {
  dove: { n: Nodo; o: any }[] = []; coda: any[] = [];
  f: (m: any[], o: any) => void;
  constructor(f: (m: any[], o: any) => void) { this.f = f; }
  observe(n: Nodo, o: any = {}): void { this.dove.push({ n, o }); (n.ownerDocument || (n as any)).osservatori.add(this); }
  disconnect(): void { for (const x of this.dove) (x.n.ownerDocument as Documento).osservatori.delete(this); this.dove = []; }
  takeRecords(): any[] { const c = this.coda; this.coda = []; return c; }
  visto(m: any): void {
    if (!this.dove.some(({ n, o }) => (m.type === 'childList' ? o.childList : o.attributes || o.attributeFilter) && (!o.attributeFilter || m.type !== 'attributes' || o.attributeFilter.includes(m.attributeName)) && (m.target === n || (o.subtree && n.contains(m.target))))) return;
    if (!this.coda.length) queueMicrotask(() => { const c = this.takeRecords(); if (c.length) this.f(c, this); });
    this.coda.push(m);
  }
}
