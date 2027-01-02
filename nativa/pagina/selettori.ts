/* I SELETTORI DEL CSS: leggerli e dire se un elemento corrisponde. Li usano lo stile
   (stile.ts) e `querySelector` (nodi.ts). Si leggono una volta sola e si tengono. */
import type { Elemento } from './nodi';

type Prova = (e: Elemento) => boolean;
interface Pezzo { comb: '' | ' ' | '>' | '+' | '~'; tag: string; id: string; classi: string[]; prove: Prova[]; preme?: boolean }
export interface Selettore { pezzi: Pezzo[]; peso: number; pseudo: string; ha: boolean }

const NOTI = new Map<string, Selettore[]>();
const indice = (e: Elemento, tipo?: string): number => {
  let n = 1, p = e.previousElementSibling;
  while (p) { if (!tipo || p.localName === tipo) n++; p = p.previousElementSibling; }
  return n;
};
const ennesimo = (a: string): ((n: number) => boolean) => {
  const t = a.replace(/\s/g, '');
  if (t === 'odd') return (n) => n % 2 === 1;
  if (t === 'even') return (n) => n % 2 === 0;
  const m = /^([+-]?\d*)n([+-]\d+)?$/.exec(t);
  if (!m) { const k = +t; return (n) => n === k; }
  const p = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : +(m[1] as string), q = +(m[2] || 0);
  return (n) => p === 0 ? n === q : (n - q) / p >= 0 && (n - q) % p === 0;
};
const campo = (e: Elemento): boolean => e.localName === 'input' || e.localName === 'textarea' || e.localName === 'select';

