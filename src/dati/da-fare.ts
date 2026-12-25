/* DA FARE: le attività senza data, i progetti con i passi, l'importanza. */
import { presa } from '../tipi/presa';
import type { Attivita, Azione, Giorno, GiornoSettimana, Ora } from '../tipi/stato';
import { aggiungiAbitudine } from './abitudini';
import { perche2 } from './archivio';
import { aggiungiAzione, azioniDelGiorno, serveMit, spostaAzione } from './attivita';
import { addDays, daysBetween, fmtShort, todayKey } from './date';
import { registra } from './diario';
import { load, save, uid } from './stato';

/* ---------- backlog (attività "da fare", senza data) ---------- */

export function aggiungiBacklog(testo: string, areaId: string | null, interna?: boolean) {
  var s = load();
  var b = { id: uid(), testo: testo, areaId: areaId || 'altro', creata: Date.now() };
  s.backlog.push(b);
  if (!interna) registra('backlog', 'Aggiunta a «Da fare»: «' + testo + '»', false);
  save();
  return b;
}
export function modificaBacklog(id: string, testo: string) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === id; });
  if (!b) return; b.testo = testo; registra('backlog', 'Rinominata un’attività → «' + testo + '»', false); save();
}
export function cambiaAreaBacklog(id: string, areaId: string) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === id; });
  if (!b) return; b.areaId = areaId;
  var ar = s.aree.find(function (x) { return x.id === areaId; });
  registra('backlog', 'Cambiata area di «' + b.testo + '» → ' + (ar ? ar.nome : areaId), false); save();
}
export function cambiaProgettoBacklog(id: string, progetto: string | null) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === id; });
  if (!b) return; b.progetto = progetto; save();
}
export function rimuoviBacklog(id: string) {
  var s = load();
  var i = s.backlog.findIndex(function (x) { return x.id === id; });
  if (i >= 0) { registra('backlog', 'Eliminata l’attività «' + presa(s.backlog[i]).testo + '»', true); s.backlog.splice(i, 1); save(); }
}
/* porta un elemento del backlog tra le azioni di oggi (senza XP: è solo
   spostamento). mit true se oggi non c'è ancora nessuna azione. */
/* Porta una cosa da fare in un giorno: oggi (default) o un giorno futuro,
   così si può distribuire il lavoro sulla settimana invece di ammucchiarlo
   tutto su oggi. */
export function backlogInOggi(id: string, giorno?: Giorno) {
  var s = load();
  var i = s.backlog.findIndex(function (x) { return x.id === id; });
  if (i < 0) return null;
  var k = giorno || todayKey();
  perche2('backlog', id, 'in-oggi');
  var b = presa(s.backlog.splice(i, 1)[0]);
  var a: Azione = aggiungiAzione(b.testo, b.areaId, { data: k, mit: serveMit(k), interna: true });
  if (b.progetto) a.progetto = b.progetto;
  registra('azione', k === todayKey()
    ? 'Spostata in Oggi: «' + b.testo + '»'
    : 'Pianificata per il ' + fmtShort(k) + ': «' + b.testo + '»', true);
  save();
  return a;
}
/* ---------- progetti: un'attività "da fare" con passi ordinati ---------- */

export function aggiungiPasso(bid: string, testo: string) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b) return;
  if (!Array.isArray(b.steps)) b.steps = [];
  var passi = b.steps;
  passi.push({ id: uid(), testo: testo, done: false });
  registra('backlog', 'Aggiunto un passo a «' + b.testo + '»: ' + testo, false);
  save();
}
export function rimuoviPasso(bid: string, sid: string) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b || !b.steps) return;
  var st = b.steps.find(function (x) { return x.id === sid; });
  b.steps = b.steps.filter(function (x) { return x.id !== sid; });
  registra('backlog', 'Eliminato un passo di «' + b.testo + '»' + (st ? ': ' + st.testo : ''), false);
  save();
}
/* Torna `true` se il passo è stato SPUNTATO, `false` se la spunta è stata
   tolta, `null` se quel passo non c'è (cancellato, o arrivata la fusione da
   un altro dispositivo mentre la scheda era aperta).
   Prima non tornava niente, e la scheda ci passava sopra il risultato a
   `feedbackSpunta(ev, xp, …)` — che con `undefined` non fa niente: nessuna
   conferma, nessuno scoppio, nessun toast. Spuntare un passo di un progetto
   è sempre stato l'unico gesto di questo tipo senza risposta. I punti non
   ce li ha e non deve averceli (li dà l'azione che nasce dal passo): quello
   che mancava è il «fatto». */
