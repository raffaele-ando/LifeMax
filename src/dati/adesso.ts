/* CHE COSA FARE ADESSO. */
import { presa } from '../tipi/presa';
import type { Abitudine, Azione, Giorno } from '../tipi/stato';
import { abitudinePrevista, oraAbitudine, recordAbitudine, streakAbitudine } from './abitudini';
import { todayKey } from './date';
import { load } from './stato';
import type { CosaAdesso, VoceAdesso } from './tipi';

/* ---------- selettori ---------- */

export function azioniDiOggi() {
  var t = todayKey();
  return load().azioni.filter(function (a) { return a.data === t; });
}

/* "Cosa dovrei fare ADESSO", riconciliando le Azioni di oggi con il piano
   orario de La Giornata. Restituisce { azione, stato, min, fine }:
     - 'corso'      : una cosa con orario il cui blocco contiene adesso
     - 'ritardo'    : una cosa con orario il cui blocco è già passato, non fatta
     - 'libera'     : nessun blocco su adesso → la priorità (MIT) o la prima
                      cosa senza orario (lavoro flessibile nei vuoti del piano)
     - 'programmata': niente di flessibile, la prossima cosa in agenda
   Così "Oggi" mostra quello che La Giornata dice di fare in questo momento. */
/* LE COSE FRA CUI SCEGLIERE «ADESSO». Sono di due specie e la domanda è una
   sola: cosa dovrei fare in questo momento. Le abitudini prima non entravano
   nel conto, e chi apriva la schermata alle sette non vedeva la corsa delle
   sette — l'unica cosa che aveva in programma. Ognuna porta con sé di che
   specie è, perché a schermo si vedono diverse e i comandi cambiano: una
   cosa di oggi si «rimanda», un'abitudine si «salta per oggi». */
/* la forma di una voce di «Adesso»: la leggono la schermata e i suoi
   comandi, e scriverla qui vuol dire che una delle due non può leggere un
   campo che l'altra non mette */

function voceAzione(a: Azione): VoceAdesso {
  return { tipo: 'azione', id: a.id, testo: a.testo, areaId: a.areaId, ora: a.ora,
    durata: a.durata, mit: !!a.mit, ifThen: a.ifThen || '', mancata: a.mancata || null };
}
function voceAbitudine(h: Abitudine): VoceAdesso {
  /* `giorni` e `record` viaggiano con la voce perché la scheda di «Adesso»
     ci disegna sopra la settimana dell'abitudine: quali giorni si ripete e
     a che punto è la serie. Senza, la scheda dovrebbe ripescare l'abitudine
     intera dallo stato per disegnare sette pallini. */
  return { tipo: 'abitudine', id: h.id, testo: h.testo, areaId: h.areaId, ora: oraAbitudine(h, todayKey()),
    durata: h.durata, mit: false, ifThen: '', serie: streakAbitudine(h),
    giorni: (h.giorni || []).slice(), record: recordAbitudine(h) };
}
export function vociDiAdesso(k: Giorno) {
  var s = load();
  k = k || todayKey();
  /* una cosa segnata «non ci sono riuscito» è chiusa per oggi: resta nel
     registro e nella giornata, ma non torna a chiedere di essere fatta */
  var out = azioniDiOggi().filter(function (a) { return !a.done && !a.mancata; }).map(voceAzione);
  s.abitudini.forEach(function (h) {
    if (!abitudinePrevista(h, k) || h.fatti[k]) return;
    out.push(voceAbitudine(h));
  });
  return out;
}

/* COSA DICE IL PIANO ADESSO. Cinque uscite diverse, e tutte hanno la stessa
   forma: la cosa, in che stato è, e i due capi del suo blocco quando ce li
   ha. Era un'unione di cinque oggetti letterali, e chi la leggeva —
   `vistaFocus`, che ci costruisce sopra tutta la schermata «Adesso» — doveva
   ricavarsela dai cinque `return`. */
export function azioneAdesso(nowMin?: number): CosaAdesso {
  if (nowMin == null) { var dd = new Date(); nowMin = dd.getHours() * 60 + dd.getMinutes(); }
  var adesso: number = nowMin;
  void adesso;
  function mm(hhmm: string | null | undefined) { var p = String(hhmm).split(':'); return (+(p[0] || 0)) * 60 + (+(p[1] || 0)); }
  var k0 = todayKey();
  var oggi = vociDiAdesso(k0);
  /* i confini servono a sapere dove finisce un blocco senza durata: sono
     tutte le ore piantate nella giornata, anche quelle già fatte */
  var confini = azioniDiOggi().filter(function (a) { return a.ora; }).map(function (a) { return mm(a.ora); })
    .concat(load().abitudini.filter(function (h) { return oraAbitudine(h, k0) && abitudinePrevista(h, k0); }).map(function (h) { return mm(oraAbitudine(h, k0)); }))
    .sort(function (x, y) { return x - y; });
  var timed = oggi.filter(function (a) { return a.ora; }).map(function (a) { return { a: a, min: mm(a.ora) }; }).sort(function (x, y) { return x.min - y.min; });
  function fineSlot(min: number, durata: number | null) {
    if (durata) return min + durata;
    var next = confini.find(function (m) { return m > min; });
    return next != null ? next : min + 90;
  }
  /* 1. blocco che contiene adesso → è quello che il piano dice ora */
  var corso = timed.filter(function (t) { return t.min <= nowMin && nowMin < fineSlot(t.min, t.a.durata); });
  if (corso.length) { var c = presa(corso[0]); return { azione: c.a, stato: 'corso', min: c.min, fine: fineSlot(c.min, c.a.durata) }; }
  /* 2. blocco già passato e non fatto → riprendilo (in ordine) */
  var ritardo = timed.filter(function (t) { return nowMin >= fineSlot(t.min, t.a.durata); });
  if (ritardo.length) { var r = presa(ritardo[0]); return { azione: r.a, stato: 'ritardo', min: r.min, fine: fineSlot(r.min, r.a.durata) }; }
  /* 3. vuoto nel piano → lavoro flessibile: la priorità, poi le altre cose
        di oggi senza orario, e per ultime le abitudini senza orario — una
        cosa che hai scelto stamattina viene prima di una che fai sempre */
  var mit = oggi.find(function (a) { return a.mit && !a.ora; });
  if (mit) return { azione: mit, stato: 'libera', min: null, fine: null };
  var libera = oggi.find(function (a) { return !a.ora && a.tipo === 'azione'; });
  if (libera) return { azione: libera, stato: 'libera', min: null, fine: null };
  var abit = oggi.find(function (a) { return !a.ora; });
  if (abit) return { azione: abit, stato: 'libera', min: null, fine: null };
  /* 4. tutto in agenda più tardi → la prossima in programma */
  if (timed.length) { var u = presa(timed[0]); return { azione: u.a, stato: 'programmata', min: u.min, fine: fineSlot(u.min, u.a.durata) }; }
  return { azione: null, stato: null, min: null, fine: null };
}
