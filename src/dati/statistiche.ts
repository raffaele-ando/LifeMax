/* I NUMERI: serie, medie, minuti per area. */
import { presa } from '../tipi/presa';
import { giorno } from '../tipi/stato';
import type { Giorno } from '../tipi/stato';
import { abitudinePrevista } from './abitudini';
import { PERCHE_MANCATA, mancate } from './attivita';
import { addDays, lastNDays, todayKey } from './date';
import { diario } from './diario';
import { load } from './stato';
import { minutiDi } from './timer';

/* ---------- COME STA ANDANDO: numeri concreti, non punti ----------
   I punti e i livelli non dicono niente di vero: sono una scala inventata
   che sale comunque, e sale anche nei periodi in cui le cose non vanno.
   Quello che funziona sono tre numeri di specie diversa:

     · QUANTE ne hai fatte — un conto di cose vere, che sale e basta. È il
       numero che risponde a «ho combinato qualcosa in questi mesi?», e a
       quella domanda un livello non risponde.
     · QUANTO TE NE RIESCE — di quelle che ti eri messo in un giorno,
       quante ne hai fatte. È una percentuale onesta, quindi può anche
       scendere: è l'unico dei tre che può dirti che stai peggiorando, ed è
       per questo che serve.
     · DOVE non ti riesce — la stessa percentuale spezzata per area, dalla
       peggiore. È quella che dice cosa fare: non «impegnati di più», ma
       «in Salute metti sei cose a settimana e ne fai una».

   Il giorno di OGGI resta fuori dal conto della riuscita. Una giornata
   appena cominciata è a zero per costruzione, e aprire l'app la mattina per
   leggere che stai allo 0% è il modo migliore per non riaprirla. */
function chiuso(k: Giorno) { return k < todayKey(); }

/* `salta` sposta la finestra indietro: serve per confrontare gli ultimi
   trenta giorni con i trenta di prima. Una percentuale da sola non si legge
   — «66%» non dice se va bene — e l'unica cosa che la rende leggibile è
   sapere da dove viene. */
export function bilancio(giorni: number, salta?: number) {
  var s = load();
  var indietro = salta || 0;
  var a2 = addDays(todayKey(), -indietro);
  var da = giorni ? addDays(a2, -giorni) : giorno('0000-00-00');
  var fino = a2;
  var perArea: Record<string, { areaId: string; messe: number; fatte: number; mancate: number; tasso: number }> = {};
  var messe = 0, fatte = 0, mancate = 0;
  function segna(areaId: string, fatta: number, persa: number) {
    var a = perArea[areaId] || (perArea[areaId] = { areaId: areaId, messe: 0, fatte: 0, mancate: 0, tasso: 0 });
    a.messe++; messe++;
    if (fatta) { a.fatte++; fatte++; }
    if (persa) { a.mancate++; mancate++; }
  }
  s.azioni.forEach(function (a) {
    if (!a.data || a.data < da || a.data >= fino || !chiuso(a.data)) return;
    segna(a.areaId || 'altro', a.done ? 1 : 0, a.mancata ? 1 : 0);
  });
  /* le abitudini contano come le altre: un giorno in cui l'abitudine era
     prevista è una cosa che ti eri messo */
  s.abitudini.forEach(function (h) {
    for (var g = 0; g < (giorni || 90); g++) {
      var q = addDays(fino, -(g + 1));
      if (q < da) break;
      if (!abitudinePrevista(h, q)) continue;
      segna(h.areaId || 'altro', h.fatti[q] ? 1 : 0, 0);
    }
  });
  var righe = Object.keys(perArea).map(function (id) {
    var a = presa(perArea[id]);
    a.tasso = a.messe ? a.fatte / a.messe : 0;
    return a;
  }).sort(function (x, y) { return x.tasso - y.tasso; });
  return {
    messe: messe, fatte: fatte, mancate: mancate,
    tasso: messe ? fatte / messe : 0,
    aree: righe
  };
}

/* LA RIUSCITA SETTIMANA PER SETTIMANA.
   Una percentuale sola dice come stai; la sua forma nel tempo dice se la
   cosa si muove — che è l'unica domanda a cui un numero da solo non può
   rispondere. Le settimane senza niente in programma non fanno un punto a
   zero: uno zero vuol dire «ci hai provato e non è andata», e una settimana
   in cui non ti eri messo niente non è quello. */
export function serieRiuscita(settimane: number) {
  var s = load();
  var n = settimane || 12;
  var secchi: { da: Giorno; a: Giorno; messe: number; fatte: number; pct: number | null }[] = [];
  for (var w = n - 1; w >= 0; w--) {
    var fine = addDays(todayKey(), -(w * 7));
    var inizio = addDays(fine, -7);
    secchi.push({ da: inizio, a: fine, fatte: 0, messe: 0, pct: null });
  }
  function metti(k: Giorno, fatta: boolean) {
    for (var i = 0; i < secchi.length; i++) {
      var sec = secchi[i];
      if (sec && k >= sec.da && k < sec.a) { sec.messe++; if (fatta) sec.fatte++; return; }
    }
  }
  s.azioni.forEach(function (a) { if (a.data && chiuso(a.data)) metti(a.data, !!a.done); });
  s.abitudini.forEach(function (h) {
    for (var g = 1; g <= n * 7; g++) {
      var q = addDays(todayKey(), -g);
      if (!abitudinePrevista(h, q)) continue;
      metti(q, !!h.fatti[q]);
    }
  });
  return secchi.filter(function (b) { return b.messe > 0; })
    .map(function (b) { return { data: b.da, valore: Math.round(100 * b.fatte / b.messe) }; });
}

