/* ANNULLARE: i punti a cui tornare e il disfare di una modifica sola. */
import { presa } from '../tipi/presa';
import { COME_UNIRE, giorno } from '../tipi/stato';
import type { Giorno, ModoFusione, Stato } from '../tipi/stato';
import { completaAbitudine } from './abitudini';
import { archivia, completaDiario } from './archivio';
import { completaAzione } from './attivita';
import { safeParse } from './backup';
import { cambiDa, eventoRegistro } from './cambiamenti';
import { dayKey, fmtShort, parseKey, todayKey } from './date';
import { registra } from './diario';
import {
  chiaveRiga, eMappa, leggiOggetto, pezzoVia, segnaLapidi, segnaOrologi, stessoValore
} from './fusione';
import type { Mappa } from './fusione';
import { adesso, idDispositivo } from './orologio';
import { comprimi, decomprimi } from './spazio';
import {
  STORAGE_KEY, hydrate, load, mettiSenzaLapidi, mettiState, normalizza, save,
  senzaLapidi, ultimoScritto
} from './stato';
import type { PuntoRitorno } from './tipi';
import { XP_EVENTI, togliXp } from './xp';

/* ---------- punti a cui tornare ----------
   Ogni cosa che finisce nel diario si può annullare da lì. Un gancio solo,
   invece di scriverne l'inverso in cinquantuno posti: a ogni salvataggio
   che cambia davvero qualcosa si mette da parte COSA è cambiato, e dal
   diario si disfa quello.

   Non basta guardare il registro: completare una cosa non ci scrive niente
   — il diario la ricava dai dati — e proprio quella è la cosa che più
   spesso si vuole disfare. Quindi il punto si segna quando lo stato
   cambia, e si lega alla RIGA del diario per tempo: ogni punto copre la
   finestra fra il salvataggio precedente e il suo, e una riga che cade in
   quella finestra è roba sua.

   I punti stanno in contenitori loro, uno per punto, e non dentro lo
   stato: così non finiscono nel cloud, non gonfiano il file esportato, e
   ogni azione riscrive solo il punto nuovo invece di tutta la pila.

   UN PUNTO È IL GESTO, NON LO STATO DI ALLORA (verifica 4, V4-01). Prima
   un punto era una copia INTERA dello stato di prima del gesto, e annullare
   voleva dire rimetterla al posto di tutto. Ma fra il gesto e l'annulla
   possono arrivare dal cloud le cose fatte sugli altri dispositivi: una
   cosa nuova scritta sul telefono, una rinomina. Rimettendo la copia di
   prima sparivano — e, con le lapidi e gli orologi nuovi che il ritorno
   scriveva, sparivano dal telefono e dal cloud. Il telefono non aveva
   fatto niente e perdeva il suo lavoro.
   Adesso un punto è la DIFFERENZA fra prima e dopo il gesto (`Cambio`):
   le righe nate, tolte e cambiate (campo per campo), le chiavi dei
   dizionari, le aree accese e spente, i punti dati o tolti. Annullare
   applica l'inverso di quella differenza allo stato di ADESSO, e il resto
   resta com'è. Passa da `marcaRitorno`, quindi quello che torna e quello
   che se ne va prendono lapidi e orologi nuovi, e si fonde con gli altri
   dispositivi come ogni altra modifica.
   Se una delle cose che il gesto aveva toccato è stata cambiata dopo
   (sull'altro dispositivo, di solito), l'inverso esatto non c'è più:
   rimettere com'era cancellerebbe quel cambiamento. Allora non si tocca
   niente e si dice perché (`motivoRifiuto`).
   Pesano poco: una cosa tolta è una riga, non tutto lo stato — ed è anche
   quello che serviva allo spazio (V4-02).

   Attenzione a cosa vuol dire annullare una cosa vecchia: si disfano anche
   le cose fatte DOPO su questo dispositivo (i punti più recenti, uno per
   uno, dal più nuovo), e l'interfaccia lo dice prima. Quello che è
   arrivato dagli altri dispositivi resta. */
var PUNTI_KEY = 'lifemax.annulla.v1';
var PUNTO_PRE = 'lifemax.annulla.p.';
var PUNTI_MAX = 12;
/* un gesto che cambia più di così (togliere l'esempio, rimandare un mese
   di cose) non diventa un punto: per quelli c'è la copia di sicurezza */
var PUNTO_MAX_CARATTERI = 200000;
/* E TUTTI INSIEME, NON PIÙ DI COSÌ (dicembre 2026). Il tetto c'era per
   punto e non per tutti: dodici gesti grossi di fila — il calendario che
   rinomina centinaia di eventi, «rimanda a domani» — facevano 2,4 milioni
   di caratteri, quasi metà della memoria del browser, per poter annullare
   dodici cose. Adesso i punti insieme stanno sotto questo tetto, e oltre se
   ne vanno i più vecchi (il più nuovo resta sempre). */
