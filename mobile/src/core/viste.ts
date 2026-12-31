/* LOGICA PURA DELLE VISTE — portata 1:1 da `src/app/viste/` e `src/app/tempo.ts`. */
import type { ApiLM, CosaAdesso, VoceAdesso } from './dati/dati';
import type { NomeSegno } from './icone';
import type { Giorno, Mancata, Ora, PassoDi, Pasto } from './tipi/stato';

export const GIORNI_ORD = [1, 2, 3, 4, 5, 6, 0] as const;
export const GIORNI_NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
export const GIORNI_BREVE = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
export const MESI_NOMI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export function fmtMin(m: number): string {
  const n = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

export function fmtOre(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h ? `${h}h` : ''}${h && m ? ' ' : ''}${m ? `${m}m` : h ? '' : '0m'}`;
}

export function minOf(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const p = String(hhmm).split(':');
  return +(p[0] || 0) * 60 + +(p[1] || 0);
}

export function etichettaGiorno(lm: ApiLM, k: Giorno): string {
  const t = lm.todayKey();
  if (k === t) return 'Oggi';
  if (k === lm.addDays(t, -1)) return 'Ieri';
  if (k === lm.addDays(t, 1)) return 'Domani';
  const g = lm.weekdayShort(k);
  return `${g.charAt(0).toUpperCase() + g.slice(1)} ${lm.fmtShort(k)}`;
}

export function scadInfo(lm: ApiLM, scad: Giorno): { d: number; testo: string; ritardo: boolean; oggi: boolean } {
  const d = lm.daysBetween(lm.todayKey(), scad);
  if (d < 0) return { d, testo: d === -1 ? 'ieri' : `${-d} giorni fa`, ritardo: true, oggi: false };
  if (d === 0) return { d, testo: 'oggi', ritardo: false, oggi: true };
  if (d === 1) return { d, testo: 'domani', ritardo: false, oggi: false };
  return { d, testo: `tra ${d} giorni`, ritardo: false, oggi: false };
}

export const DURATE: { v: number | null; t: string }[] = [
  { v: null, t: 'Nessuna' },
  { v: 5, t: '5 min' },
  { v: 10, t: '10 min' },
  { v: 15, t: '15 min' },
  { v: 20, t: '20 min' },
  { v: 25, t: '25 min' },
  { v: 30, t: '30 min' },
  { v: 45, t: '45 min' },
  { v: 60, t: '1 h' },
  { v: 90, t: '1 h 30' },
  { v: 120, t: '2 h' },
  { v: 150, t: '2 h 30' },
  { v: 180, t: '3 h' },
  { v: 240, t: '4 h' },
];

/* ---------------------------------------------------------------- ADESSO */
function distanza(q: number, prima: string, dopo: string): string {
  if (q <= 0 || q > 12 * 60) return '';
  const ore = Math.round(q / 60);
  return `, ${prima}${q < 60 ? `${q} minuti` : ore === 1 ? 'un’ora' : `${ore} ore`}${dopo}`;
}

export interface StatoScena {
  parola: string;
  dett: string;
  cls: 'ora' | 'ritardo' | 'dopo' | 'mit' | 'libera';
  barra: 'scelta' | 'corso' | 'ritardo' | 'dopo' | 'punto' | 'libera';
  quota: number;
  ico: NomeSegno | null;
}

export function statoScena(lm: ApiLM, a: CosaAdesso, q: VoceAdesso): StatoScena {
  const ora = lm.oraDelGiorno();
  const da = a.min ?? 0;
  const fine = a.fine ?? 0;
  switch (a.stato) {
    case 'scelta':
      return { parola: 'Scelta da te', dett: a.min != null ? `In programma alle ${fmtMin(da)}` : 'Quando vuoi', cls: 'ora', barra: 'scelta', quota: 1, ico: 'scelto' };
    case 'corso':
      return {
        parola: 'Adesso',
        dett: `${fmtMin(da)} → ${fmtMin(fine)} · restano ${Math.max(0, fine - ora)} min`,
        cls: 'ora',
        barra: 'corso',
        ico: 'adesso',
        quota: Math.max(0.02, Math.min(1, (ora - da) / Math.max(1, fine - da))),
      };
    case 'ritardo':
      return { parola: 'In ritardo', dett: `Prevista alle ${fmtMin(da)}${distanza(ora - fine, '', ' fa')}`, cls: 'ritardo', barra: 'ritardo', quota: 1, ico: 'avviso' };
    case 'programmata':
      return {
        parola: 'Più tardi',
        dett: `Alle ${fmtMin(da)}${q.durata ? ` · ${q.durata} min` : ''}${distanza(da - ora, 'tra ', '')}`,
        cls: 'dopo',
        barra: q.durata ? 'dopo' : 'punto',
        quota: 0,
        ico: 'clock',
      };
    default:
      return q.mit
        ? { parola: 'La più importante', dett: 'da fare prima delle altre', cls: 'mit', barra: 'libera', quota: 0, ico: 'star' }
        : { parola: 'Quando vuoi', dett: 'Nessun orario', cls: 'libera', barra: 'libera', quota: 0, ico: null };
  }
}

export function cosaAdesso(lm: ApiLM, fuocoScelto: string | null): CosaAdesso {
  const pin = fuocoScelto ? lm.vociDiAdesso(lm.todayKey()).find((a) => a.id === fuocoScelto) : null;
  if (pin) {
    return { azione: pin, stato: 'scelta', min: pin.ora ? minOf(pin.ora) : null, fine: null };
  }
  return lm.azioneAdesso();
}

/* --------------------------------------------------------------- GIORNATA */
export interface Nodo {
  tipo: 'pasto' | 'abitudine' | 'azione';
  min: number | null;
  ora: Ora | null;
  dur: number | null;
  id?: string;
  pastoId?: string;
  nome?: string;
  testo?: string;
  areaId?: string;
  mit?: boolean;
  done?: boolean;
  fatto?: boolean;
  mancata?: Mancata | null;
  passoDi?: PassoDi | null;
  streak?: number;
  icona?: NomeSegno;
  esterno?: string;
}

export interface Disposto {
  e: Nodo;
  start: number;
  end: number;
  col: number;
  ncols: number;
}

export interface NodiDelGiorno {
  k: Giorno;
  isToday: boolean;
  wake: number;
  sleep: number;
  sveglia: Ora;
  sonno: Ora;
  sonnoRoutine: Ora;
  pasti: Pasto[];
  dalRegistro: boolean;
  placed: Nodo[];
  tray: Nodo[];
}

export function nodiGiorno(lm: ApiLM, k: Giorno): NodiDelGiorno {
  const s = lm.load();
  const r = lm.ritmoDi(k);
  const isToday = k === lm.todayKey();
  const placed: Nodo[] = [];
  const tray: Nodo[] = [];

  (r.pasti || []).forEach((p) => {
    if (p.fatto === false) return;
    if (p.ora) {
      placed.push({
        tipo: 'pasto',
        min: minOf(p.ora),
        ora: p.ora,
        dur: p.durata || 30,
        nome: p.nome,
        pastoId: p.id,
        fatto: p.fatto ?? undefined,
        icona: /colaz|coffee|breakfast/i.test(`${p.id || ''} ${p.nome}`) ? 'coffee' : 'utensils',
      });
    }
  });
  s.abitudini.forEach((h) => {
    if (!lm.abitudinePrevista(h, k)) return;
    const oraH = lm.oraAbitudine(h, k);
    const e: Nodo = {
      tipo: 'abitudine',
      min: minOf(oraH),
      ora: oraH,
      dur: h.durata || null,
      id: h.id,
      testo: h.testo,
      areaId: h.areaId,
      fatto: !!h.fatti[k],
      streak: isToday ? lm.streakAbitudine(h) : 0,
    };
    (e.min == null ? tray : placed).push(e);
  });
  lm.azioniDelGiorno(k).forEach((a) => {
    const e: Nodo = {
      tipo: 'azione',
      min: minOf(a.ora),
      ora: a.ora,
      dur: a.durata || null,
      id: a.id,
      testo: a.testo,
      areaId: a.areaId,
      mit: a.mit,
      done: a.done,
      mancata: a.mancata || null,
      passoDi: a.passoDi,
      esterno: a.esterno ? a.esterno.prov : undefined,
    };
    (e.min == null ? tray : placed).push(e);
  });
  placed.sort((a, b) => (a.min ?? 0) - (b.min ?? 0));
  return {
    k,
    isToday,
    wake: minOf(r.sveglia) ?? 450,
    sleep: minOf(r.sonnoRoutine) ?? 1410,
    sveglia: r.sveglia,
    sonno: r.sonno,
    sonnoRoutine: r.sonnoRoutine,
    pasti: r.pasti || [],
    dalRegistro: !!r.dalRegistro,
    placed,
    tray,
  };
}

export function disponiBlocchi(placed: Nodo[]): Disposto[] {
  const items: Disposto[] = placed.map((e) => {
    const st = e.min ?? 0;
    return { e, start: st, end: st + (e.dur || 30), col: 0, ncols: 1 };
  });
  items.sort((a, b) => a.start - b.start || a.end - b.end);
  const gruppi: Disposto[][] = [];
  let cur: Disposto[] = [];
  let curEnd = -1;
  items.forEach((it) => {
    if (cur.length && it.start >= curEnd) {
      gruppi.push(cur);
      cur = [];
      curEnd = -1;
    }
    cur.push(it);
    curEnd = Math.max(curEnd, it.end);
  });
  if (cur.length) gruppi.push(cur);
  gruppi.forEach((g) => {
    const cols: number[] = [];
    g.forEach((it) => {
      let piazzato = false;
      for (let c = 0; c < cols.length; c++) {
        if (it.start >= (cols[c] ?? 0)) {
          cols[c] = it.end;
          it.col = c;
          piazzato = true;
          break;
        }
      }
      if (!piazzato) {
        it.col = cols.length;
        cols.push(it.end);
      }
    });
    g.forEach((it) => {
      it.ncols = cols.length;
    });
  });
  return items;
}

export interface Asse {
  gs: number;
  ge: number;
  wake: number;
  bed: number;
  alto: number;
  y: (m: number) => number;
  effettivo: (m: number) => number;
}

export function asseDi(d: Pick<NodiDelGiorno, 'wake' | 'sleep' | 'placed'>, pxh: number): Asse {
  const wake = d.wake;
  const bed = d.sleep <= wake ? d.sleep + 1440 : d.sleep;
  const effettivo = (m: number) => (bed > 1440 && m < wake ? m + 1440 : m);
  let lo = wake;
  let hi = bed;
  d.placed.forEach((b) => {
    const st = effettivo(b.min ?? 0);
    lo = Math.min(lo, st);
    hi = Math.max(hi, st + (b.dur || 30));
  });
  const gs = Math.floor(lo / 60) * 60;
  const ge = Math.max(gs + 60, Math.ceil(hi / 60) * 60);
  return { gs, ge, wake, bed, alto: ((ge - gs) / 60) * pxh, y: (m) => ((m - gs) / 60) * pxh, effettivo };
}

/* ---------------------------------------------------------------- RITUALI */
export type RitualeId = 'mattina' | 'registro' | 'checkin' | 'sera' | 'settimana';
export interface RitualeDef { id: RitualeId; ico: NomeSegno; nome: string }

export const RITUALI: RitualeDef[] = [
  { id: 'mattina', ico: 'sun', nome: 'Piano del giorno' },
  { id: 'registro', ico: 'ritmo', nome: 'Sonno e pasti' },
  { id: 'checkin', ico: 'polso', nome: 'Check-in' },
  { id: 'sera', ico: 'moon', nome: 'Fine giornata' },
  { id: 'settimana', ico: 'bilancio', nome: 'Bilancio della settimana' },
];

export const DOMANDE_CHECKIN: { id: 'energia' | 'focus' | 'umore'; eti: string; ico: NomeSegno; domanda: string; ancore: string[] }[] = [
  { id: 'energia', eti: 'Energia', ico: 'batteria', domanda: 'Quanta energia hai?', ancore: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'] },
  { id: 'focus', eti: 'Concentrazione', ico: 'mirino', domanda: 'Quanto riesci a concentrarti?', ancore: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'] },
  { id: 'umore', eti: 'Umore', ico: 'smile', domanda: 'Come ti senti?', ancore: ['molto basso', 'basso', 'normale', 'buono', 'molto buono'] },
];

export function ritualeDellOra(): 'mattina' | 'checkin' | 'sera' {
  const ora = new Date().getHours();
  return ora < 12 ? 'mattina' : ora >= 19 ? 'sera' : 'checkin';
}

export function statoRituale(lm: ApiLM, id: string): { fatto: boolean; testo: string; dett?: string } {
  const s = lm.load();
  const t = lm.todayKey();
  if (id === 'mattina') {
    if (s.pianoMattina[t]) return { fatto: true, testo: 'fatto' };
    const n = lm.azioniDiOggi().length;
    return { fatto: false, testo: 'da fare', dett: n ? `${n} di 3` : '' };
  }
  if (id === 'registro') {
    const g = s.ritmoGiorno[t] || {};
    const nottePronta = !!(g.sveglia || g.sonno);
    const pasti = lm.ritmoDi(t).pasti || [];
    const risposti = pasti.filter((pa) => pa.fatto === true || pa.fatto === false).length;
    const quante = (nottePronta ? 1 : 0) + risposti;
    const tutte = 1 + pasti.length;
    return { fatto: quante >= tutte, testo: quante >= tutte ? 'fatto' : 'da compilare', dett: quante >= tutte ? '' : `${quante} di ${tutte}` };
  }
  if (id === 'checkin') {
    const q = s.checkins.filter((c) => c.data === t).length;
    return { fatto: q > 0, testo: q > 0 ? 'fatto' : 'da fare', dett: q > 1 ? `${q} oggi` : '' };
  }
  if (id === 'sera') {
    return s.reviewSera[t] ? { fatto: true, testo: 'fatto' } : { fatto: false, testo: 'da fare' };
  }
  const wk = lm.weekKey(t);
  return s.reviewSettimana[wk] ? { fatto: true, testo: 'fatto' } : { fatto: false, testo: 'da fare' };
}