/* il numero che sale e basta: quante cose hai portato a termine, in tutto.
   Le abitudini spuntate contano: sono cose fatte quanto le altre.
   `giorni` a zero — o non passato — vuol dire DA SEMPRE: è il conto che
   sta in fondo al riassunto («da quando hai cominciato»). */
export function quanteFatte(giorni: number = 0) {
  var s = load();
  var da = giorni ? addDays(todayKey(), -giorni) : '';
  var n = 0;
  s.azioni.forEach(function (a) { if (a.done && (!da || a.data >= da)) n++; });
  s.abitudini.forEach(function (h) {
    Object.keys(h.fatti || {}).forEach(function (k) { if (h.fatti[k] && (!da || k >= da)) n++; });
  });
  return n;
}

/* i motivi delle cose non riuscite, dal piu' frequente: e' la riga che
   dice su cosa lavorare, e non si puo' sapere senza averli registrati */
export function motiviMancate(giorni: number) {
  var conta: Record<string, number> = {};
  mancate(giorni).forEach(function (a) {
    var q = (a.mancata && a.mancata.perche) || 'altro';
    conta[q] = (conta[q] || 0) + 1;
  });
  return Object.keys(conta).map(function (k) {
    var d = PERCHE_MANCATA.find(function (x) { return x.id === k; });
    return { id: k, eti: d ? d.eti : k, n: conta[k] || 0 };
  }).sort(function (a, b) { return b.n - a.n; });
}

export function giornoAttivo(k: Giorno) {
  var s = load();
  if ((s.xpPerGiorno[k] || 0) > 0) return true;
  var voti = s.valutazioni[k];
  if (voti && Object.keys(voti).length) return true;
  if (s.checkins.some(function (c) { return c.data === k; })) return true;
  if (s.azioni.some(function (a) { return a.data === k && a.done; })) return true;
  return false;
}

/* Streak gentile: un giorno vuoto ISOLATO non azzera la serie.
   Due giorni vuoti consecutivi sì. Il conteggio parte da ieri se
   oggi non è ancora attivo (niente ansia al mattino). */
export function streak() {
  var k = todayKey();
  var count = 0, gapUsati = 0, gap = false;
  if (!giornoAttivo(k)) k = addDays(k, -1);
  for (var i = 0; i < 3660; i++) {
    if (giornoAttivo(k)) {
      count++;
      gap = false;
    } else {
      if (gap) break;          // secondo vuoto consecutivo → stop
      gap = true;
      gapUsati++;
    }
    k = addDays(k, -1);
  }
  return { corrente: count, ripari: gapUsati };
}

/* Serie per grafici */

export function serieValutazioni(areaId: string, giorni: number) {
  var s = load();
  return lastNDays(giorni).map(function (k) {
    var v = s.valutazioni[k] && s.valutazioni[k][areaId];
    return { data: k, valore: (v === undefined ? null : v) };
  });
}

export function serieMinuti(areaId: string, giorni: number) {
  return lastNDays(giorni).map(function (k) {
    return { data: k, valore: minutiDi(k)[areaId] || 0 };
  });
}

export function serieCheckin(campo: 'energia' | 'focus' | 'umore', giorni: number, fine?: Giorno) {
  var s = load();
  var perGiorno: Record<string, number[]> = {};
  s.checkins.forEach(function (c) {
    var lista = perGiorno[c.data] || (perGiorno[c.data] = []);
    lista.push(c[campo]);
  });
  return giorniFino(giorni, fine).map(function (k) {
    var arr = perGiorno[k];
    var media = arr ? arr.reduce(function (x, y) { return x + y; }, 0) / arr.length : null;
    return { data: k, valore: media === null ? null : Math.round(media * 10) / 10 };
  });
}


/* `n` giorni che finiscono in `fine` (di solito oggi): i grafici si sfogliano
   all'indietro, fino al primo giorno */
function giorniFino(n: number, fine?: Giorno): Giorno[] {
  var ultimo = fine || todayKey(), out: Giorno[] = [];
  for (var i = n - 1; i >= 0; i--) out.push(addDays(ultimo, -i));
  return out;
}
export function primoGiorno(): Giorno {
  var d = diario(0, true), u = d[d.length - 1];
  return u ? u.data : todayKey();
}
export function heatmapConsistenza(settimane: number, fine?: Giorno) {
  /* celle = XP del giorno, ultime N settimane concluse a oggi */
  var s = load();
  var giorni = settimane * 7;
  return giorniFino(giorni, fine).map(function (k) {
    return { data: k, valore: s.xpPerGiorno[k] || 0 };
  });
}

export function minutiSettimanaPerArea(quanti?: number, fine?: Giorno) {
  var s = load();
  var giorni = giorniFino(quanti || 7, fine);
  return s.aree.filter(function (a) { return s.areeAttive.indexOf(a.id) >= 0; }).map(function (a) {
    var tot = 0;
    giorni.forEach(function (k) { tot += minutiDi(k)[a.id] || 0; });
    return { area: a, minuti: tot };
  });
}

export function mediaValutazioneArea(areaId: string, giorni: number) {
  var vals = serieValutazioni(areaId, giorni).filter(function (p) { return p.valore !== null; });
  if (!vals.length) return null;
  return vals.reduce(function (x, p) { return x + (p.valore || 0); }, 0) / vals.length;
}
