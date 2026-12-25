/* IL TIMER e i minuti registrati. */
import type { Giorno, Sessione, Stato, Timer } from '../tipi/stato';
import { datiCopia, mie, safeParse } from './backup';
import { dayKey, todayKey } from './date';
import { registra } from './diario';
import { eMappa } from './fusione';
import { load, save } from './stato';

/* ---------- IL TIMER, che sta nei dati ----------
   Tutto quello che serve per sapere a che punto è sta qui dentro, e sono
   istanti assoluti: qualunque dispositivo, in qualunque momento, ricava lo
   stesso numero senza aver visto partire niente. Il conto alla rovescia non
   si salva mai, perché un numero di minuti salvato invecchia. */
/* Il timer «senza fine» ha `fine` a zero: è il modo di dire che un traguardo
   non c'è. Qui `!t.fine` lo scambiava per un timer rotto e lo buttava via,
   quindi partiva, si salvava, e l'app non lo vedeva mai — premevi e non
   succedeva niente. Da qui in giù «vivo» e «ha una fine» sono due domande
   diverse. */
var SENZA_FINE_MAX = 12 * 3600000;
export function timerVivo() {
  var t = load().timer;
  if (!t || !t.inizio) return null;
  if (!t.fine) {
    /* Anche uno che conta in avanti a un certo punto è di ieri. Dodici ore
       perché non è una sessione: è un telefono chiuso mentre girava. Sotto
       non si taglia niente — una mattina intera di studio è una cosa vera e
       non va cancellata a metà. */
    return Date.now() - t.inizio > SENZA_FINE_MAX ? null : t;
  }
  /* un timer finito da più di sei ore è roba di ieri che nessuno ha chiuso:
     non deve riapparire addosso a chi apre l'app la mattina dopo */
  if (t.fermoDa) return Date.now() - t.fermoDa > SENZA_FINE_MAX ? null : t;
  if (Date.now() - (t.inPausa ? (t.pausaFine || t.fine) : t.fine) > 6 * 3600000) return null;
  return t;
}

/* NESSUNA SESSIONE SI PERDE (23 dicembre 2026). Un timer «di ieri» non deve
   riapparire, ed è giusto; ma i suoi minuti non li scriveva nessuno: finiva
   con l'app chiusa, si riapriva la mattina dopo, `timerVivo` diceva «non
   c'è» e il timer dopo ci scriveva sopra. Quanto è durato si sa quasi
   sempre: la durata di un conto alla rovescia, o i minuti prima della
   pausa. Per il «senza fine» no, e allora non si inventa: resta una riga da
   confermare.
   `null`: non c'è niente da scrivere (sotto il minuto, o il blocco del
   pomodoro in pausa, che la sua riga ce l'ha già). */
function sessioneDaTimer(t: Timer | null | undefined): Sessione | null {
  if (!t || !t.inizio || t.inPausa) return null;
  var minuti = 0, daConfermare = false;
  if (t.fine) minuti = Math.round((t.durata * 60000 - (t.fermoDa ? Math.max(0, t.fine - t.fermoDa) : 0)) / 60000);
  else if (t.fermoDa) minuti = Math.round((t.fermoDa - t.inizio) / 60000);
  else daConfermare = true;
  if (minuti < 1 && !daConfermare) return null;
  var s = load();
  var a = t.azioneId ? s.azioni.find(function (x) { return x.id === t.azioneId; }) : null;
  var h = t.azioneId && !a ? s.abitudini.find(function (x) { return x.id === t.azioneId; }) : null;
  /* l'ora della riga è quella in cui il timer è PARTITO, non adesso: se un
     altro dispositivo l'aveva fermato a mano, la sua riga (stesso id) sa i
     minuti veri ed è più recente, quindi vince lei nella fusione */
  var r: Sessione = { id: 'ses-' + t.inizio, giorno: dayKey(new Date(t.inizio)), areaId: t.areaId || (a ? a.areaId : (h ? h.areaId : null)),
    azioneId: t.azioneId, testo: (a && a.testo) || (h && h.testo) || t.testo || '', tipo: t.tipo, inizio: t.inizio,
    minuti: minuti, creata: t.inizio, aggiornata: t.inizio };
  if (daConfermare) r.daConfermare = true;
  return r;
}
/* c'è già, o l'hai tolta tu */
function sessioneNota(id: string): boolean {
  var s = load();
  return (s.sessioni || []).some(function (x) { return x.id === id; }) ||
    (s.cancellati || []).some(function (x) { return x.k === 'sessioni' && x.chiave === 'i' + id && !x.vivo; });
}
function aggiungiSessione(r: Sessione, detto: string): boolean {
  var s = load();
  if (sessioneNota(r.id)) return false;
  if (!s.sessioni) s.sessioni = [];
  s.sessioni.push(r);
  registra('focus', detto + (r.daConfermare ? 'minuti da confermare' : r.minuti + ' min'), true);
  return true;
}
/* Il timer che nessuno ha chiuso: si scrive quello che ha fatto, e si toglie.
   All'apertura, tornando sull'app, dopo una fusione, e prima di farne
   partire un altro. */
