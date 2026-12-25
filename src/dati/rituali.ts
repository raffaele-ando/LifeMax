/* CHECK-IN, PIANO DEL GIORNO, FINE GIORNATA, BILANCIO DELLA SETTIMANA. */
import type { NomeSegno } from '../grafica/icone';
import { giorno } from '../tipi/stato';
import type { Giorno } from '../tipi/stato';
import { fmtShort, todayKey, weekKey, weekdayShort } from './date';
import { load, save } from './stato';
import { premiaXp } from './xp';

/* baseline personale di un check-in: la media recente, usata come
   punto di riferimento ("il tuo solito") per rendere la scala meno
   ambigua — chi si sente "sempre nella media" ha così un riferimento. */
export function baselineCheckin(campo: 'energia' | 'focus' | 'umore', giorni: number) {
  var s = load();
  var vals: number[] = [];
  var limite = giorni ? Date.now() - giorni * 86400000 : 0;
  s.checkins.forEach(function (c) { if (c[campo] != null && (!giorni || c.ts >= limite)) vals.push(c[campo]); });
  if (!vals.length) return null;
  return Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 10) / 10;
}

export function registraCheckin(energia: number, focus: number, umore: number, contesto?: string) {
  var s = load();
  s.checkins.push({ data: todayKey(), ts: Date.now(), energia: energia, focus: focus, umore: umore, contesto: contesto || '' });
  var punti = premiaXp('checkin');
  save();
  return punti;
}

export function salvaPianoMattina(intenzione: string) {
  var s = load();
  var k = todayKey();
  var nuovo = !s.pianoMattina[k];
  s.pianoMattina[k] = { compilato: true, intenzione: intenzione || '', ts: Date.now() };
  var punti = nuovo ? premiaXp('pianoMattina') : 0;
  save();
  return punti;
}

export function valutaArea(areaId: string, voto: number, quando?: Giorno) {
  var s = load();
  var k = quando || todayKey();
  var delGiorno = s.valutazioni[k] || (s.valutazioni[k] = {});
  delGiorno[areaId] = voto;
  save();
}

/* ---------- TUTTE LE REVIEW, in una fila sola ----------
   Le tre specie messe insieme e ordinate dalla più recente: una review
   serve confrontata con le altre, e finché ognuna sta chiusa nel suo
   giorno quel confronto non lo fa nessuno.
   Qui si scarta il vuoto: una review compilata senza scrivere niente non è
   una riga da rileggere, è un giorno in cui si è premuto «salva». */
/* la forma di una riga di questa fila: la legge la scheda «Le review di
   prima», e averla scritta qui vuol dire che il pannello non può leggere un
   campo che non esiste */
interface RigaReview {
  tipo: 'mattina' | 'sera' | 'settimana';
  ico: NomeSegno;
  k: string;
  quando: string;
  campi: { eti: string; val: string }[];
}

export function tutteLeReview(): RigaReview[] {
  var s = load();
  var out: RigaReview[] = [];
  function pulisci(campi: { eti: string; val: unknown }[]) {
    return campi.filter(function (c) { return c.val && String(c.val).trim(); })
      .map(function (c) { return { eti: c.eti, val: String(c.val).trim() }; });
  }
  /* LA DATA COME LA SI LEGGE, non come la si archivia. Qui c'era
     `'Mattina · ' + k`, e `k` è la chiave del giorno: «Mattina ·
     2026-08-17». È il formato giusto per ordinare e quello sbagliato per
     una persona — l'archivio delle review era l'unico posto dell'app dove
     una data usciva così. */
  function quando(k: string) { return weekdayShort(giorno(k)) + ' ' + fmtShort(giorno(k)); }
  Object.keys(s.pianoMattina || {}).forEach(function (k) {
    var v = s.pianoMattina[k];
    if (!v) return;
    var campi = pulisci([{ eti: 'Intenzione', val: v.intenzione }]);
    if (campi.length) out.push({ tipo: 'mattina', ico: 'sun', k: k, quando: 'Piano del giorno · ' + quando(k), campi: campi });
  });
  Object.keys(s.reviewSera || {}).forEach(function (k) {
    var v = s.reviewSera[k];
    if (!v) return;
    /* `shutdown` NON È UNA COSA SCRITTA: è il segno che la giornata è
       stata chiusa, un sì/no, e la review della sera lo salva sempre a
       `true`. Messo qui in mezzo ai campi finiva in pagina come «Domani
       true», su ogni sera dell'archivio. */
    var campi = pulisci([
      { eti: 'Cosa è andato bene', val: v.vittoria },
      { eti: 'Ostacoli', val: v.blocco }
    ]);
    if (campi.length) out.push({ tipo: 'sera', ico: 'moon', k: k, quando: 'Fine giornata · ' + quando(k), campi: campi });
  });
  Object.keys(s.reviewSettimana || {}).forEach(function (k) {
    var v = s.reviewSettimana[k];
    if (!v) return;
    var campi = pulisci([
      { eti: 'Cosa ha funzionato', val: v.vittorie },
      { eti: 'Ostacoli', val: v.blocchi },
      { eti: 'Cosa hai imparato', val: v.imparato },
      { eti: 'Prossima settimana', val: v.prossima }
    ]);
    if (campi.length) out.push({ tipo: 'settimana', ico: 'calendar', k: k, quando: 'Settimana del ' + fmtShort(giorno(k)), campi: campi });
  });
  out.sort(function (a, b) { return a.k < b.k ? 1 : (a.k > b.k ? -1 : 0); });
  return out;
}
export function quanteReview() { return tutteLeReview().length; }

export function salvaReviewSera(dati: { vittoria: string; blocco: string; shutdown: boolean }) {
  var s = load();
  var k = todayKey();
  var nuovo = !s.reviewSera[k];
  s.reviewSera[k] = Object.assign({ ts: Date.now() }, dati);
  var punti = nuovo ? premiaXp('reviewSera') : 0;
  save();
  return punti;
}

export function salvaReviewSettimana(dati: { vittorie: string; blocchi: string; imparato: string; prossima: string }) {
  var s = load();
  var k = weekKey(todayKey());
  var nuovo = !s.reviewSettimana[k];
  s.reviewSettimana[k] = Object.assign({ ts: Date.now() }, dati);
  var punti = nuovo ? premiaXp('reviewSettimana') : 0;
  save();
  return punti;
}
