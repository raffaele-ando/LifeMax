/* IL TIMER DI LIFEMAX — 4 modi: avvio (5+25), blocco (25), pomodoro (25/5), libero.
   Tutto e' salvato in istanti assoluti nei dati (`LM`), cosi' chiudere l'app non
   perde mai il conto alla rovescia. */
import type { ApiLM } from './dati/dati';
import type { NomeSegno } from './icone';
import type { ImpostazioniTimer, Timer as TimerVivo } from './tipi/stato';
import { cancellaNotificaTimer, programmaNotificaTimer } from './notifiche';

export type NomeTimer = 'avvio' | 'blocco' | 'pomodoro' | 'libero';

export interface TipoTimer {
  nome: string;
  min: number;
  ico: NomeSegno;
  dice: string;
  eti?: string;
  poi?: number;
  pausa?: number;
}

export const TIPI_TIMER: Record<NomeTimer, TipoTimer> = {
  avvio: {
    nome: 'Avvio rapido',
    min: 5,
    eti: '5 min',
    ico: 'play',
    poi: 25,
    dice: '5 minuti, poi altri 25 in automatico.',
  },
  blocco: {
    nome: 'Sessione',
    min: 25,
    eti: '25 min',
    ico: 'sessione',
    dice: 'Un tempo di lavoro con una durata fissa.',
  },
  pomodoro: {
    nome: 'Pomodoro',
    min: 25,
    pausa: 5,
    ico: 'pomodoro',
    dice: '25 minuti di lavoro e 5 di pausa, a ripetizione.',
  },
  libero: {
    nome: 'Cronometro',
    min: 0,
    ico: 'cronometro',
    dice: 'Conta il tempo finché non lo fermi.',
  },
};

export function tipiTimer(lm: ApiLM): Record<NomeTimer, TipoTimer> {
  const r = (lm.load().profilo.timer || {}) as ImpostazioniTimer;
  const n = (v: number | undefined, d: number): number => (typeof v === 'number' && v > 0 ? v : d);
  const avvio = n(r.avvio, 5);
  const poi = n(r.poi, 25);
  const blocco = n(r.blocco, 25);
  const pom = n(r.pomodoro, 25);
  const pausa = n(r.pausa, 5);
  return {
    avvio: { ...TIPI_TIMER.avvio, min: avvio, poi, eti: `${avvio} min`, dice: `${avvio} minuti, poi altri ${poi}.` },
    blocco: { ...TIPI_TIMER.blocco, min: blocco, eti: `${blocco} min` },
    pomodoro: { ...TIPI_TIMER.pomodoro, min: pom, pausa, dice: `${pom} minuti di lavoro e ${pausa} di pausa, a ripetizione.` },
    libero: TIPI_TIMER.libero,
  };
}

export function pausaDopo(lm: ApiLM, ciclo: number): number {
  const r = (lm.load().profilo.timer || {}) as ImpostazioniTimer;
  const corta = r.pausa && r.pausa > 0 ? r.pausa : 5;
  const lunga = r.pausaLunga && r.pausaLunga > 0 ? r.pausaLunga : 0;
  return lunga && ciclo % 4 === 0 ? lunga : corta;
}

export function timerResta(t: TimerVivo | null, now = Date.now()): number {
  if (!t) return 0;
  if (t.inPausa) return Math.max(0, (t.pausaFine || 0) - now);
  const ora = t.fermoDa || now;
  if (t.tipo === 'libero') return Math.max(0, ora - t.inizio);
  return Math.max(0, t.fine - ora);
}

export function timerProgresso(t: TimerVivo | null, now = Date.now()): number {
  if (!t) return 0;
  if (t.tipo === 'libero') return ((timerResta(t, now) / 1000) % 60) / 60;
  if (t.inPausa) {
    const tot = Math.max(1, (t.pausaFine || 0) - (t.fine || now));
    return Math.min(1, Math.max(0, 1 - timerResta(t, now) / tot));
  }
  const tot = Math.max(1, (t.durata || 25) * 60000);
  return Math.min(1, Math.max(0, 1 - timerResta(t, now) / tot));
}