export function togglePasso(bid: string, sid: string): boolean | null {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  var st = b && b.steps && b.steps.find(function (x) { return x.id === sid; });
  if (!st || !b) return null;
  st.done = !st.done;
  var suoT = b, passiT = b.steps || [];
  registra('backlog', (st.done ? 'Completato un passo' : 'Di nuovo da fare un passo') + ' di «' + suoT.testo + '»: ' + st.testo, false);
  /* progetto completato a mano: lo rimuove dalle cose da fare */
  if (passiT.length && passiT.every(function (x) { return x.done; })) {
    registra('backlog', 'Progetto completato: «' + suoT.testo + '»', true);
    perche2('backlog', suoT.id, 'completata');
    s.backlog = s.backlog.filter(function (x) { return x.id !== suoT.id; });
  }
  save();
  return st.done;
}
export function avanzamentoProgetto(b: Attivita) {
  var tot = (b.steps || []).length;
  var fatti = (b.steps || []).filter(function (x) { return x.done; }).length;
  return { fatti: fatti, tot: tot, pct: tot ? Math.round(fatti / tot * 100) : 0 };
}
/* porta in Oggi il prossimo passo non fatto e non già in lista oggi */
export function prossimoPassoInOggi(bid: string, giorno?: Giorno) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b || !b.steps) return null;
  var k = giorno || todayKey();
  var gia: Record<string, boolean> = {};
  azioniDelGiorno(k).forEach(function (a) { if (!a.done && a.passoDi && a.passoDi.b === bid) gia[a.passoDi.s] = true; });
  var st = b.steps.find(function (x) { return !x.done && !gia[x.id]; });
  if (!st) return null;
  var az = aggiungiAzione(st.testo, b.areaId, { data: k, mit: serveMit(k), passoDi: { b: bid, s: st.id }, interna: true });
  registra('azione', (k === todayKey() ? 'Aggiunto a Oggi' : 'Pianificato per il ' + fmtShort(k)) + ' il passo di «' + b.testo + '»: ' + st.testo, true);
  save();
  return az;
}

/* Distribuisci i passi ancora aperti UNO PER GIORNO a partire da un giorno.
   Un progetto non sta in una sola giornata: così si spalma da solo.
   `ogniQuanti` = 1 tutti i giorni, 7 una volta a settimana, ecc. */
export function distribuisciPassi(bid: string, daGiorno: Giorno, ogniQuanti: number) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b || !b.steps || !b.steps.length) return 0;
  var passo = Math.max(1, ogniQuanti || 1);
  var k = daGiorno || todayKey();
  /* i passi già in agenda non si duplicano */
  var giaFuori: Record<string, boolean> = {};
  s.azioni.forEach(function (a) { if (!a.done && a.passoDi && a.passoDi.b === bid) giaFuori[a.passoDi.s] = true; });
  var daFare = b.steps.filter(function (st) { return !st.done && !giaFuori[st.id]; });
  if (!daFare.length) return 0;
  var suo = b;
  daFare.forEach(function (st, i) {
    var quando = addDays(k, i * passo);
    aggiungiAzione(st.testo, suo.areaId, { data: quando, mit: serveMit(quando), passoDi: { b: bid, s: st.id }, interna: true });
  });
  registra('backlog', daFare.length + ' passi di «' + suo.testo + '» distribuiti da ' + fmtShort(k) +
    (passo === 1 ? ', uno al giorno' : ', uno ogni ' + passo + ' giorni'), true);
  save();
  return daFare.length;
}

/* Trasforma una cosa da fare (o un progetto) in ABITUDINE ricorrente: per gli
   obiettivi che non si chiudono in un giorno ma si costruiscono ripetendo. */
export function backlogInAbitudine(bid: string, giorni: GiornoSettimana[], opts?: { ora?: Ora | null; durata?: number | null }) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b) return null;
  var h = aggiungiAbitudine(b.testo, b.areaId, giorni && giorni.length ? giorni : [1, 2, 3, 4, 5, 6, 0], opts || {});
  if (!opts || (opts as { mantieni?: boolean }).mantieni !== true) {
    s = load();
    perche2('backlog', bid, 'abitudine');
    s.backlog = s.backlog.filter(function (x) { return x.id !== bid; });
  }
  registra('abitudine', '«' + b.testo + '» è diventata un’abitudine', true);
  save();
  return h;
}

