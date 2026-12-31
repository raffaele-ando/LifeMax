/* LE ABITUDINI. */
import { presa } from '../tipi/presa';
import { giorno } from '../tipi/stato';
import type { Abitudine, Giorno, GiornoSettimana, Ora } from '../tipi/stato';
import { addDays, fmtShort, parseKey, todayKey } from './date';
import { registra } from './diario';
import { load, save, uid } from './stato';
import { XP_EVENTI, premiaXp, togliXp } from './xp';

/* ---------- abitudini ricorrenti ---------- */

export function aggiungiAbitudine(testo: string, areaId: string | null, giorni: GiornoSettimana[], opts?: { ora?: Ora | null; durata?: number | null; da?: Giorno; a?: Giorno | null }) {
  var s = load();
  var h = { id: uid(), testo: testo, areaId: areaId || 'salute', giorni: Array.isArray(giorni) ? giorni : [],
    ora: (opts && opts.ora) || null, durata: (opts && opts.durata) || null, creata: Date.now(), fatti: {},
    da: (opts && opts.da) || todayKey(),   // da oggi in avanti, mai a ritroso
    a: (opts && opts.a) || null, salti: {} };
  s.abitudini.push(h);
  registra('abitudine', 'Nuova abitudine: «' + testo + '»', false);
  save();
  return h;
}
export function modificaAbitudine(id: string, dati: Partial<Abitudine>) {
  var s = load();
  var h = s.abitudini.find(function (x) { return x.id === id; });
  if (!h) return;
  if (dati.testo != null) h.testo = dati.testo;
  if (dati.areaId) h.areaId = dati.areaId;
  if (dati.giorni) h.giorni = dati.giorni;
  if ('ora' in dati) h.ora = dati.ora || null;
  if ('durata' in dati) h.durata = dati.durata || null;
  if ('da' in dati) h.da = dati.da || null;
  if ('a' in dati) h.a = dati.a || null;
  registra('abitudine', 'Modificata l’abitudine «' + h.testo + '»', false);
  save();
}
export function rimuoviAbitudine(id: string) {
  var s = load();
  var i = s.abitudini.findIndex(function (x) { return x.id === id; });
  if (i >= 0) { registra('abitudine', 'Eliminata l’abitudine «' + presa(s.abitudini[i]).testo + '»', true); s.abitudini.splice(i, 1); save(); }
}
/* prevista in un dato giorno? giorni vuoto = ogni giorno */
/* Un'abitudine vale da quando la crei in avanti, non a ritroso: prima
   comparivamo anche su tutti i giorni passati, come se l'avessi sempre
   avuta (e questo falsava le serie e il diario).
     h.da    = primo giorno valido (di default il giorno in cui la crei)
     h.a     = ultimo giorno valido (vuoto = senza scadenza)
     h.salti = giorni saltati uno a uno ({'2026-07-25': true}) */
export function abitudinePrevista(h: Abitudine, k: Giorno) {
  k = k || todayKey();
  if (h.da && k < h.da) return false;             // non retroattiva
  if (h.a && k > h.a) return false;               // periodo finito
  if (h.salti && h.salti[k]) return false;        // saltata solo quel giorno
  if (!h.giorni || !h.giorni.length) return true;
  return h.giorni.indexOf(parseKey(k).getDay() as GiornoSettimana) >= 0;
}
/* periodo di validità: da/a (null = da sempre / per sempre) */
export function impostaPeriodoAbitudine(id: string, da: Giorno | null, a: Giorno | null) {
  var s = load();
  var h = s.abitudini.find(function (x) { return x.id === id; });
  if (!h) return;
  h.da = da || null;
  h.a = a || null;
  registra('abitudine', 'Periodo di «' + h.testo + '»: ' + (da ? 'dal ' + fmtShort(da) : 'da sempre') + (a ? ' al ' + fmtShort(a) : ' senza fine'), false);
  save();
}
/* toglie (o rimette) l'abitudine in UN solo giorno, senza toccare le altre
   né l'abitudine stessa */
/* l'orario di un'abitudine in un giorno: quello spostato per quel giorno,
   se c'è, se no il suo di sempre */
