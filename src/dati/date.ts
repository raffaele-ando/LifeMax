/* I GIORNI, sempre nel fuso di chi usa l'app. */
import type { Giorno } from '../tipi/stato';
import { PAVIMENTO, scartoMisurato, scartoServer, ultimoIstante } from './orologio';

/* ---------- date utils (sempre timezone locale) ---------- */

function pad(n: number): string { return (n < 10 ? '0' : '') + n; }

/* IL SOLO POSTO DOVE UNA STRINGA DIVENTA UN «GIORNO».
   Il marchio su `Giorno` esiste per una ragione vista dal vero: un giorno
   ('2026-09-07') e un'ora ('07:30') erano entrambi stringhe, e scambiarli
   passava liscio. Qui c'è l'unico punto in cui un giorno si costruisce da
   zero, quindi qui c'è l'unica conversione — da tutte le altre parti il
   tipo si porta dietro da sé. */
export function dayKey(d: Date): Giorno {
  return (d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())) as Giorno;
}

export function parseKey(k: Giorno): Date {
  var p = k.split('-');
  return new Date(+(p[0] || 0), +(p[1] || 1) - 1, +(p[2] || 1));
}

/* IL GIORNO DI OGGI SU UN OROLOGIO CERTAMENTE SBAGLIATO (verifica 3, N12).
   Un tablet tornato al 2001 scriveva le cose nel giorno 1° gennaio 2001, e
   in «Oggi» non le vedeva nessuno. Solo quando l'orologio è più di un
   anno prima del PAVIMENTO — quindi sbagliato di sicuro, e non un giorno
   scelto apposta da una prova o da chi rivede una settimana — il giorno si
   prende dall'ora corretta (misurata), o se non c'è una misura
   dall'ultima ora vista arrivare dagli altri. In tutti gli altri casi
   resta il giorno del dispositivo, come sempre: chi viaggia, o chi ha
   l'orologio indietro di qualche minuto, vede il suo giorno. */
var PAVIMENTO_GIORNO = Date.UTC(2025, 10, 25);
export function todayKey(): Giorno {
  var t = Date.now();
  if (!(t < PAVIMENTO_GIORNO)) return dayKey(new Date());
  var vera = scartoMisurato ? t + scartoServer : Math.max(ultimoIstante, PAVIMENTO);
  return dayKey(new Date(vera));
}

export function addDays(k: Giorno, n: number): Giorno {
  var d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/* `.getTime()` e non due Date sottratte: in JavaScript funzionava per
   conversione implicita, ed è il genere di riga che si legge due volte */
export function daysBetween(a: Giorno, b: Giorno): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
}

export function lastNDays(n: number): Giorno[] {
  var out: Giorno[] = [], t = todayKey();
  for (var i = n - 1; i >= 0; i--) out.push(addDays(t, -i));
  return out;
}

var GIORNI_BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'] as const;
export function weekdayShort(k: Giorno): string {
  return GIORNI_BREVI[parseKey(k).getDay()] || '';
}

var MESI_BREVI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'] as const;
export function fmtShort(k: Giorno): string {
  var d = parseKey(k);
  return d.getDate() + ' ' + (MESI_BREVI[d.getMonth()] || '');
}

/* Lunedì della settimana di k — chiave per le review settimanali */
export function weekKey(k: Giorno): Giorno {
  var d = parseKey(k);
  var dow = (d.getDay() + 6) % 7; // 0 = lunedì
  d.setDate(d.getDate() - dow);
  return dayKey(d);
}