/* Mette UN passo specifico in un giorno (o lo sposta se già in agenda) */
export function pianificaPasso(bid: string, sid: string, giorno: Giorno) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === bid; });
  if (!b || !b.steps) return null;
  var st = b.steps.find(function (x) { return x.id === sid; });
  if (!st) return null;
  var k = giorno || todayKey();
  var gia = s.azioni.find(function (a) { return !a.done && a.passoDi && a.passoDi.b === bid && a.passoDi.s === sid; });
  if (gia) return spostaAzione(gia.id, k) || gia;
  var az = aggiungiAzione(st.testo, b.areaId, { data: k, mit: serveMit(k), passoDi: { b: bid, s: sid }, interna: true });
  registra('backlog', 'Passo «' + st.testo + '» di «' + b.testo + '» pianificato il ' + fmtShort(k), true);
  save();
  return az;
}

export function backlogPerArea() {
  var s = load();
  var perArea: Record<string, Attivita[]> = {};
  s.backlog.forEach(function (b) { (perArea[b.areaId] = perArea[b.areaId] || []).push(b); });
  var out = s.aree.filter(function (a) { return s.areeAttive.indexOf(a.id) >= 0; }).map(function (a) {
    return { area: a, items: perArea[a.id] || [] };
  });
  /* elementi in aree non più attive: raccolti sotto "Altro" per non perderli */
  var idsAttive = out.map(function (o) { return o.area.id; });
  var orfani = s.backlog.filter(function (b) { return idsAttive.indexOf(b.areaId) < 0; });
  if (orfani.length) {
    var altro = out.find(function (o) { return o.area.id === 'altro'; });
    if (altro) altro.items = altro.items.concat(orfani);
  }
  return out;
}

/* ---------- importanza delle cose da fare ----------
   Una lista dove tutto pesa uguale non è una lista: è un muro. E con
   poca coscienziosità + ADHD il muro non si scala, si evita — la
   letteratura sul delay discounting (Sonuga-Barke 2003; Barkley 1997)
   dice che il valore soggettivo di un compito crolla con la distanza
   temporale, quindi ciò che è vicino DEVE sembrare vicino.

   L'importanza non la inventiamo: la ricaviamo dai segnali che
   l'utente ha già dato — una scadenza, un giorno scelto in agenda, un
   progetto già iniziato (effetto Zeigarnik: le cose aperte premono),
   o una spilla messa a mano. Chi non ha dato nessun segnale finisce
   in mezzo, e chi è fermo da settimane scende, senza sparire. */

var FERMA_GIORNI = 21;   // oltre questo, senza segnali, è roba parcheggiata

export function appuntaBacklog(id: string, valore?: boolean) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === id; });
  if (!b) return;
  var v = valore === undefined ? !b.pin : !!valore;
  if (v) b.pin = true; else delete b.pin;
  registra('backlog', (v ? 'Fissata in alto' : 'Non più fissata in alto') + ': «' + b.testo + '»', false);
  save();
}

/* Ritorna { peso, fascia, motivo, da }:
     fascia 'ora'      → chiede attenzione adesso (in cima, poche)
     fascia 'poi'      → il corpo della lista
     fascia 'parcheggio' → ferma da un po', nessun segnale
   `motivo` è la ragione in chiaro, da mostrare: un ordine che non si
   spiega sembra arbitrario e si smette di fidarsi. `da` dice da quale
   segnale viene, così l'interfaccia non ripete un'informazione che sta
   già mostrando da un'altra parte. */