var TETTO_PUNTI = 300000;
/* I PUNTI GROSSI SI COMPRIMONO (24 dicembre 2026). Il calendario che rinomina
   centinaia di eventi scriveva settantamila caratteri a punto: ne restavano
   quattro su dodici, e insieme all'archivio la memoria usciva dal budget.
   Sotto questa misura non conviene: un gesto normale è una riga. */
var PUNTO_DA_COMPRIMERE = 4000;
function testoPunto(c: Cambio): string {
  var testo = JSON.stringify(c);
  if (testo.length <= PUNTO_DA_COMPRIMERE) return testo;
  var z = JSON.stringify({ v: 2, z: comprimi(testo) });
  return z.length < testo.length ? z : testo;
}
function leggiPunto(id: string): Cambio | null {
  try {
    var c: unknown = JSON.parse(localStorage.getItem(PUNTO_PRE + id) || 'null');
    if (eMappa(c) && typeof c['z'] === 'string') c = JSON.parse(decomprimi(c['z']));
    return eMappa(c) && c['v'] === 2 && Array.isArray(c['t']) ? c as unknown as Cambio : null;
  } catch (e) { return null; }
}
export var staTornandoIndietro = false;
/* UN SEGNO DELL'APP NON È UN GESTO (dicembre 2026). «La domanda sul giorno
   è già stata fatta» (`segnaChiesto`) si scrive da sé — quando si chiude il
   pop-up della sera, anche solo cambiando pagina — e diventava un punto
   dell'annulla come una cosa fatta da te. Di sera, quindi, la tua ultima
   cosa vera («Rimossa da oggi…») non era più l'ultima: l'annulla dal
   Diario chiedeva «dopo hai fatto altro, annullo anche quello?» per un
   segno che non avevi fatto tu, e annullare «anche quello» faceva tornare
   la domanda. Questi salvataggi non lasciano punti: il gesto dopo parte da
   lì, e il segno non si annulla. */
export var soloSegno = false;
export function mettiSoloSegno(v: typeof soloSegno): void { soloSegno = v; }
var ultimoPuntoFino = 0;

export function leggiIndice(): PuntoRitorno[] {
  try { return (JSON.parse(String(localStorage.getItem(PUNTI_KEY))) || []) as PuntoRitorno[]; } catch (e) { return []; }
}
export function scriviIndice(arr: PuntoRitorno[]) {
  try { localStorage.setItem(PUNTI_KEY, JSON.stringify(arr)); } catch (e) { /* quota */ }
}
function buttaPunto(id: string) {
  try { localStorage.removeItem(PUNTO_PRE + id); } catch (e) { /* niente */ }
}
export function pesoPunto(p: PuntoRitorno | undefined): number {
  if (!p) return 0;
  if (typeof p.n === 'number') return p.n + PUNTO_PRE.length + p.id.length;
  var v: string | null = null;
  try { v = localStorage.getItem(PUNTO_PRE + p.id); } catch (e) { v = null; }
  p.n = v ? v.length : 0;
  return p.n + PUNTO_PRE.length + p.id.length;
}
/* via i più vecchi finché tutti insieme stanno sotto `tetto` (il più nuovo
   resta, se `tieni`); torna quanti caratteri ha liberato */
export function potaPunti(arr: PuntoRitorno[], tetto: number, tieni: number): number {
  var tot = 0, via = 0;
  arr.forEach(function (p) { tot += pesoPunto(p); });
  while (tot > tetto && arr.length > tieni) {
    var v = arr.pop();
    if (!v) break;
    var n = pesoPunto(v);
    buttaPunto(v.id); tot -= n; via += n;
  }
  if (!arr.length) ultimoPuntoFino = 0;
  return via;
}
export function scordaPunti() {
  leggiIndice().forEach(function (p) { buttaPunto(p.id); });
  try { localStorage.removeItem(PUNTI_KEY); } catch (e) { /* niente */ }
  ultimoPuntoFino = 0;
}
/* i punti scritti dalle versioni di prima sono copie intere dello stato:
   con quelle non si può annullare senza riportare indietro anche quello
   che è arrivato dagli altri, e occupano fino a dodici volte lo stato. Al
   primo avvio di questa versione si buttano. */
export function avviaAnnulla(): void {
  (function () {
    try {
      var arr = leggiIndice();
      var vecchi = arr.some(function (p) { var v = p ? localStorage.getItem(PUNTO_PRE + p.id) : null; return !v || v.slice(0, 7) !== '{"v":2,'; });
      if (vecchi) scordaPunti();
      else if (arr.length) { potaPunti(arr, TETTO_PUNTI, 1); scriviIndice(arr); }
    } catch (e) { /* senza memoria non ci sono punti */ }
  })();
}

/* ---- la differenza fra due stati: cosa ha toccato un gesto ----
   `k` è il campo; `r` la riga (la sua chiave, per gli elenchi) e `i` dove
   stava; `p` la strada dentro la riga o dentro il dizionario. `a` è com'era
   PRIMA, `d` com'è DOPO; `na`/`nd` dicono «non c'era» / «non c'è più». */