export function chiudiTimerScaduto(): boolean {
  var s = load();
  if (!s.timer || timerVivo()) return false;
  var r = sessioneDaTimer(s.timer);
  var scritta = r ? aggiungiSessione(r, 'Timer finito con l’app chiusa: ') : false;
  s.timer = null;
  save();
  if (window.LMLog) window.LMLog.add('info', 'timer', 'timer finito con l’app chiusa: ' + (scritta ? 'sessione scritta' : 'niente da scrivere'), r ? r.id + ' · ' + r.minuti + ' min' : '');
  return scritta;
}
/* LE SESSIONI RIMASTE NELLE COPIE. Prima di questa correzione un timer mai
   chiuso restava scritto nello stato finché non ne partiva un altro: una
   copia di sicurezza presa nel mezzo ce l'ha ancora dentro. Qui si trovano,
   e chi guarda decide quali rimettere. Non si propone quello che c'è già,
   che hai tolto, o che si accavalla con una sessione della stessa cosa (la
   pausa sposta l'ora d'inizio, e quindi l'id). */
export function sessioniNelleCopie(altre?: unknown[]): Sessione[] {
  var s = load(), viste: Record<string, 1> = {}, out: Sessione[] = [];
  var proponi = function (r: Sessione | null) {
    if (!r || !r.id || viste[r.id] || sessioneNota(r.id)) return;
    var fine = r.inizio + Math.max(r.minuti, 1) * 60000;
    if ((s.sessioni || []).concat(out).some(function (x) { return (x.azioneId || '') === (r.azioneId || '') && (!!x.azioneId || x.testo === r.testo) && x.inizio < fine + 3600000 && r.inizio < x.inizio + Math.max(x.minuti, 1) * 60000; })) return;
    viste[r.id] = 1; out.push(r);
  };
  var guarda = function (st: unknown) {
    if (!eMappa(st)) return;
    var c = st as unknown as Partial<Stato>;
    if (Array.isArray(c.sessioni)) c.sessioni.forEach(proponi);
    var t = c.timer;
    if (!t || !t.inizio || (s.timer && s.timer.inizio === t.inizio)) return;
    /* in quella copia poteva stare ancora andando: conta solo se da allora è finito */
    if (t.fine && !t.fermoDa && t.fine > Date.now()) return;
    proponi(sessioneDaTimer(t));
  };
  mie().forEach(function (b) { guarda(safeParse(datiCopia(b))); });
  (altre || []).forEach(guarda);
  return out.sort(function (a, b) { return b.inizio - a.inizio; });
}
export function riprendiSessione(r: Sessione): boolean {
  if (!aggiungiSessione(Object.assign({}, r), 'Sessione ripristinata da un backup: ')) return false;
  save();
  return true;
}
/* i giorni in cui c'è del tempo scritto, dal più recente: le righe, e i
   totali per area della prima versione */