export function fmtCrono(ms: number): string {
  const tot = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(tot / 3600);
  const m = Math.floor((tot % 3600) / 60);
  const s = tot % 60;
  const pad = (x: number) => (x < 10 ? `0${x}` : `${x}`);
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function avviaTimer(
  lm: ApiLM,
  opts: { tipo: NomeTimer; azioneId?: string | null; areaId?: string | null; testo?: string; minuti?: number },
): TimerVivo {
  const tipi = tipiTimer(lm);
  const T = tipi[opts.tipo];
  const min = opts.tipo === 'libero' ? 0 : Math.max(1, Math.round(opts.minuti || T.min || 25));
  const now = Date.now();
  const t: TimerVivo = {
    azioneId: opts.azioneId ?? null,
    areaId: opts.areaId ?? null,
    tipo: opts.tipo,
    testo: opts.testo || '',
    inizio: now,
    fine: opts.tipo === 'libero' ? now : now + min * 60000,
    durata: min,
    ciclo: 1,
    inPausa: false,
    fermatoA: 0,
    fermoDa: 0,
    dispositivo: lm.idDispositivo(),
  };
  lm.avviaTimerDati(t);
  if (opts.tipo !== 'libero') {
    void programmaNotificaTimer(
      t.fine,
      opts.tipo === 'avvio' ? 'Avvio completato' : 'Timer terminato',
      t.testo || 'Il blocco di concentrazione è finito.',
    );
  }
  return t;
}

export function sospendiTimer(lm: ApiLM): void {
  const t = lm.timerVivo();
  if (!t || t.fermoDa || t.inPausa) return;
  lm.aggiornaTimerDati({ fermoDa: Date.now() });
  void cancellaNotificaTimer();
}

export function riprendiTimer(lm: ApiLM): void {
  const t = lm.timerVivo();
  if (!t || !t.fermoDa) return;
  const fermo = Math.max(0, Date.now() - t.fermoDa);
  const nuovoFine = t.tipo === 'libero' ? t.fine : t.fine + fermo;
  lm.aggiornaTimerDati({
    inizio: t.inizio + fermo,
    fine: nuovoFine,
    fermoDa: 0,
  });
  if (t.tipo !== 'libero') {
    void programmaNotificaTimer(nuovoFine, 'Timer terminato', t.testo || 'Il blocco di concentrazione è finito.');
  }
}

export function pausaSaltata(lm: ApiLM): void {
  const t = lm.timerVivo();
  if (!t || !t.inPausa) return;
  const min = tipiTimer(lm).pomodoro.min;
  const now = Date.now();
  const fine = now + min * 60000;
  lm.aggiornaTimerDati({
    inPausa: false,
    pausaFine: 0,
    inizio: now,
    fine,
    durata: min,
    ciclo: (t.ciclo || 1) + 1,
    fermoDa: 0,
  });
  void programmaNotificaTimer(fine, 'Blocco finito', t.testo || 'Tempo di una pausa breve.');
}

export function chiudiESalvaMinuti(lm: ApiLM, completaAzione = false): number {
  const t = lm.timerVivo();
  if (!t) return 0;
  void cancellaNotificaTimer();
  const now = t.fermoDa || Date.now();
  let minuti = 0;
  if (!t.inPausa) {
    const msTrascorsi = Math.max(0, Math.min(now, t.tipo === 'libero' ? now : t.fine) - t.inizio);
    minuti = Math.floor(msTrascorsi / 60000);
    if (minuti === 0 && msTrascorsi >= 20000) minuti = 1;
    if (minuti > 0) {
      const areaId = t.areaId || (t.azioneId ? lm.load().azioni.find((a) => a.id === t.azioneId)?.areaId : undefined) || lm.load().aree[0]?.id || 'studio';
      lm.registraSessione({
        id: `ses-${t.inizio}`,
        azioneId: t.azioneId || null,
        areaId,
        minuti,
        testo: t.testo || '',
        tipo: t.tipo,
        inizio: t.inizio,
      });
    }
  }
  const azId = t.azioneId;
  lm.fermaTimerDati();
  if (completaAzione && azId) {
    lm.completaAzione(azId);
  }
  return minuti;
}

export function verificaScadenzaTimer(lm: ApiLM, onEvento: (msg: string) => void): void {
  const t = lm.timerVivo();
  if (!t || t.fermoDa || t.tipo === 'libero') return;
  const now = Date.now();
  if (t.inPausa) {
    if (t.pausaFine && now >= t.pausaFine) {
      const min = tipiTimer(lm).pomodoro.min;
      const fine = now + min * 60000;
      lm.aggiornaTimerDati({
        inPausa: false,
        pausaFine: 0,
        inizio: now,
        fine,
        durata: min,
        ciclo: (t.ciclo || 1) + 1,
      });
      void programmaNotificaTimer(fine, 'Blocco finito', t.testo || 'Tempo di una pausa.');
      onEvento('Pausa finita. Nuovo blocco avviato.');
    }
    return;
  }
  if (now >= t.fine) {
    const areaId = t.areaId || (t.azioneId ? lm.load().azioni.find((a) => a.id === t.azioneId)?.areaId : undefined) || lm.load().aree[0]?.id || 'studio';
    const min = Math.max(1, t.durata || 25);
    lm.registraSessione({
      id: `ses-${t.inizio}`,
      azioneId: t.azioneId || null,
      areaId,
      minuti: min,
      testo: t.testo || '',
      tipo: t.tipo,
      inizio: t.inizio,
    });
    if (t.tipo === 'avvio') {
      const poi = tipiTimer(lm).avvio.poi || 25;
      const fine = now + poi * 60000;
      lm.aggiornaTimerDati({
        tipo: 'blocco',
        inizio: now,
        fine,
        durata: poi,
        daAvvio: true,
      });
      void programmaNotificaTimer(fine, 'Sessione finita', t.testo || 'Blocco completato.');
      onEvento(`Primi ${min} min salvati. Si continua per ${poi} min.`);
    } else if (t.tipo === 'pomodoro') {
      const pausa = pausaDopo(lm, t.ciclo || 1);
      const pFine = now + pausa * 60000;
      lm.aggiornaTimerDati({
        inPausa: true,
        pausaFine: pFine,
        fine: now,
      });
      void programmaNotificaTimer(pFine, 'Pausa finita', 'Pronto per il prossimo blocco?');
      onEvento(`Blocco completato (+${min} min). Pausa di ${pausa} min.`);
    } else {
      lm.fermaTimerDati();
      void cancellaNotificaTimer();
      onEvento(`Sessione completata (+${min} min).`);
    }
  }
}