export interface Tocco { k: string; r?: string; i?: number; p: string[]; a?: unknown; d?: unknown; na?: 1; nd?: 1 }
interface Cambio { v: 2; t: Tocco[] }
/* quello che non si disfa: la memoria della fusione (lapidi, orologi), il
   diario (resta, e ci si aggiunge «Annullato…»), i numeri che si ricavano
   da altro e quelli che per natura non tornano indietro */
var FUORI_DAL_GESTO: Record<string, 1> = {
  cancellati: 1, registro: 1, archivio: 1, log: 1, orologi: 1, updatedAt: 1, xp: 1, xpPerGiorno: 1,
  versione: 1, visto: 1, azzerato: 1, onboarded: 1, demoChiusa: 1, recuperati: 1, esempio: 1
};
export function copiaDi<T>(v: T): T { return v === undefined ? v : JSON.parse(JSON.stringify(v)) as T; }
export function senzaAggiornata(r: unknown): unknown {
  if (!eMappa(r) || !Object.prototype.hasOwnProperty.call(r, 'aggiornata')) return r;
  var c: Mappa = {};
  Object.keys(r).forEach(function (k) { if (k !== 'aggiornata') c[k] = r[k]; });
  return c;
}
function toccoDi(k: string, r: string | undefined, inA: boolean, va: unknown, inB: boolean, vb: unknown, p: string[], out: Tocco[]): void {
  inA = inA && va !== undefined; inB = inB && vb !== undefined;
  if (!inA && !inB) return;
  if (inA && inB && stessoValore(va, vb)) return;
  if (inA && inB && eMappa(va) && eMappa(vb)) {
    var a = va, b = vb;
    var chiavi = Object.keys(a);
    Object.keys(b).forEach(function (x) { if (!Object.prototype.hasOwnProperty.call(a, x)) chiavi.push(x); });
    chiavi.forEach(function (x) {
      toccoDi(k, r, Object.prototype.hasOwnProperty.call(a, x), a[x], Object.prototype.hasOwnProperty.call(b, x), b[x], p.concat([x]), out);
    });
    return;
  }
  var t: Tocco = { k: k, p: p };
  if (r !== undefined) t.r = r;
  if (inA) t.a = copiaDi(va); else t.na = 1;
  if (inB) t.d = copiaDi(vb); else t.nd = 1;
  out.push(t);
}
export function differenza(prima: Mappa, dopo: Mappa): Tocco[] {
  var out: Tocco[] = [];
  var regoleD = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  Object.keys(regoleD).forEach(function (k) {
    var modo = regoleD[k];
    if (FUORI_DAL_GESTO[k] || modo === 'massimo' || modo === 'oppure' || modo === 'orologi') return;
    var va = prima[k], vb = dopo[k];
    if (modo === 'elenco') {
      var A = Array.isArray(va) ? va : [], B = Array.isArray(vb) ? vb : [];
      var ia: Record<string, number> = {}, ib: Record<string, number> = {};
      A.forEach(function (r: unknown, i: number) { ia[chiaveRiga(r)] = i; });
      B.forEach(function (r: unknown, i: number) { ib[chiaveRiga(r)] = i; });
      A.forEach(function (r: unknown, i: number) {
        var c = chiaveRiga(r), j = ib[c];
        if (j === undefined) { out.push({ k: k, r: c, i: i, p: [], a: copiaDi(r), nd: 1 }); return; }
        toccoDi(k, c, true, senzaAggiornata(r), true, senzaAggiornata(B[j]), [], out);
      });
      B.forEach(function (r: unknown) { var c = chiaveRiga(r); if (ia[c] === undefined) out.push({ k: k, r: c, p: [], na: 1, d: copiaDi(r) }); });
      return;
    }
    if (modo === 'insieme') {
      var x: Record<string, 1> = {}, y: Record<string, 1> = {};
      if (Array.isArray(va)) va.forEach(function (v: unknown) { x[String(v)] = 1; });
      if (Array.isArray(vb)) vb.forEach(function (v: unknown) { y[String(v)] = 1; });
      Object.keys(x).forEach(function (v) { if (!y[v]) out.push({ k: k, p: [v], a: 1, nd: 1 }); });
      Object.keys(y).forEach(function (v) { if (!x[v]) out.push({ k: k, p: [v], na: 1, d: 1 }); });
      return;
    }
    toccoDi(k, undefined, va !== undefined, va, vb !== undefined, vb, [], out);
  });
  return out;
}

