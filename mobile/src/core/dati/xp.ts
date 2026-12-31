/* I PUNTI. */
import type { Giorno, Stato } from '../tipi/stato';
import { todayKey } from './date';
import { NIENTE, eMappa, haOrologio, pezzoVia } from './fusione';
import { idDispositivo } from './orologio';
import { load } from './stato';

/* ---------- XP ---------- */

export var XP_EVENTI = {
  azione: 10,       // azione completata
  mit: 15,          // la MIT (Most Important Task) del giorno
  checkin: 3,       // check-in rapido (10 secondi)
  pianoMattina: 5,  // piano del mattino compilato
  reviewSera: 8,    // chiusura serale
  reviewSettimana: 25,
  cattura: 1,       // brain dump: ricompensa piccola ma immediata
  triage: 2,        // smistare un elemento dall'inbox
  abitudine: 8      // completare un'abitudine ricorrente del giorno
};

/* I PUNTI SI RICAVANO DAI CONTI (vedi `xpConti` in tipi/stato.ts).
   Prima `xp` si univa col «più grande dei due»: due dispositivi che
   guadagnavano punti insieme ne tenevano uno solo, e una spunta tolta su
   un telefono non toglieva i punti sugli altri. Qui ogni giorno somma i
   conti di tutti i dispositivi. Uno stato che i conti non li ha ancora
   (scritto prima, o arrivato da una versione vecchia dell'app aperta in
   un'altra scheda) li riceve dai numeri che ha, sotto il nome `base`. */
export function ricalcolaXp(s: Stato, primaVolta?: boolean): void {
  if (!eMappa(s.xpConti)) s.xpConti = {};
  var conti = s.xpConti;
  if (!eMappa(s.xpPerGiorno)) s.xpPerGiorno = {};
  var perGiorno = s.xpPerGiorno;
  var somma = 0;
  Object.keys(perGiorno).forEach(function (g) {
    var v = Number(perGiorno[g]) || 0;
    somma += v;
    /* un giorno che i conti hanno già conosciuto (e magari tolto, con
       «Azzera tutto») non si riaccende da un numero rimasto indietro */
    if (!conti[g] && v > 0 && !haOrologio(s.orologi || NIENTE, 'xpConti/' + pezzoVia(g))) conti[g] = { base: [v, 0] };
  });
  if (primaVolta) {
    var resto = (Number(s.xp) || 0) - somma;
    if (resto > 0 && !conti['_']) conti['_'] = { base: [resto, 0] };
  }
  var tot = 0, nuovo: Record<string, number> = {};
  Object.keys(conti).forEach(function (g) {
    var c = conti[g];
    if (!c || !eMappa(c)) { delete conti[g]; return; }
    var cc = c;
    var p = 0, n = 0;
    Object.keys(cc).forEach(function (d) { var v = cc[d]; if (Array.isArray(v)) { p += Number(v[0]) || 0; n += Number(v[1]) || 0; } });
    var val = Math.max(0, p - n);
    tot += val;
    if (g !== '_') nuovo[g] = val;
  });
  s.xpPerGiorno = nuovo;
  s.xp = tot;
}

/* ---------- mutazioni ---------- */

/* I PUNTI VANNO NEL CONTO DI QUESTO DISPOSITIVO (vedi `xpConti`), e
   `xp` e `xpPerGiorno` si rifanno da lì. Dare aggiunge alla prima colonna,
   togliere alla seconda: nessuna delle due torna mai indietro, ed è per
   questo che due dispositivi si possono unire senza perdere niente. */
function contoDi(s: Stato, k: string): [number, number] {
  if (!eMappa(s.xpConti)) s.xpConti = {};
  var g = s.xpConti[k] || (s.xpConti[k] = {});
  var d = idDispositivo();
  var c = g[d];
  if (!c || !Array.isArray(c)) { c = [0, 0]; g[d] = c; }
  return c;
}
export function premiaXp(tipo: keyof typeof XP_EVENTI, quando?: Giorno) {
  var s = load();
  var punti = XP_EVENTI[tipo] || 0;
  var k = quando || todayKey();
  var c = contoDi(s, k);
  c[0] += punti;
  ricalcolaXp(s);
  return punti;
}
/* XP in una misura che non sta nella tabella degli eventi: serve per il
   pezzo di una cosa lasciata a metà, che vale in proporzione a quanto ne
   hai fatto e non un valore fisso */
export function dammiXp(punti: number, quando?: Giorno) {
  var s = load();
  var k = quando || todayKey();
  var c = contoDi(s, k);
  c[0] += punti;
  ricalcolaXp(s);
  return punti;
}
/* toglie XP già assegnati (es. quando si toglie la spunta a una task).
   Come prima, un giorno non va sotto zero: si toglie al massimo quello
   che quel giorno ha. */
export function togliXp(punti: number, quando?: Giorno) {
  var s = load();
  var k = quando || todayKey();
  ricalcolaXp(s);
  var ha = s.xpPerGiorno[k] || 0;
  var via = Math.min(Math.max(0, punti), ha);
  if (!via) return;
  var c = contoDi(s, k);
  c[1] += via;
  ricalcolaXp(s);
}