/* le pseudo-classi che l'app usa; una sconosciuta non corrisponde mai */
function pseudoClasse(nome: string, arg: string | undefined): { prova: Prova; peso: number; ha?: boolean } {
  const cls = 1000;
  switch (nome) {
    case 'not': { const s = leggi(arg || ''); return { prova: (e) => !s.some((x) => corrisponde(e, x)), peso: Math.max(0, ...s.map((x) => x.peso)) }; }
    case 'is': { const s = leggi(arg || ''); return { prova: (e) => s.some((x) => corrisponde(e, x)), peso: Math.max(0, ...s.map((x) => x.peso)) }; }
    case 'where': { const s = leggi(arg || ''); return { prova: (e) => s.some((x) => corrisponde(e, x)), peso: 0 }; }
    case 'has': {
      const s = (arg || '').split(',').map((x) => x.trim()).map((x) => ({ diretto: x[0] === '>', dopo: x[0] === '+', s: leggi(x.replace(/^[>+]\s*/, '')) }));
      return { ha: true, peso: Math.max(0, ...s.flatMap((x) => x.s.map((y) => y.peso))), prova: (e) => s.some((x) => {
        if (x.dopo) { const f = e.nextElementSibling; return !!f && x.s.some((y) => corrisponde(f, y)); }
        if (x.diretto) return e.children.some((f) => x.s.some((y) => corrisponde(f, y)));
        return x.s.some((y) => !!primo(e, [y]));
      }) };
    }
    case 'root': return { prova: (e) => e.localName === 'html', peso: cls };
    case 'first-child': return { prova: (e) => !e.previousElementSibling, peso: cls };
    case 'last-child': return { prova: (e) => !e.nextElementSibling, peso: cls };
    case 'only-child': return { prova: (e) => !e.nextElementSibling && !e.previousElementSibling, peso: cls };
    case 'nth-child': { const f = ennesimo(arg || ''); return { prova: (e) => f(indice(e)), peso: cls }; }
    case 'first-of-type': return { prova: (e) => indice(e, e.localName) === 1, peso: cls };
    case 'empty': return { prova: (e) => !e.childNodes.some((n) => n.nodeType === 1 || (n.nodeType === 3 && !!n.nodeValue)), peso: cls };
    case 'disabled': return { prova: (e) => e.hasAttribute('disabled'), peso: cls };
    case 'checked': return { prova: (e) => !!(e as any).checked, peso: cls };
    case 'active': return { prova: (e) => e.premuto, peso: cls };
    case 'focus': case 'focus-visible': return { prova: (e) => e.ownerDocument.activeElement === e && (nome === 'focus' || campo(e)), peso: cls };
    case 'focus-within': return { prova: (e) => { const a = e.ownerDocument.activeElement; return !!a && a !== e.ownerDocument.body && e.contains(a); }, peso: cls };
    case 'valid': return { prova: (e) => !e.hasAttribute('required') || !!(e as any).value, peso: cls };
    case 'invalid': return { prova: (e) => e.hasAttribute('required') && !(e as any).value, peso: cls };
    case 'placeholder-shown': return { prova: (e) => !(e as any).value, peso: cls };
    default: return { prova: () => false, peso: cls };   /* :hover e quello che su un telefono non c'è */
  }
}
function attributo(t: string): Prova {
  const m = /^([\w-]+)(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]+))(?:\s+i)?)?$/.exec(t.trim());
  if (!m) return () => false;
  const k = m[1] as string, op = m[2], v = m[3] ?? m[4] ?? m[5] ?? '';
  return (e) => {
    const a = e.getAttribute(k);
    if (a === null) return false;
    if (!op) return true;
    if (op === '=') return a === v;
    if (op === '^=') return a.startsWith(v);
    if (op === '$=') return a.endsWith(v);
    if (op === '*=') return a.includes(v);
    return a.split(/\s+/).includes(v);
  };
}
const dividi = (s: string): string[] => {
  const o: string[] = []; let p = 0, da = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(' || c === '[') p++; else if (c === ')' || c === ']') p--; else if (c === ',' && !p) { o.push(s.slice(da, i)); da = i + 1; } }
  o.push(s.slice(da)); return o.map((x) => x.trim()).filter(Boolean);
};
function uno(s: string): Selettore {
  const pezzi: Pezzo[] = []; let peso = 0, pseudo = '', ha = false, i = 0, comb: Pezzo['comb'] = '';
  let p: Pezzo = { comb, tag: '', id: '', classi: [], prove: [] };
  const nome = (): string => { const m = /^[\w-]+/.exec(s.slice(i)); const n = m ? m[0] : ''; i += n.length; return n; };
  const fra = (a: string, c: string): string => { let n = 0; const da = i + 1; for (; i < s.length; i++) { if (s[i] === a) n++; else if (s[i] === c && !--n) { i++; return s.slice(da, i - 1); } } return ''; };
  while (i < s.length) {
    const c = s[i] as string;
    if (/[\s>+~]/.test(c)) {
      let k = ''; while (i < s.length && /[\s>+~]/.test(s[i] as string)) { if (s[i] !== ' ' && !/\s/.test(s[i] as string)) k = s[i] as string; i++; }
      pezzi.push(p); comb = (k || ' ') as Pezzo['comb']; p = { comb, tag: '', id: '', classi: [], prove: [] }; continue;
    }
    if (c === '*') { i++; continue; }
    if (c === '#') { i++; p.id = nome(); peso += 1000000; continue; }
    if (c === '.') { i++; p.classi.push(nome()); peso += 1000; continue; }
    if (c === '[') { p.prove.push(attributo(fra('[', ']'))); peso += 1000; continue; }
    if (c === ':') {
      if (s[i + 1] === ':') { i += 2; pseudo = nome(); if (s[i] === '(') fra('(', ')'); peso += 1; continue; }
      i++; const n = nome(), a = s[i] === '(' ? fra('(', ')') : undefined;
      if (n === 'before' || n === 'after' || n === 'first-letter') { pseudo = n; peso += 1; continue; }
      const x = pseudoClasse(n, a); if (n === 'active' || /:active/.test(a || '')) p.preme = true; p.prove.push(x.prova); peso += x.peso; if (x.ha) ha = true; continue;
    }
    const n = nome(); if (!n) { i++; continue; }
    p.tag = n.toLowerCase(); peso += 1;
  }
  pezzi.push(p);
  return { pezzi, peso, pseudo, ha };
}
export function leggi(s: string): Selettore[] {
  let r = NOTI.get(s);
  if (!r) { r = dividi(s).map(uno); NOTI.set(s, r); }
  return r;
}
function semplice(e: Elemento, p: Pezzo): boolean {
  if (p.tag && e.localName !== p.tag) return false;
  if (p.id && e.id !== p.id) return false;
  for (const c of p.classi) if (!e.haClasse(c)) return false;
  for (const f of p.prove) if (!f(e)) return false;
  return true;
}
function risali(e: Elemento, s: Selettore, k: number): boolean {
  if (k < 0) return true;
  const comb = (s.pezzi[k + 1] as Pezzo).comb, p = s.pezzi[k] as Pezzo;
  if (comb === '>') { const g = e.parentElement; return !!g && semplice(g, p) && risali(g, s, k - 1); }
  if (comb === '+') { const g = e.previousElementSibling; return !!g && semplice(g, p) && risali(g, s, k - 1); }
  if (comb === '~') { for (let g = e.previousElementSibling; g; g = g.previousElementSibling) if (semplice(g, p) && risali(g, s, k - 1)) return true; return false; }
  for (let g = e.parentElement; g; g = g.parentElement) if (semplice(g, p) && risali(g, s, k - 1)) return true;
  return false;
}
export function corrisponde(e: Elemento, s: Selettore): boolean {
  const u = s.pezzi.length - 1;
  return semplice(e, s.pezzi[u] as Pezzo) && risali(e, s, u - 1);
}
export function primo(radice: Elemento, s: Selettore[]): Elemento | null {
  for (const f of radice.children) { if (s.some((x) => corrisponde(f, x))) return f; const g = primo(f, s); if (g) return g; }
  return null;
}
export function tutti(radice: Elemento, s: Selettore[], o: Elemento[] = []): Elemento[] {
  for (const f of radice.children) { if (s.some((x) => corrisponde(f, x))) o.push(f); tutti(f, s, o); }
  return o;
}
/* può cambiare aspetto quando lo si preme? Quasi nessuno: solo chi ha una regola con :active. `accanto` se la
   regola guarda un fratello, e allora va rifatto il genitore */
const PREMUTI: { p: Pezzo; accanto: boolean }[] = [];
export function segnaPremuti(l: Selettore[]): void { for (const s of l) s.pezzi.forEach((p, i) => { if (p.preme) PREMUTI.push({ p, accanto: s.pezzi.slice(i + 1).some((q) => q.comb === '+' || q.comb === '~') }); }); }
export function siPreme(e: Elemento): 0 | 1 | 2 { let r: 0 | 1 | 2 = 0; for (const { p, accanto } of PREMUTI) { if (p.tag && p.tag !== e.localName) continue; if (p.id && p.id !== e.id) continue; if (!p.classi.every((c) => e.haClasse(c))) continue; if (accanto) return 2; r = 1; } return r; }