export function oraAbitudine(h: Abitudine, k: Giorno): Ora | null {
  const o = h.oreGiorno && h.oreGiorno[k];
  if (o === '-') return null;
  return o || h.ora;
}
/* `o` null torna all'ora di sempre; '-' toglie l'ora solo per quel giorno */
export function spostaAbitudineIlGiorno(id: string, k: Giorno, o: Ora | '-' | null) {
  const h = load().abitudini.find(function (x) { return x.id === id; });
  if (!h) return false;
  h.oreGiorno = h.oreGiorno || {};
  if (o === '-' && !h.ora) delete h.oreGiorno[k];
  else if (o) h.oreGiorno[k] = o; else delete h.oreGiorno[k];
  (h as { aggiornata?: number }).aggiornata = Date.now();
  save();
  return true;
}
export function saltaGiornoAbitudine(id: string, k?: Giorno) {
  var s = load();
  var h = s.abitudini.find(function (x) { return x.id === id; });
  if (!h) return false;
  if (!h.salti) h.salti = {};
  k = k || todayKey();
  var saltata;
  if (h.salti[k]) { delete h.salti[k]; saltata = false; }
  else { h.salti[k] = true; saltata = true; if (h.fatti && h.fatti[k]) delete h.fatti[k]; }
  registra('abitudine', (saltata ? 'Saltata «' : 'Ripristinata «') + h.testo + '» il ' + fmtShort(k), false);
  save();
  return saltata;
}
export function abitudiniDiOggi() {
  var k = todayKey();
  return load().abitudini.filter(function (h) { return abitudinePrevista(h, k); });
}
/* completa/annulla l'abitudine per oggi (toggle) */
export function completaAbitudine(id: string, giorno?: Giorno) {
  var s = load();
  var h = s.abitudini.find(function (x) { return x.id === id; });
  if (!h) return 0;
  /* si può spuntare anche un giorno passato (te ne sei ricordato dopo):
     XP e registro finiscono su QUEL giorno. */
  var k = giorno || todayKey();
  if (h.fatti[k]) {
    delete h.fatti[k];
    togliXp(XP_EVENTI.abitudine, k);
    /* la chiave dice anche come deve finire (1 = fatta): completaAbitudine
       è un interruttore, e senza lo stato d'arrivo annullare due volte la
       stessa riga la spunterebbe e la rispunterebbe */
    registra('abitudine', 'Di nuovo da fare: «' + h.testo + '»' + (k === todayKey() ? '' : ' del ' + fmtShort(k)) + ' (−' + XP_EVENTI.abitudine + ' punti)', false,
      { t: 'abitudine', k: id + '|' + k + '|1' });
    save();
    return -XP_EVENTI.abitudine;
  }
  h.fatti[k] = true;
  var punti = premiaXp('abitudine', k);
  registra('abitudine', 'Completata l’abitudine «' + h.testo + '»' + (k === todayKey() ? '' : ' (del ' + fmtShort(k) + ')'), true,
    { t: 'abitudine', k: id + '|' + k + '|0' });
  save();
  return punti;
}
/* serie di giorni previsti consecutivi completati, con grazia per oggi
   (oggi non ancora fatto non rompe la serie) */
export function streakAbitudine(h: Abitudine) {
  var oggi = todayKey(), k = oggi, count = 0;
  for (var i = 0; i < 400; i++) {
    if (h.da && k < h.da) break;   // prima dell'inizio non c'era: la serie finisce lì
    if (abitudinePrevista(h, k)) {
      if (h.fatti[k]) count++;
      else if (k !== oggi) break;
    }
    k = addDays(k, -1);
  }
  return count;
}

/* La serie più lunga mai fatta. Serve dopo un giorno saltato: la serie
   corrente riparte da zero, e senza un record da riprendere il numero
   appena perso sembra sparito per sempre — che è il momento in cui si
   molla. */
export function recordAbitudine(h: Abitudine) {
  var giorni = Object.keys(h.fatti || {});
  if (!giorni.length) return 0;
  giorni.sort();
  var k: Giorno = giorno(presa(giorni[0])), fine = todayKey(), record = 0, corrente = 0;
  for (var i = 0; i < 1500 && k <= fine; i++) {
    if (abitudinePrevista(h, k) || (h.fatti && h.fatti[k])) {
      if (h.fatti && h.fatti[k]) { corrente++; if (corrente > record) record = corrente; }
      else corrente = 0;
    }
    k = addDays(k, 1);
  }
  return record;
}

/* Il prossimo giorno in cui tocca, entro un anno: «torna martedì» dice
   più di «L M V», che va riletto e tradotto ogni volta. */
export function prossimaAbitudine(h: Abitudine) {
  var k = todayKey();
  for (var i = 1; i <= 366; i++) {
    k = addDays(k, 1);
    if (h.a && k > h.a) return null;
    if (abitudinePrevista(h, k)) return k;
  }
  return null;
}