/* ---- l'inverso, applicato allo stato di adesso ---- */
function leggiVia(rad: unknown, p: string[]): { c: boolean; v: unknown } {
  var cur = rad;
  for (var i = 0; i < p.length; i++) {
    var pz = p[i] as string;
    if (!eMappa(cur) || !Object.prototype.hasOwnProperty.call(cur, pz)) return { c: false, v: undefined };
    cur = cur[pz];
  }
  return { c: cur !== undefined, v: cur };
}
function scriviVia(rad: Mappa, p: string[], c: boolean, v: unknown): void {
  var cur = rad;
  for (var i = 0; i < p.length - 1; i++) {
    var pz = p[i] as string, nx = cur[pz];
    if (!eMappa(nx)) { if (!c) return; nx = {}; cur[pz] = nx; }
    cur = nx as Mappa;
  }
  var ult = p[p.length - 1] as string;
  if (c) cur[ult] = copiaDi(v); else delete cur[ult];
}
/* il valore di adesso è quello (o «non c'è», se `assente`)? */
function eCome(c: boolean, v: unknown, assente: boolean, val: unknown, riga: boolean): boolean {
  if (assente) return !c;
  return c && stessoValore(riga ? senzaAggiornata(v) : v, riga ? senzaAggiornata(val) : val);
}
/* i punti per dispositivo crescono e basta (vedi `xpConti`): il contrario
   di «dati 10 punti» non è riportare il conto a prima — la fusione col
   più grande li rimetterebbe — ma «tolti 10 punti», e viceversa */
function vociConto(v: unknown, p: string[], out: Record<string, [number, number]>): void {
  if (p.length >= 2) {
    if (Array.isArray(v)) out[p[0] + '\u0000' + p[1]] = [Number(v[0]) || 0, Number(v[1]) || 0];
    return;
  }
  if (!eMappa(v)) return;
  var m = v;
  Object.keys(m).forEach(function (x) { vociConto(m[x], p.concat([x]), out); });
}
function contrarioConto(W: Mappa, t: Tocco): void {
  var prima: Record<string, [number, number]> = {}, dopo: Record<string, [number, number]> = {};
  if (!t.na) vociConto(t.a, t.p, prima);
  if (!t.nd) vociConto(t.d, t.p, dopo);
  var conti = eMappa(W['xpConti']) ? W['xpConti'] as Record<string, Record<string, [number, number]>> : (W['xpConti'] = {}) as Record<string, Record<string, [number, number]>>;
  var mio = idDispositivo();
  Object.keys(dopo).concat(Object.keys(prima)).forEach(function (chi, i, tutti) {
    if (tutti.indexOf(chi) !== i) return;
    var a = prima[chi] || [0, 0], d = dopo[chi] || [0, 0];
    var dati = Math.max(0, d[0] - a[0]), tolti = Math.max(0, d[1] - a[1]);
    if (!dati && !tolti) return;
    var g = chi.split('\u0000')[0] || '';
    var giornoC = conti[g] || (conti[g] = {});
    var c = giornoC[mio];
    if (!Array.isArray(c)) { c = [0, 0]; giornoC[mio] = c; }
    c[0] += tolti; c[1] += dati;
  });
}
var NOMI_FORNITORI: Record<string, string> = { google: 'Google Calendar', microsoft: 'Outlook' };
interface Intoppo { tipo: 'cambiata' | 'calendario'; testo: string }
function cosaE(t: Tocco, riga: unknown): string {
  var r = eMappa(riga) ? riga : (eMappa(t.a) ? t.a : (eMappa(t.d) ? t.d : null));
  var nome = r && typeof r['testo'] === 'string' ? '«' + r['testo'] + '»' : '';
  return nome || 'una delle attività modificate';
}
/* `tolti`: le cancellazioni dei calendari com'erano PRIMA di cominciare a
   disfare — disfacendo anche il giro del calendario che ha segnato
   «fatto» si perderebbe proprio il segno che serve */