export function giorniConTempo(): Giorno[] {
  var s = load(), g: Record<string, 1> = {};
  (s.sessioni || []).forEach(function (x) { g[x.giorno] = 1; });
  Object.keys(s.minuti || {}).forEach(function (k) { var m = s.minuti[k] || {}; if (Object.keys(m).some(function (a) { return (m[a] || 0) > 0; })) g[k] = 1; });
  return Object.keys(g).sort().reverse() as Giorno[];
}
export function minutiDiPrima(k: Giorno): Record<string, number> { return load().minuti[k] || {}; }
export function avviaTimerDati(patch: Timer) {
  chiudiTimerScaduto();
  var s = load();
  s.timer = patch;
  save();
  return s.timer;
}
export function fermaTimerDati() {
  var s = load();
  s.timer = null;
  save();
}
export function aggiornaTimerDati(patch: Partial<Timer>) {
  var s = load();
  if (!s.timer) return null;
  var mio = s.timer as unknown as Record<string, unknown>;
  var toppa = patch as unknown as Record<string, unknown>;
  for (var k in toppa) if (Object.prototype.hasOwnProperty.call(toppa, k)) mio[k] = toppa[k];
  save();
  return s.timer;
}

/* I MINUTI DI UN GIORNO: quelli di prima (scritti nella mappa) più le
   sessioni del timer, che sono righe e si sommano qui */
export function minutiDi(k: Giorno): Record<string, number> {
  var s = load();
  var out: Record<string, number> = {};
  var vecchi = s.minuti[k] || {};
  Object.keys(vecchi).forEach(function (a) { out[a] = (out[a] || 0) + (vecchi[a] || 0); });
  (s.sessioni || []).forEach(function (x) {
    if (x.giorno !== k || !x.areaId) return;
    out[x.areaId] = (out[x.areaId] || 0) + (x.minuti || 0);
  });
  return out;
}
/* registra un pezzo di tempo del timer. Torna false se c'era già: due
   dispositivi che chiudono lo stesso blocco scrivono una riga sola */
export function registraSessione(d: { id: string; areaId: string | null; azioneId: string | null; testo: string; tipo: Sessione['tipo']; inizio: number; minuti: number }): boolean {
  var s = load();
  if (!s.sessioni) s.sessioni = [];
  if (d.minuti < 1) return false;
  if (s.sessioni.some(function (x) { return x.id === d.id; })) return false;
  var ora = Date.now();
  s.sessioni.push({ id: d.id, giorno: dayKey(new Date(d.inizio)), areaId: d.areaId, azioneId: d.azioneId,
    testo: d.testo, tipo: d.tipo, inizio: d.inizio, minuti: Math.round(d.minuti), creata: ora, aggiornata: ora });
  var ar = d.areaId ? s.aree.find(function (x) { return x.id === d.areaId; }) : null;
  registra('focus', 'Timer: ' + Math.round(d.minuti) + ' min' + (ar ? ' su ' + ar.nome : ''), true);
  save();
  return true;
}
/* correggere dopo: i minuti giusti, o l'area giusta */
export function modificaSessione(id: string, patch: { minuti?: number; areaId?: string | null }) {
  var s = load();
  var x = (s.sessioni || []).find(function (q) { return q.id === id; });
  if (!x) return null;
  if (patch.minuti != null) { x.minuti = Math.max(0, Math.round(patch.minuti)); if (x.minuti > 0) delete x.daConfermare; }
  if (patch.areaId !== undefined) x.areaId = patch.areaId;
  x.aggiornata = Date.now();
  registra('focus', 'Modificata una sessione: ' + x.minuti + ' min', false);
  save();
  return x;
}
export function togliSessione(id: string) {
  var s = load();
  var prima = (s.sessioni || []).length;
  s.sessioni = (s.sessioni || []).filter(function (q) { return q.id !== id; });
  if (s.sessioni.length !== prima) { registra('focus', 'Eliminata una sessione', false); save(); }
}
export function sessioniDi(k: Giorno): Sessione[] {
  return (load().sessioni || []).filter(function (x) { return x.giorno === k; })
    .sort(function (a, b) { return a.inizio - b.inizio; });
}
export function registraMinuti(areaId: string, minuti: number, quando?: Giorno) {
  var s = load();
  var k = quando || todayKey();
  var delGiorno = s.minuti[k] || (s.minuti[k] = {});
  delGiorno[areaId] = (delGiorno[areaId] || 0) + minuti;
  var ar = s.aree.find(function (x) { return x.id === areaId; });
  registra('focus', 'Timer: ' + minuti + ' min su ' + (ar ? ar.nome : areaId), true);
  save();
}
