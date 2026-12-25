/* LA GIORNATA: i conti. Che cosa c'è in un giorno, dove va un blocco, spostarsi
   nel tempo. La disegna schermi/giornata/. */
import { LM } from '../../dati/dati';
import { giorno as comeGiorno, ora as comeOra } from '../../tipi/stato';
import type { Giorno, Ora } from '../../tipi/stato';
import { render } from '../app';
import { apriFoglio } from '../iscrizioni';
import { toast } from '../messaggi';
import { schermo } from '../stato';
import type { Disposto, NodiDelGiorno, Nodo, Orizzonte } from '../stato';
import { etichettaGiorno, fmtMin } from '../tempo';

export function minOf(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const p = String(hhmm).split(':');
  return (+(p[0] || 0)) * 60 + (+(p[1] || 0));
}
/* L'ORA DI UN RITMO C'È SEMPRE. `RITMO_DEFAULT` la mette e `normalizza` la
   difende, quindi `minOf` su quella non torna mai niente. Questa funzione dice
   quel «sempre» una volta, invece di far controllare il niente a ogni conto
   della griglia — e se un giorno un ritmo arrivasse senza sveglia, la
   mezzanotte è la risposta meno sorprendente di un asse che collassa. */
function minDi(o: Ora): number { return minOf(o) ?? 0; }

/* scaletta di durate ampia: dai 5 minuti (una micro-azione per partire) alle
   8 ore (una giornata di lavoro), così nessuno deve arrotondare per forza */
export const DURATE: { v: number | ''; t: string }[] = [{ v: '', t: 'Nessuna' },
  { v: 5, t: '5 min' }, { v: 10, t: '10 min' }, { v: 15, t: '15 min' }, { v: 20, t: '20 min' },
  { v: 25, t: '25 min' }, { v: 30, t: '30 min' }, { v: 45, t: '45 min' }, { v: 60, t: '1 h' },
  { v: 90, t: '1 h 30' }, { v: 120, t: '2 h' }, { v: 150, t: '2 h 30' }, { v: 180, t: '3 h' },
  { v: 240, t: '4 h' }, { v: 300, t: '5 h' }, { v: 360, t: '6 h' }, { v: 480, t: '8 h' }];

/* eventi di un giorno qualsiasi (per giorno/settimana/mese) */
export function nodiGiorno(k: Giorno): NodiDelGiorno {
  k = k || LM.todayKey();
  var s = LM.load();
  var r = LM.ritmoDi(k);
  var isToday = k === LM.todayKey();
  const placed: Nodo[] = [], tray: Nodo[] = [];
  (r.pasti || []).forEach(function (p) {
    /* `fatto` arriva dal resoconto della sera: un pasto saltato non ha
       occupato tempo, quindi dalla giornata sparisce. Il dato resta nel
       registro, che è dove lo si legge e dove lo si può cambiare. */
    if (p.fatto === false) return;
    if (p.ora) placed.push({ tipo: 'pasto', min: minOf(p.ora), ora: p.ora, dur: p.durata || 30, nome: p.nome, pastoId: p.id, fatto: p.fatto ?? undefined, icona: /colaz|coffee|breakfast/i.test((p.id || '') + ' ' + p.nome) ? 'coffee' : 'utensils' });
  });
  s.abitudini.forEach(function (h) {
    if (!LM.abitudinePrevista(h, k)) return;
    const oraH = LM.oraAbitudine(h, k);
    const e: Nodo = { tipo: 'abitudine', min: minOf(oraH), ora: oraH, dur: h.durata || null, id: h.id, testo: h.testo, areaId: h.areaId, fatto: !!h.fatti[k], streak: isToday ? LM.streakAbitudine(h) : 0 };
    (e.min == null ? tray : placed).push(e);
  });
  LM.azioniDelGiorno(k).forEach(function (a) {
    const e: Nodo = { tipo: 'azione', min: minOf(a.ora), ora: a.ora, dur: a.durata || null, id: a.id, testo: a.testo, areaId: a.areaId, mit: a.mit, done: a.done, mancata: a.mancata || null, passoDi: a.passoDi, esterno: a.esterno ? a.esterno.prov : undefined };
    (e.min == null ? tray : placed).push(e);
  });
  /* qui dentro l'ora c'è per costruzione: chi non ce l'ha è finito nel
     vassoio due righe sopra */
  placed.sort(function (a, b) { return (a.min ?? 0) - (b.min ?? 0); });
  /* wake = risveglio di stamattina (inizio della veglia); sleep = fine della
     giornata sul grafico = ora di andare a letto della ROUTINE (stanotte è un
     piano, non un fatto). sonno/sveglia restano i valori registrati (il
     resoconto della notte passata) per il pannello e per "quanto ho dormito". */
  return { k: k, isToday: isToday, wake: minDi(r.sveglia), sleep: minDi(r.sonnoRoutine), sveglia: r.sveglia, sonno: r.sonno, sonnoRoutine: r.sonnoRoutine, pasti: r.pasti, dalRegistro: r.dalRegistro, placed: placed, tray: tray };
}
/* dispone i blocchi che si sovrappongono in colonne affiancate */
export function disponiBlocchi(placed: Nodo[]): Disposto[] {
  /* qui arrivano solo i nodi PIAZZATI, cioè quelli che hanno un'ora:
     `nodiGiorno` manda gli altri nel vassoio. `?? 0` è quel confine. */
  const items: Disposto[] = placed.map(function (e) {
    const st = e.min ?? 0;
    return { e: e, start: st, end: st + (e.dur || 30) };
  });
  items.sort(function (a, b) { return a.start - b.start || a.end - b.end; });
  const gruppi: Disposto[][] = [];
  let cur: Disposto[] = [], curEnd = -1;
  items.forEach(function (it) {
    if (cur.length && it.start >= curEnd) { gruppi.push(cur); cur = []; curEnd = -1; }
    cur.push(it); curEnd = Math.max(curEnd, it.end);
  });
  if (cur.length) gruppi.push(cur);
  gruppi.forEach(function (g) {
    const cols: number[] = [];
    g.forEach(function (it) {
      let piazzato = false;
      for (let c = 0; c < cols.length; c++) {
        if (it.start >= (cols[c] ?? 0)) { cols[c] = it.end; it.col = c; piazzato = true; break; }
      }
      if (!piazzato) { it.col = cols.length; cols.push(it.end); }
    });
    g.forEach(function (it) { it.ncols = cols.length; });
  });
  return items;
}