function disfaTocco(W: Mappa, t: Tocco, tolti: Mappa): Intoppo | null {
  var regoleD = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  var modo = regoleD[t.k];
  var vuole = !t.na, era = t.a, ce = !t.nd, eraDopo = t.d;
  if (modo === 'contatore') { contrarioConto(W, t); return null; }
  if (modo === 'insieme') {
    var ins = Array.isArray(W[t.k]) ? W[t.k] as unknown[] : [];
    var v = t.p[0] || '';
    var c = ins.some(function (x) { return String(x) === v; });
    if (vuole && !c) W[t.k] = ins.concat([v]);
    else if (!vuole && c) W[t.k] = ins.filter(function (x) { return String(x) !== v; });
    return null;
  }
  if (t.r !== undefined) {
    var lista = Array.isArray(W[t.k]) ? W[t.k] as unknown[] : (W[t.k] = []) as unknown[];
    var idx = -1;
    for (var j = 0; j < lista.length; j++) { if (chiaveRiga(lista[j]) === t.r) { idx = j; break; } }
    var riga = idx >= 0 ? lista[idx] : undefined;
    if (!t.p.length) {
      if (eCome(idx >= 0, riga, !vuole, era, true)) return null;            /* già com'era */
      if (!eCome(idx >= 0, riga, !ce, eraDopo, true)) return { tipo: 'cambiata', testo: cosaE(t, riga) };
      if (vuole) {
        /* UNA RIUNIONE DEL CALENDARIO GIÀ CANCELLATA LÀ (V4-05): rimetterla
           qui e basta la faceva tornare per un giro, e al giro dopo
           spariva di nuovo — mentre l'app aveva detto «Annullato». */
        if (t.k === 'azioni' && eMappa(era) && eMappa(era['esterno'])) {
          var questo = tolti[String(era['id'])];
          if (eMappa(questo) && questo['fatto']) {
            var est = era['esterno'] as Mappa;
            return { tipo: 'calendario', testo: '«' + String(era['testo'] || '') + '» è stato eliminato da ' + (NOMI_FORNITORI[String(est['prov'])] || 'calendario') };
          }
        }
        if (idx >= 0) lista[idx] = copiaDi(era);
        else lista.splice(Math.min(typeof t.i === 'number' ? t.i : lista.length, lista.length), 0, copiaDi(era));
      } else lista.splice(idx, 1);
      return null;
    }
    if (!eMappa(riga)) return { tipo: 'cambiata', testo: cosaE(t, null) };   /* la riga non c'è più */
    var qui = leggiVia(riga, t.p);
    if (eCome(qui.c, qui.v, !vuole, era, false)) return null;
    if (!eCome(qui.c, qui.v, !ce, eraDopo, false)) return { tipo: 'cambiata', testo: cosaE(t, riga) };
    scriviVia(riga, t.p, vuole, era);
    return null;
  }
  if (!t.p.length) {
    var cc = W[t.k] !== undefined;
    if (eCome(cc, W[t.k], !vuole, era, false)) return null;
    if (!eCome(cc, W[t.k], !ce, eraDopo, false)) return { tipo: 'cambiata', testo: cosaE(t, null) };
    if (vuole) W[t.k] = copiaDi(era); else delete W[t.k];
    return null;
  }
  var q = leggiVia(W[t.k], t.p);
  if (eCome(q.c, q.v, !vuole, era, false)) return null;
  if (!eCome(q.c, q.v, !ce, eraDopo, false)) return { tipo: 'cambiata', testo: cosaE(t, null) };
  if (!eMappa(W[t.k])) { if (!vuole) return null; W[t.k] = {}; }
  scriviVia(W[t.k] as Mappa, t.p, vuole, era);
  return null;
}

/* PERCHÉ L'ULTIMO ANNULLA NON SI È FATTO, detto per chi lo legge */
export var motivoRifiuto = '';
function testoRifiuto(x: Intoppo): string {
  if (x.tipo === 'calendario') return 'Modifica non annullata. L’evento ' + x.testo + '. Per riaverlo, crealo di nuovo nel calendario.';
  return 'Modifica non annullata. ' + x.testo + ' è cambiata dopo, forse su un altro dispositivo. I tuoi dati sono rimasti uguali.';
}
/* disfa uno o più gesti, dal più nuovo, sullo stato di adesso: o tutto o
   niente */
function disfaCambi(cambi: Cambio[], riga: string | null): boolean {
  motivoRifiuto = '';
  var W = copiaDi(load()) as unknown as Mappa;
  var cal = load().profilo.calendari;
  var tolti = (cal && eMappa(cal.tolti) ? copiaDi(cal.tolti) : {}) as Mappa;
  for (var i = 0; i < cambi.length; i++) {
    var c = cambi[i];
    if (!c || !Array.isArray(c.t)) { motivoRifiuto = 'Questa modifica non si può più annullare.'; return false; }
    for (var j = c.t.length - 1; j >= 0; j--) {
      var tt = c.t[j];
      if (!tt) continue;
      var intoppo = disfaTocco(W, tt, tolti);
      if (intoppo) {
        motivoRifiuto = testoRifiuto(intoppo);
        if (window.LMLog) window.LMLog.add('info', 'dati', 'annulla non fatto', intoppo.tipo + ': ' + intoppo.testo);
        return false;
      }
    }
  }
  var primaRaw: string | null = ultimoScritto;
  if (!primaRaw) { try { primaRaw = localStorage.getItem(STORAGE_KEY); } catch (e) { primaRaw = null; } }
  mettiState(completaDiario(normalizza(W)));
  staTornandoIndietro = true;
  try {
    /* quello che torna vince sulla sua lapide, quello che se ne va ne
       prende una, quello che cambia prende un orologio nuovo: si fonde
       con gli altri dispositivi come ogni altra modifica */
    archivia(primaRaw, load(), 'annullata');
    marcaRitorno(primaRaw, load());
    if (riga) registra('dati', riga, true);
    save();
  } finally { staTornandoIndietro = false; }
  var primaU = leggiOggetto(primaRaw);
  eventoRegistro('undo', Object.assign({ gesti: cambi.length }, cambiDa(primaU ? differenza(primaU, load() as unknown as Mappa) : [], primaU, load() as unknown as Mappa)), riga || 'annullato');
  return true;
}

