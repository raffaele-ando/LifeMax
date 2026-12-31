/* GLI ESPERIMENTI: confrontare prima e dopo. */
import type { Esperimento, Giorno } from '../tipi/stato';
import { addDays, daysBetween, todayKey } from './date';
import { load, save, uid } from './stato';
import { minutiDi } from './timer';

/* ---------- motore esperimenti (N-of-1) ---------- */
/* Un esperimento confronta una metrica esistente tra una fase di
   baseline (A) e una di intervento (B). Onestà scientifica:
   niente p-value su 10 punti — riportiamo medie, differenza e
   un effect size con l'avvertenza esplicita dei limiti. */

export var METRICHE_ESPERIMENTO = [
  { id: 'focus',   nome: 'Concentrazione (da check-in, 1–5)',    fonte: 'checkin', campo: 'focus' },
  { id: 'energia', nome: 'Energia (da check-in, 1–5)',  fonte: 'checkin', campo: 'energia' },
  { id: 'umore',   nome: 'Umore (da check-in, 1–5)',    fonte: 'checkin', campo: 'umore' },
  { id: 'voto',    nome: 'Voto a un’area (1–5)',        fonte: 'valutazione' },
  { id: 'minuti',  nome: 'Minuti dedicati a un’area',   fonte: 'minuti' },
  { id: 'xp',      nome: 'Punti ottenuti nel giorno',    fonte: 'xp' }
];

export function creaEsperimento(dati: Omit<Esperimento, 'id' | 'stato'> & { stato?: Esperimento['stato'] }) {
  var s = load();
  var e: Esperimento = {
    id: uid(),
    nome: dati.nome,
    intervento: dati.intervento || '',
    metrica: dati.metrica,
    areaId: dati.areaId || null,
    inizioBaseline: dati.inizioBaseline,
    inizioIntervento: dati.inizioIntervento,
    fine: dati.fine,
    stato: 'attivo',
    /* la riga imparata da cui è nato, se è nato da una: serve a non
       scriverne una seconda quando l'esperimento finisce — quella riga si
       aggiorna, non si duplica */
    lezioneId: dati.lezioneId || null
  };
  s.esperimenti.unshift(e);
  save();
  return e;
}

/* il legame nell'altro verso: l'esperimento è già avviato e la riga nasce
   dal suo risultato */
export function creaLegameEsperimento(espId: string, lezId: string) {
  var s = load();
  var e = s.esperimenti.find(function (x) { return x.id === espId; });
  if (!e) return;
  e.lezioneId = lezId;
  save();
}

function valoreMetrica(e: Esperimento, k: Giorno) {
  var s = load();
  var m = METRICHE_ESPERIMENTO.find(function (x) { return x.id === e.metrica; });
  if (!m) return null;
  if (m.fonte === 'checkin') {
    var quale = m as { campo: 'energia' | 'focus' | 'umore' };
    var vals = s.checkins.filter(function (c) { return c.data === k; }).map(function (c) { return c[quale.campo]; });
    return vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
  }
  /* SENZA AREA NON C'E' NIENTE DA LEGGERE. In JavaScript `[null]` tornava
     `undefined` e la riga dopo lo trasformava in `null`: lo stesso risultato,
     detto una riga prima invece che per caso. */
  if (m.fonte === 'valutazione') {
    if (!e.areaId) return null;
    var voti = s.valutazioni[k];
    var v = voti ? voti[e.areaId] : undefined;
    return v === undefined ? null : v;
  }
  if (m.fonte === 'minuti') {
    if (!e.areaId) return null;
    return minutiDi(k)[e.areaId] || null;
  }
  if (m.fonte === 'xp') {
    return s.xpPerGiorno[k] || null;
  }
  return null;
}

export function risultatiEsperimento(e: Esperimento) {
  /* i nomi dei due campi sono `data` e `valore`, e non `k`/`v`: li legge
     `LMCharts.experiment`, che disegna il grafico dell'esperimento. */
  var punti: { data: Giorno; valore: number | null; fase: 'A' | 'B' }[] = [];
  var k: Giorno = e.inizioBaseline;
  var fine = e.fine || todayKey();
  if (daysBetween(k, fine) > 366) fine = addDays(k, 366);
  while (daysBetween(k, fine) >= 0) {
    const fase: 'A' | 'B' = daysBetween(e.inizioIntervento, k) >= 0 ? 'B' : 'A';
    punti.push({ data: k, valore: valoreMetrica(e, k), fase: fase });
    k = addDays(k, 1);
  }
  function stats(fase: 'A' | 'B'): { n: number; media: number | null; sd: number | null } {
    var v = punti.filter(function (p) { return p.fase === fase && p.valore !== null; }).map(function (p) { return p.valore as number; });
    if (!v.length) return { n: 0, media: null, sd: null };
    var m = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
    var sd = v.length > 1 ? Math.sqrt(v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (v.length - 1)) : 0;
    return { n: v.length, media: m, sd: sd };
  }
  var A = stats('A'), B = stats('B');
  var d: number | null = null;
  if (A.n > 1 && B.n > 1 && A.sd !== null && B.sd !== null && A.media !== null && B.media !== null) {
    var sdA = A.sd, sdB = B.sd, mA = A.media, mB = B.media;
    var pooled = Math.sqrt(((A.n - 1) * sdA * sdA + (B.n - 1) * sdB * sdB) / (A.n + B.n - 2));
    d = pooled > 0 ? (mB - mA) / pooled : null;
  }
  return { punti: punti, baseline: A, intervento: B, effetto: d };
}