/* l'asse di una griglia: da che ora a che ora, e a che altezza sta un minuto.
   Se si va a letto dopo mezzanotte la notte scavalla le 24 ore: l'asse resta
   monotòno invece di andare in negativo. La finestra contiene il sonno E ogni
   blocco: niente finisce fuori dalla griglia. */
export interface Asse { gs: number; ge: number; wake: number; bed: number; alto: number; y: (m: number) => number; effettivo: (m: number) => number }
export function asseDi(d: Pick<NodiDelGiorno, 'wake' | 'sleep' | 'placed'>, pxh: number): Asse {
  const wake = d.wake, bed = d.sleep <= wake ? d.sleep + 1440 : d.sleep;
  const effettivo = (m: number) => (bed > 1440 && m < wake ? m + 1440 : m);
  let lo = wake, hi = bed;
  d.placed.forEach((b) => { const st = effettivo(b.min ?? 0); lo = Math.min(lo, st); hi = Math.max(hi, st + (b.dur || 30)); });
  const gs = Math.floor(lo / 60) * 60, ge = Math.max(gs + 60, Math.ceil(hi / 60) * 60);
  return { gs, ge, wake, bed, alto: (ge - gs) / 60 * pxh, y: (m) => (m - gs) / 60 * pxh, effettivo };
}

/* l'ora del punto in cui si lascia una cosa, ai quindici minuti */
export function oraNelPunto(griglia: HTMLElement, y: number): Ora | null {
  const gs = +(griglia.getAttribute('data-gs') || ''), pxh = +(griglia.getAttribute('data-pxh') || '');
  if (isNaN(gs) || !pxh) return null;
  const alto = griglia.getBoundingClientRect().top;
  return comeOra(fmtMin(Math.max(0, Math.round((gs + (y - alto) / pxh * 60) / 15) * 15) % 1440));
}

/* lasciare una cosa su un giorno (settimana): cambia il giorno e, se è caduta
   sulla griglia delle ore, anche l'orario */
export function spostaSuGiorno(id: string, bersaglio: HTMLElement, _x?: number, y?: number): void {
  const quale = bersaglio.getAttribute('data-drop-giorno');
  if (!quale) return;
  const g = comeGiorno(quale), griglia = bersaglio.querySelector<HTMLElement>('[data-pxh]') || bersaglio.closest<HTMLElement>('[data-pxh]');
  if (id.indexOf('ab:') === 0) {
    const [, hid, da] = id.split(':'), ora = quale === da && griglia && y != null ? oraNelPunto(griglia, y) : null;
    if (!ora) { toast('Di un’abitudine puoi cambiare solo l’ora, non il giorno.', 0, 'calendar'); return; }
    LM.spostaAbitudineIlGiorno(hid || '', g, ora);
    toast(etichettaGiorno(g) + ', ' + ora, 0, 'clock');
    render(); return;
  }
  let ora: Ora | null = null;
  if (griglia && y != null) {
    const r = griglia.getBoundingClientRect();
    if (y >= r.top && y <= r.bottom) ora = oraNelPunto(griglia, y);
    if (ora) LM.setOraAzione(id, ora);
  }
  if (!LM.spostaAzione(id, g) && !ora) return;
  toast('Attività spostata a ' + etichettaGiorno(g).toLowerCase() + (ora ? ', ' + ora : ''), 0, 'calendar');
  render();
}

/* Il pannellino di UNA cosa della giornata: spunta, orario, durata, area. */
export function apriItemGiornata(k: Giorno, id: string, tipo: 'azione' | 'abitudine', spuntabile = true): void {
  const d = nodiGiorno(k), e = d.placed.concat(d.tray).find((x) => x.id === id);
  if (e) apriFoglio(e.testo || '', 'voce-giornata', { k, id, tipo, spuntabile });
}

export function spostaAncora(k: Giorno, orizz: Orizzonte, n: number): Giorno {
  const p = k.split('-');
  const anno = +(p[0] || 0), mese = +(p[1] || 1) - 1;
  let d: Date;
  if (orizz === 'giorno') return LM.addDays(k, n);
  if (orizz === 'settimana') return LM.addDays(k, n * 7);
  if (orizz === 'mese') { d = new Date(anno, mese + n, 1); }
  else { d = new Date(anno + n, mese, 1); }
  return comeGiorno(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2));
}
export function setOrizzonte(o: Orizzonte, ancora?: Giorno): void {
  schermo.giornataOrizzonte = o;
  if (ancora) schermo.giornataAncora = ancora;
  render();
  /* un'altra vista comincia dall'alto, con le sue intestazioni in vista */
  if (o !== 'giorno') window.scrollTo(0, 0);
}

/* il RITMO DI BASE: sonno, sveglia, pasti. Vale per i giorni che non hanno un
   registro proprio. */
export function apriRitmo(): void { apriFoglio('Sonno e pasti', 'ritmo', {}); }