/* lo stato è cambiato: si tiene COSA è cambiato. `prima` è ciò che c'era
   scritto, `dopo` ciò che c'è adesso. */
export function segnaPunto(prima: Mappa | null, dopo: Stato, gia?: Tocco[] | null) {
  if (!prima) return;
  var tocchi = gia || differenza(prima, dopo as unknown as Mappa);
  if (!tocchi.length) return;   /* niente è cambiato davvero */
  var cambio: Cambio = { v: 2, t: tocchi };
  if (JSON.stringify(cambio).length > PUNTO_MAX_CARATTERI) {
    /* troppo grande per un punto: e i punti di prima non si possono più
       disfare «fin qui» senza disfare anche questo, quindi si scordano */
    scordaPunti();
    return;
  }
  var testo = testoPunto(cambio);
  var ora = Date.now();
  var arr = leggiIndice();
  var id = 'p' + ora.toString(36) + Math.random().toString(36).slice(2, 6);
  try { localStorage.setItem(PUNTO_PRE + id, testo); }
  catch (e) {
    /* spazio finito: si butta il più vecchio e si riprova una volta sola;
       se non basta, niente punti (i dati veri vengono prima) */
    var v = arr.pop();
    if (v) buttaPunto(v.id);
    try { localStorage.setItem(PUNTO_PRE + id, testo); }
    catch (e2) { scordaPunti(); return; }
  }
  /* La finestra parte dal salvataggio precedente, ma non più di cinque
     secondi indietro: senza questo limite il primo punto aveva `da: 0` e si
     prendeva TUTTO il passato — ogni riga del diario, anche di mesi prima,
     sembrava annullabile e annullarla riportava a ieri. */
  arr.unshift({ id: id, da: Math.max(ultimoPuntoFino, ora - 5000), fino: ora, n: testo.length });
  ultimoPuntoFino = ora;
  while (arr.length > PUNTI_MAX) { var vecchio = arr.pop(); if (vecchio) buttaPunto(vecchio.id); }
  potaPunti(arr, TETTO_PUNTI, 1);
  scriviIndice(arr);
}

/* la riga del diario con questo istante appartiene a quale punto?
   `dopo` dice quante cose sono state fatte DOPO su questo dispositivo: se
   è zero, annullare quel punto annulla esattamente quella cosa e
   nient'altro. */
export function puntoDiRitorno(ts: number) {
  var arr = leggiIndice();
  for (var i = 0; i < arr.length; i++) {
    var p = arr[i];
    if (p && ts > p.da && ts <= p.fino + 1500) return { id: p.id, dopo: i };
  }
  return null;
}
export function puntiDiRitorno() {
  return leggiIndice().map(function (p, i) { return { id: p.id, da: p.da, fino: p.fino, dopo: i }; });
}

/* Disfa il gesto di quella riga (e quelli fatti dopo qui). Il registro NON
   torna indietro: se tornasse indietro anche lui il diario mostrerebbe
   cose che non sono più vere. Al suo posto resta una riga che dice che sei
   tornato. */
export function tornaAlPunto(ts: number, etichetta?: string) {
  motivoRifiuto = '';
  var arr = leggiIndice();
  var trovato: PuntoRitorno | null = null;
  var i = -1;
  for (var j = 0; j < arr.length; j++) {
    var q = arr[j];
    if (q && ts > q.da && ts <= q.fino + 1500) { trovato = q; i = j; break; }
  }
  if (!trovato || i < 0) return false;
  /* UN GESTO PUÒ FARE PIÙ SALVATAGGI. «Diventa un'abitudine» ne fa due —
     crea l'abitudine, poi toglie l'attività — e ognuno lascia il suo punto.
     La riga del diario cade sul secondo, e tornare lì toglieva l'attività
     ma lasciava l'abitudine: metà annullamento. I punti nati nello stesso
     istante (meno di 80 ms: lo stesso giro di codice) sono lo stesso gesto, e si torna al primo. */
  while (i + 1 < arr.length) {
    var piuVecchio = arr[i + 1], questo = arr[i];
    if (!piuVecchio || !questo || questo.fino - piuVecchio.fino > 80) break;
    i++; trovato = piuVecchio;
  }
  /* dal più nuovo fino a quello: ognuno è un gesto fatto qui */
  var cambi: Cambio[] = [];
  for (var k = 0; k <= i; k++) {
    var pk = arr[k];
    var c = pk ? leggiPunto(pk.id) : null;
    if (!c) return false;
    cambi.push(c);
  }
  if (!disfaCambi(cambi, 'Annullato: «' + (etichetta || 'una modifica') + '»')) return false;
  /* i punti disfatti non ci sono più */
  for (var x = 0; x <= i; x++) { var vecchioP = arr[x]; if (vecchioP) buttaPunto(vecchioP.id); }
  var resto = arr.slice(i + 1);
  scriviIndice(resto);
  var primo = resto[0];
  ultimoPuntoFino = primo ? primo.fino : 0;
  return true;
}

