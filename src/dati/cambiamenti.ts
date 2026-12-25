/* CHE COSA È CAMBIATO fra due stati, per il registro tecnico e per gli avvisi. */
import type { Cambio as CambioReg } from '../registro/rapporto';
import type { Tocco } from './annulla';
import { chiaveRiga, eMappa, haOrologio, momentoRiga, pezzoVia } from './fusione';
import type { Mappa } from './fusione';

/* LE COSE CHE UNA FUSIONE HA TOLTO, E PERCHÉ (dicembre 2026).
   Una versione di prima confrontava solo i conti — `ricchezza` prima e
   dopo la fusione — e gridava «dopo la fusione ci sono MENO elementi di
   prima» ogni volta che sul telefono si toglieva qualcosa: 127 → 126 →
   125… in un minuto, mentre succedeva esattamente quello che doveva
   succedere. Un allarme che suona sempre non lo ascolta più nessuno, e il
   giorno della perdita vera sarebbe passato uguale.
   Adesso si guarda COSA manca, riga per riga (le stesse cose che conta
   `ricchezza`), e se ha una ragione scritta nei dati: una lapide
   (`cancellati`) per le righe, un orologio sulla chiave o su un ramo sopra
   per i dizionari, o l'ultimo «Azzera tutto» per le righe più vecchie.
   Quello che manca con la sua ragione è stato tolto altrove; quello che
   manca senza è una perdita vera. */
var ELENCHI_CONTATI = ['azioni', 'checkins', 'inbox', 'esperimenti', 'lezioni'];
var MAPPE_CONTATE = ['valutazioni', 'reviewSera', 'reviewSettimana'];
interface Impronta { righe: Record<string, Record<string, number>>; chiavi: Record<string, string[]>; titoli: Record<string, string> }
interface Persa { k: string; id: string; tit: string; perche: 'lapide' | 'orologio' | 'azzera' | 'inspiegata' }
export function improntaContata(st: unknown): Impronta {
  var out: Impronta = { righe: {}, chiavi: {}, titoli: {} };
  if (!eMappa(st)) return out;
  ELENCHI_CONTATI.forEach(function (k) {
    var l = st[k], m: Record<string, number> = {};
    if (Array.isArray(l)) l.forEach(function (r: unknown) { var ch = chiaveRiga(r); m[ch] = momentoRiga(r, 0); out.titoli[k + '|' + ch] = titoloDi(r); });
    out.righe[k] = m;
  });
  MAPPE_CONTATE.forEach(function (k) { var v = st[k]; out.chiavi[k] = eMappa(v) ? Object.keys(v) : []; });
  return out;
}
/* `elenco`: QUALI, con il perché (vedi `Persa`): per il registro */
export function perditeDa(prima: Impronta, dopoG: unknown): { tolte: number; spiegate: number; ignote: number; dove: Record<string, number>; elenco: Persa[] } {
  var esito = { tolte: 0, spiegate: 0, ignote: 0, dove: {} as Record<string, number>, elenco: [] as Persa[] };
  if (!eMappa(dopoG)) return esito;
  var dopo = dopoG;
  var lapidi: Record<string, 1> = {};
  var c = dopo['cancellati'];
  if (Array.isArray(c)) c.forEach(function (l: unknown) { if (eMappa(l) && !l['vivo']) lapidi[String(l['k']) + '|' + String(l['chiave'])] = 1; });
  var taglio = Number(dopo['azzerato']) || 0;
  var oro = (eMappa(dopo['orologi']) ? dopo['orologi'] : {}) as Record<string, number>;
  var conta = function (k: string, perche: Persa['perche'], ch: string, tit: string) {
    esito.tolte++;
    if (perche !== 'inspiegata') esito.spiegate++;
    else { esito.ignote++; esito.dove[k] = (esito.dove[k] || 0) + 1; }
    if (esito.elenco.length < 60) esito.elenco.push({ k: k, id: ch.charAt(0) === 'i' ? ch.slice(1) : ch, tit: tit, perche: perche });
  };
  ELENCHI_CONTATI.forEach(function (k) {
    var restano: Record<string, 1> = {};
    var l = dopo[k];
    if (Array.isArray(l)) l.forEach(function (r: unknown) { restano[chiaveRiga(r)] = 1; });
    var m = prima.righe[k] || {};
    Object.keys(m).forEach(function (ch) {
      if (restano[ch]) return;
      conta(k, lapidi[k + '|' + ch] ? 'lapide' : (taglio > 0 && (m[ch] || 0) < taglio) ? 'azzera' : 'inspiegata', ch, prima.titoli[k + '|' + ch] || '');
    });
  });
  MAPPE_CONTATE.forEach(function (k) {
    var v = dopo[k], ora = eMappa(v) ? v : {};
    (prima.chiavi[k] || []).forEach(function (g) {
      if (Object.prototype.hasOwnProperty.call(ora, g)) return;
      conta(k, haOrologio(oro, k + '/' + pezzoVia(g)) ? 'orologio' : (taglio > 0 ? 'azzera' : 'inspiegata'), g, g);
    });
  });
  return esito;
}
export function perdite(prima: unknown, dopo: unknown) { return perditeDa(improntaContata(prima), dopo); }