export function importanzaBacklog(b: Attivita, oggi: Giorno) {
  var k = oggi || todayKey();
  var peso = 0, motivo = '', fascia = 'poi', da = '';

  if (b.scadenza) {
    var g = daysBetween(k, b.scadenza);
    da = 'scadenza';
    if (g < 0) { peso += 1000 - g; motivo = 'era per ' + fmtShort(b.scadenza); fascia = 'ora'; }
    else if (g === 0) { peso += 900; motivo = 'scade oggi'; fascia = 'ora'; }
    else if (g <= 3) { peso += 800 - g * 10; motivo = 'scade tra ' + g + (g === 1 ? ' giorno' : ' giorni'); fascia = 'ora'; }
    else if (g <= 14) { peso += 400 - g; motivo = 'entro ' + fmtShort(b.scadenza); }
    else { peso += 120; da = ''; }
  }

  /* già messa in un giorno: la decisione è presa, va rispettata */
  var inAg = azioniDiBacklog(b, k);
  if (inAg.length) {
    var gg = daysBetween(k, presa(inAg[0]).data);
    if (gg <= 0) { peso += 700; if (!motivo) { motivo = 'pianificata per oggi'; da = 'agenda'; } fascia = 'ora'; }
    else if (gg === 1) { peso += 500; if (!motivo) { motivo = 'pianificata per domani'; da = 'agenda'; } if (fascia !== 'ora') fascia = 'ora'; }
    else { peso += 300 - gg; if (!motivo) { motivo = 'pianificata tra ' + gg + ' giorni'; da = 'agenda'; } }
  }

  if (b.pin) { peso += 650; if (!motivo) { motivo = 'appuntata'; da = 'pin'; } fascia = 'ora'; }

  /* progetto già cominciato: lasciarlo a metà costa più che finirlo */
  if (b.steps && b.steps.length) {
    var av = avanzamentoProgetto(b);
    if (av.fatti && av.fatti < av.tot) {
      peso += 260 + Math.round(av.pct / 2);
      if (!motivo) { motivo = 'passi completati: ' + av.fatti + ' di ' + av.tot; da = 'progetto'; }
    } else if (!av.fatti) peso += 60;
  }

  var eta = Math.floor((Date.now() - (b.creata || Date.now())) / 86400000);
  if (fascia === 'poi' && !b.scadenza && !inAg.length && !b.pin && eta >= FERMA_GIORNI) {
    fascia = 'parcheggio';
    motivo = 'non modificata da ' + (eta >= 60 ? 'oltre due mesi' : eta + ' giorni');
    da = 'ferma';
  }
  /* a pari merito viene prima la più recente: quella vecchia è già
     stata guardata e scartata mille volte */
  peso += Math.max(0, 40 - eta) / 10;
  return { peso: peso, fascia: fascia, motivo: motivo, da: da, eta: eta, inAgenda: inAg };
}

/* azioni future non fatte che vengono da questa cosa da fare */
export function azioniDiBacklog(b: Attivita, oggi: Giorno) {
  var s = load();
  var k = oggi || todayKey();
  var isProg = !!(b.steps && b.steps.length);
  return s.azioni.filter(function (a) {
    if (a.done || a.data < k) return false;
    return isProg ? !!(a.passoDi && a.passoDi.b === b.id) : (!a.passoDi && a.testo === b.testo);
  }).sort(function (x, y) { return x.data < y.data ? -1 : 1; });
}

/* La lista ordinata per importanza, divisa nelle tre fasce. `tetto`
   limita quante ne stanno in cima: tenerne più di 3-4 a mente non si
   può (Cowan 2001), e una fascia "urgente" lunga non è più urgente. */
export function backlogPerImportanza(opts?: { areaId?: string; tetto?: number }) {
  var s = load();
  var k = todayKey();
  var tetto = (opts && opts.tetto) || 3;
  var filtro = opts && opts.areaId && opts.areaId !== 'tutte' ? opts.areaId : null;
  var lista = s.backlog
    .filter(function (b) { return !filtro || b.areaId === filtro; })
    .map(function (b) { return { b: b, i: importanzaBacklog(b, k) }; })
    .sort(function (x, y) { return y.i.peso - x.i.peso; });

  var ora = lista.filter(function (x) { return x.i.fascia === 'ora'; });
  var parcheggio = lista.filter(function (x) { return x.i.fascia === 'parcheggio'; });
  var poi = lista.filter(function (x) { return x.i.fascia === 'poi'; });
  /* se in cima ce n'è troppa, la coda scende tra le prossime: resta
     visibile e in ordine, ma smette di gridare */
  if (ora.length > tetto) { poi = ora.slice(tetto).concat(poi); ora = ora.slice(0, tetto); }
  /* E se i segnali non bastano a riempirla, si promuovono le più in alto
     fino a tre. Una fascia con UNA voce sola non è una gerarchia, è un
     ordine: togliere la scelta non aiuta, ridurla a due o tre sì. */
  while (ora.length < tetto && poi.length) { var q = poi.shift(); if (q) ora.push(q); }
  return { ora: ora, poi: poi, parcheggio: parcheggio, totale: lista.length };
}

/* scadenza opzionale su un'attività da fare */
export function impostaScadenzaBacklog(id: string, scadenza: Giorno | null) {
  var s = load();
  var b = s.backlog.find(function (x) { return x.id === id; });
  if (!b) return;
  if (scadenza) b.scadenza = scadenza; else delete b.scadenza;
  registra('backlog', scadenza ? 'Scadenza a «' + b.testo + '» → ' + fmtShort(scadenza) : 'Rimossa la scadenza di «' + b.testo + '»', false);
  save();
}