/* PER I MESSAGGINI «Annulla» E «Rimetti» (app/messaggi.ts): una foto di adesso,
   poi la differenza fra la foto e lo stato dopo il gesto. Annullare
   disfa quella differenza e basta, come un punto. */
export function fotografa(): string { return JSON.stringify(load()); }
export function cambioDa(foto: string): Cambio {
  var prima = leggiOggetto(foto) || {};
  return { v: 2, t: differenza(prima, load() as unknown as Mappa) };
}
export function disfa(c: Cambio, riga?: string): boolean { return disfaCambi([c], riga || null); }

/* --- l'inverso esatto di una cosa fatta ---
   I punti di ritorno esistono solo da quando l'app è aperta: le righe già
   nel diario da prima non ne hanno una, e restavano lì senza modo di
   disfarle. Ma quasi ogni riga del diario È un dato salvato — una spunta,
   un check-in, una review, una nota — e togliere quel dato è un'operazione
   precisa: funziona a qualunque distanza di tempo, non tocca nient'altro e
   quindi non c'è niente da avvertire prima.
   Restano fuori le righe di registro, che raccontano un cambiamento senza
   esserlo: quelle si annullano col punto di ritorno, quando c'è — a meno
   che la riga si porti dietro il suo inverso (`disfa`, vedi registra). */
/* `chiave` arriva da `Object.keys` di un dizionario indicizzato per
   giorno: per il compilatore è una stringa qualunque, e `giorno()` è il
   punto in cui si dichiara che è un giorno. Una riga, non trenta. */
export function marcaRitorno(primaRaw: string | null, st: Stato): void {
  var primaObj = primaRaw ? safeParse(primaRaw) : null;
  if (!primaObj || !eMappa(primaObj)) return;
  var regoleU = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  var ora = adesso();
  var tornate: Record<string, 1> = {};
  Object.keys(regoleU).forEach(function (k) {
    if (regoleU[k] !== 'elenco' || k === 'cancellati' || k === 'registro' || k === 'archivio' || k === 'log') return;
    var era = (primaObj as unknown as Record<string, unknown>)[k], ce = (st as unknown as Record<string, unknown>)[k];
    if (!Array.isArray(ce)) return;
    var cePrima: Record<string, 1> = {};
    if (Array.isArray(era)) era.forEach(function (r: unknown) { cePrima[chiaveRiga(r)] = 1; });
    ce.forEach(function (r: unknown) {
      var c = chiaveRiga(r);
      if (!cePrima[c] && eMappa(r)) { (r as Record<string, unknown>)['aggiornata'] = ora; tornate[k + '|' + c] = 1; }
    });
  });
  /* anche i giorni delle mappe (il diario, i voti) */
  Object.keys(regoleU).forEach(function (k) {
    if (regoleU[k] !== 'mappa') return;
    var era = (primaObj as unknown as Record<string, unknown>)[k], ce = (st as unknown as Record<string, unknown>)[k];
    if (!eMappa(ce)) return;
    Object.keys(ce).forEach(function (g) { if (!eMappa(era) || !(g in era)) tornate[k + '|' + g] = 1; });
  });
  rivivi(st, tornate, ora);
  segnaLapidi(primaRaw, st);
  /* e quello che il ritorno ha cambiato prende il suo orologio: una spunta
     tolta tornando indietro deve restare tolta anche sugli altri */
  segnaOrologi(primaRaw, st);
}

/* le righe tornate prendono una lapide «viva» con la stessa chiave: la
   fusione tiene la più recente, e su tutti i dispositivi vince il ritorno */
export function rivivi(st: Stato, tornate: Record<string, 1>, ora: number): void {
  if (!Array.isArray(st.cancellati)) st.cancellati = [];
  var sepolte: Record<string, 1> = {};
  st.cancellati.forEach(function (t) { if (t && !t.vivo) sepolte[t.k + '|' + t.chiave] = 1; });
  var resta = st.cancellati.filter(function (t) { return !(t && tornate[t.k + '|' + t.chiave]); });
  Object.keys(tornate).forEach(function (id) {
    var i = id.indexOf('|');
    resta.push({ k: id.slice(0, i), chiave: id.slice(i + 1), ts: ora, vivo: true });
  });
  void sepolte;
  st.cancellati = resta;
}
/* PRENDERE DA UNA COPIA (un backup, il cloud) SENZA SOSTITUIRE: quello che
   la copia ha e qui era stato cancellato torna, e torna per tutti */