/* ---------- COSA È CAMBIATO, per il registro (dicembre 2026) ----------
   Le fusioni e i salvataggi scrivono nel registro QUALI righe sono nate,
   tolte o cambiate, con l'id, il titolo e i campi (com'era → com'è,
   tagliati): è la cosa che serve di più per capire un guasto raccontato a
   parole («la riunione di martedì è sparita»). Si parte dalla stessa
   differenza dell'annulla (`differenza`), che c'è già. */
export function titoloDi(r: unknown): string {
  if (!eMappa(r)) return '';
  var t = r['testo'] || r['titolo'] || r['nome'] || r['vittoria'] || r['data'] || '';
  return String(t).slice(0, 80);
}
function valoreCorto(v: unknown, manca?: 1): string {
  if (manca || v === undefined) return '∅';
  var x = typeof v === 'string' ? v : JSON.stringify(v);
  return x.length > 80 ? x.slice(0, 80) + '…' : x;
}
var CAMBI_MAX = 60;
export function cambiDa(tocchi: Tocco[], prima: Mappa | null, dopo: Mappa | null): { cambi: CambioReg[]; ncambi: number } {
  var indici: Record<string, Record<string, unknown>> = {};
  var riga = function (st: Mappa | null, k: string, r: string): unknown {
    if (!st) return undefined;
    var ik = (st === prima ? 'p|' : 'd|') + k;
    var ix = indici[ik];
    if (!ix) {
      var nuovo: Record<string, unknown> = {};
      var l = st[k];
      if (Array.isArray(l)) l.forEach(function (x: unknown) { nuovo[chiaveRiga(x)] = x; });
      indici[ik] = ix = nuovo;
    }
    return ix[r];
  };
  var cambi: CambioReg[] = [];
  tocchi.forEach(function (t) {
    if (cambi.length >= CAMBI_MAX) return;
    var id = t.r === undefined ? undefined : (t.r.charAt(0) === 'i' ? t.r.slice(1) : t.r);
    if (t.r !== undefined && !t.p.length) {
      var op: CambioReg['op'] = t.nd ? '-' : t.na ? '+' : '~';
      var nr: CambioReg = { op: op, k: t.k, tit: titoloDi(t.nd ? t.a : t.d) };
      if (id !== undefined) nr.id = id;
      cambi.push(nr);
      return;
    }
    var tit = t.r !== undefined ? titoloDi(riga(dopo, t.k, t.r) || riga(prima, t.k, t.r)) : undefined;
    var c: CambioReg = { op: '~', k: t.k, campo: t.p.join('.'), da: valoreCorto(t.a, t.na), a: valoreCorto(t.d, t.nd) };
    if (id !== undefined) c.id = id;
    if (tit) c.tit = tit;
    cambi.push(c);
  });
  return { cambi: cambi, ncambi: tocchi.length };
}
export function eventoRegistro(tipo: string, campi: Record<string, unknown>, msg?: string, liv?: 'info' | 'avviso' | 'errore'): void {
  try { if (window.LMLog && window.LMLog.evento) window.LMLog.evento(tipo, campi, msg, liv); } catch (e) { /* niente */ }
}