export function riprendiCopia(obj: unknown): boolean {
  if (!eMappa(obj)) return false;
  var copia = JSON.parse(JSON.stringify(obj)) as Record<string, unknown>;
  var ora = adesso(), tornate: Record<string, 1> = {};
  var regoleU = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  var qui = load() as unknown as Record<string, unknown>;
  /* gli orologi della copia: quello che torna diventa «toccato adesso»,
     così vince sulla cancellazione che l'aveva tolto */
  var oc: Record<string, number> = {};
  Object.keys(regoleU).forEach(function (k) {
    var v = copia[k], h = qui[k];
    if (regoleU[k] === 'elenco' && Array.isArray(v) && k !== 'cancellati' && k !== 'registro' && k !== 'archivio' && k !== 'log') {
      /* SOLO LE RIGHE CHE QUI MANCANO tornano «nuove»: una riga che c'è
         già, magari cambiata dopo la copia, resta com'è adesso — riprendere
         aggiunge, non riporta indietro */
      var ci: Record<string, 1> = {};
      if (Array.isArray(h)) h.forEach(function (r: unknown) { ci[chiaveRiga(r)] = 1; });
      v.forEach(function (r: unknown) {
        if (!eMappa(r)) return;
        var c = chiaveRiga(r);
        tornate[k + '|' + c] = 1;
        if (!ci[c]) r['aggiornata'] = ora;
      });
    } else if (regoleU[k] === 'mappa' && eMappa(v)) {
      Object.keys(v).forEach(function (g) {
        tornate[k + '|' + g] = 1;
        if (!(eMappa(h) && g in h)) oc[k + '/' + pezzoVia(g)] = ora;
      });
    }
  });
  copia['orologi'] = oc;
  copia['cancellati'] = [];
  /* prima le lapidi «vive», poi la copia: al contrario la fusione la
     ritaglierebbe con le lapidi vecchie prima che il ritorno conti */
  var s = load();
  rivivi(s, tornate, ora);
  mettiSenzaLapidi(senzaLapidi + 1); save(); mettiSenzaLapidi(senzaLapidi - 1);
  hydrate(copia, false);
  return true;
}

export function annullaRecord(tipo: string, chiaveGrezza: string) {
  motivoRifiuto = '';
  var chiave = giorno(chiaveGrezza);
  var s = load();
  /* la riga «Annullato…» dice anche QUANDO, se non è oggi: annullare la
     review di una sera di tre settimane fa e leggere solo «Annullata la
     review della sera» non dice quale */
  function quando(k: Giorno) { return k === todayKey() ? '' : ' del ' + fmtShort(k); }
  if (tipo === 'azione') {
    var a = s.azioni.find(function (x) { return x.id === chiave; });
    if (!a || !a.done) return false;
    completaAzione(chiave);   /* toglie spunta, XP del giorno giusto e passo del progetto */
    return true;
  }
  if (tipo === 'checkin') {
    var i = s.checkins.findIndex(function (c) {
      return String(c.ts || parseKey(c.data).getTime()) === String(chiave);
    });
    if (i < 0) return false;
    var c = presa(s.checkins.splice(i, 1)[0]);
    togliXp(XP_EVENTI.checkin, c.data);
    registra('dati', 'Annullato un check-in' + quando(c.data), true);
    save();
    return true;
  }
  if (tipo === 'mattina') {
    if (!s.pianoMattina[chiave]) return false;
    delete s.pianoMattina[chiave];
    togliXp(XP_EVENTI.pianoMattina, chiave);
    registra('dati', 'Annullato Piano del giorno' + quando(chiave), true);
    save();
    return true;
  }
  if (tipo === 'sera') {
    if (!s.reviewSera[chiave]) return false;
    delete s.reviewSera[chiave];
    togliXp(XP_EVENTI.reviewSera, chiave);
    registra('dati', 'Annullata Fine giornata' + quando(chiave), true);
    save();
    return true;
  }
  if (tipo === 'settimana') {
    var r = s.reviewSettimana[chiave];
    if (!r) return false;
    delete s.reviewSettimana[chiave];
    /* gli XP erano finiti sul giorno in cui l'hai compilata, non sul lunedì */
    togliXp(XP_EVENTI.reviewSettimana, r.ts ? dayKey(new Date(r.ts)) : chiave);
    registra('dati', 'Annullato il Bilancio della settimana del ' + fmtShort(chiave), true);
    save();
    return true;
  }
  if (tipo === 'abitudine') {
    var pz = String(chiave).split('|');
    var quale = pz[0] || '', quandoK = pz[1] || '';
    var h = s.abitudini.find(function (x) { return x.id === quale; });
    if (!h || !quandoK) return false;
    var vuole = pz[2] === '1';
    if (!!h.fatti[quandoK] === vuole) return false;  /* già come deve stare */
    completaAbitudine(quale, giorno(quandoK));       /* interruttore: XP e registro compresi */
    return true;
  }
  if (tipo === 'cattura') {
    var j = s.inbox.findIndex(function (x) { return x.id === chiave; });
    if (j < 0) return false;
    var el = presa(s.inbox.splice(j, 1)[0]);
    togliXp(XP_EVENTI.cattura, dayKey(new Date(el.creata)));
    registra('dati', 'Annullata la nota «' + el.testo + '»', true);
    save();
    return true;
  }
  return false;
}
