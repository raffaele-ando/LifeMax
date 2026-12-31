/* CONTESTO GLOBALE DELL'APP MOBILE — supporta tutte le schermate e tutti i 28 fogli. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import type { ApiLM } from './dati/dati';
import type { NomeSegno } from './icone';
import type { Giorno, Stato, Timer as TimerVivo } from './tipi/stato';
import { subscribeEvent } from './poly';
import { verificaScadenzaTimer } from './timer';

export type PortaId = 'oggi' | 'inbox' | 'plancia' | 'profilo';
export type SubOggi = 'adesso' | 'giornata' | 'rituali';
export type SubInbox = 'sistemare' | 'dafare' | 'abitudini';
export type SubPlancia = 'riepilogo' | 'scoperte' | 'diario' | 'aree' | 'andamento' | 'scienza';

export type SheetState =
  | { tipo: 'impostazioni' }
  | { tipo: 'aspetto' }
  | { tipo: 'imp-timer' }
  | { tipo: 'sessioni' }
  | { tipo: 'musica' }
  | { tipo: 'timer'; azioneId?: string | null; areaId?: string | null; testo?: string; cambia?: boolean }
  | { tipo: 'scheda'; id: string; isAbitudine?: boolean }
  | { tipo: 'abitudine'; id?: string }
  | { tipo: 'da-abitudine'; id: string }
  | { tipo: 'quando-passo'; bid: string; sid: string }
  | { tipo: 'mancata'; id: string; testo: string }
  | { tipo: 'voce-giornata'; k: Giorno; id: string; voceTipo: 'azione' | 'abitudine'; spuntabile?: boolean }
  | { tipo: 'filtri' }
  | { tipo: 'menu' }
  | { tipo: 'aree' }
  | { tipo: 'ritmo' }
  | { tipo: 'sonno' }
  | { tipo: 'pasti' }
  | { tipo: 'checkin' }
  | { tipo: 'review' }
  | { tipo: 'lezione'; id?: string; preTesto?: string; preVerso?: 'si' | 'no'; preAreaId?: string }
  | { tipo: 'backup' }
  | { tipo: 'esempio' }
  | { tipo: 'promemoria' }
  | { tipo: 'calendari' }
  | { tipo: 'second-brain' }
  | { tipo: 'guida' }
  | { tipo: 'diagnostica' }
  | null;

export interface FiltriBacklog {
  area: string;
  soloInArrivo: boolean;
  soloProgetti: boolean;
  ordina: 'importanza' | 'scadenza' | 'recenti';
}

export interface LezDaProvare {
  id: string;
  testo: string;
  areaId: string | null;
}

export interface ToastMsg {
  id: number;
  testo: string;
  xp?: number;
  ico?: NomeSegno;
  azioneLabel?: string;
  onAzione?: () => void;
}

export interface ConfirmState {
  titolo: string;
  messaggio: string;
  confermaLabel: string;
  pericolo?: boolean;
  onConferma: () => void;
}

export interface LMContextValue {
  lm: ApiLM;
  state: Stato;
  tick: number;
  nowMs: number;
  timerVivo: TimerVivo | null;
  refresh: () => void;

  // Navigazione
  porta: PortaId;
  subOggi: SubOggi;
  subInbox: SubInbox;
  subPlancia: SubPlancia;
  giornataAncora: Giorno;
  ritualeDaAprire: string | null;
  fuocoScelto: string | null;
  altreAperte: boolean;
  filtri: FiltriBacklog;
  lezDaProvare: LezDaProvare | null;

  setPorta: (p: PortaId) => void;
  setSubOggi: (s: SubOggi) => void;
  setSubInbox: (s: SubInbox) => void;
  setSubPlancia: (s: SubPlancia) => void;
  setGiornataAncora: (g: Giorno) => void;
  apriRituale: (id: string) => void;
  consumaRitualeDaAprire: () => void;
  setFuocoScelto: (id: string | null) => void;
  toggleAltreAperte: () => void;
  setFiltri: (patch: Partial<FiltriBacklog>) => void;
  setLezDaProvare: (l: LezDaProvare | null) => void;

  // Modali / Overlay
  sheet: SheetState;
  apriSheet: (s: Exclude<SheetState, null>) => void;
  chiudiSheet: () => void;
  notaRapidaAperta: boolean;
  apriNotaRapida: () => void;
  chiudiNotaRapida: () => void;
  concentrazioneAperta: boolean;
  apriConcentrazione: () => void;
  chiudiConcentrazione: () => void;

  // Feedback
  toast: ToastMsg | null;
  mostraToast: (
    testo: string,
    opts?: { xp?: number; ico?: NomeSegno; azioneLabel?: string; onAzione?: () => void; durataMs?: number },
  ) => void;
  nascondiToast: () => void;
  confirm: ConfirmState | null;
  chiediConferma: (c: ConfirmState) => void;
  chiudiConferma: () => void;
  vibra: (tipo?: 'light' | 'medium' | 'success' | 'warning') => void;
}

const LMContext = createContext<LMContextValue | null>(null);

export function LMProvider({ lm, children }: { lm: ApiLM; children: React.ReactNode }) {
  const [tick, setTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [porta, setPortaRaw] = useState<PortaId>('oggi');
  const [subOggi, setSubOggi] = useState<SubOggi>('adesso');
  const [subInbox, setSubInbox] = useState<SubInbox>(() => (lm.load().inbox.length > 0 ? 'sistemare' : 'dafare'));
  const [subPlancia, setSubPlancia] = useState<SubPlancia>('riepilogo');
  const [giornataAncora, setGiornataAncora] = useState<Giorno>(() => lm.todayKey());
  const [ritualeDaAprire, setRitualeDaAprire] = useState<string | null>(null);
  const [fuocoScelto, setFuocoScelto] = useState<string | null>(null);
  const [altreAperte, setAltreAperte] = useState(false);
  const [filtri, setFiltriRaw] = useState<FiltriBacklog>({
    area: 'tutte',
    soloInArrivo: false,
    soloProgetti: false,
    ordina: 'importanza',
  });
  const [lezDaProvare, setLezDaProvare] = useState<LezDaProvare | null>(null);

  const [sheet, setSheet] = useState<SheetState>(null);
  const [notaRapidaAperta, setNotaRapidaAperta] = useState(false);
  const [concentrazioneAperta, setConcentrazioneAperta] = useState(false);
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastSeq = useRef(0);

  const refresh = useCallback(() => {
    setTick((x) => x + 1);
  }, []);

  useEffect(() => subscribeEvent('lm:change', () => refresh()), [refresh]);

  const mostraToast = useCallback(
    (
      testo: string,
      opts?: { xp?: number; ico?: NomeSegno; azioneLabel?: string; onAzione?: () => void; durataMs?: number },
    ) => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      const id = ++toastSeq.current;
      setToast({
        id,
        testo,
        xp: opts?.xp,
        ico: opts?.ico,
        azioneLabel: opts?.azioneLabel,
        onAzione: opts?.onAzione,
      });
      toastTimer.current = setTimeout(() => {
        setToast((cur) => (cur && cur.id === id ? null : cur));
      }, opts?.durataMs ?? 3600);
    },
    [],
  );

  const nascondiToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const state = lm.load();
  const timerVivo = lm.timerVivo();

  const vibra = useCallback(
    (tipo: 'light' | 'medium' | 'success' | 'warning' = 'light') => {
      if (lm.load().profilo.vibra === 'no') return;
      if (tipo === 'success') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (tipo === 'warning') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      } else if (tipo === 'medium') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    [lm],
  );

  useEffect(() => {
    if (!timerVivo) return;
    const iv = setInterval(() => {
      setNowMs(Date.now());
      verificaScadenzaTimer(lm, (msg) => {
        vibra('success');
        mostraToast(msg, { ico: 'durata', durataMs: 4200 });
        refresh();
      });
    }, 250);
    return () => clearInterval(iv);
  }, [timerVivo, lm, mostraToast, refresh, vibra]);

  const setPorta = useCallback(
    (p: PortaId) => {
      setPortaRaw(p);
      if (p === 'inbox') {
        const hasInbox = lm.load().inbox.length > 0;
        setSubInbox((cur) => (cur === 'sistemare' && !hasInbox ? 'dafare' : cur));
      }
      if (p === 'plancia') {
        setSubPlancia((cur) => (cur === 'diario' ? 'riepilogo' : cur));
      }
    },
    [lm],
  );

  const apriRituale = useCallback((id: string) => {
    if (id === 'checkin') {
      setSheet({ tipo: 'checkin' });
      return;
    }
    setRitualeDaAprire(id);
    setPortaRaw('oggi');
    setSubOggi('rituali');
  }, []);

  const consumaRitualeDaAprire = useCallback(() => {
    setRitualeDaAprire(null);
  }, []);

  const setFiltri = useCallback((patch: Partial<FiltriBacklog>) => {
    setFiltriRaw((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<LMContextValue>(
    () => ({
      lm,
      state,
      tick,
      nowMs,
      timerVivo,
      refresh,
      porta,
      subOggi,
      subInbox,
      subPlancia,
      giornataAncora,
      ritualeDaAprire,
      fuocoScelto,
      altreAperte,
      filtri,
      lezDaProvare,
      setPorta,
      setSubOggi,
      setSubInbox,
      setSubPlancia,
      setGiornataAncora,
      apriRituale,
      consumaRitualeDaAprire,
      setFuocoScelto,
      toggleAltreAperte: () => setAltreAperte((v) => !v),
      setFiltri,
      setLezDaProvare,
      sheet,
      apriSheet: (s) => setSheet(s),
      chiudiSheet: () => setSheet(null),
      notaRapidaAperta,
      apriNotaRapida: () => setNotaRapidaAperta(true),
      chiudiNotaRapida: () => setNotaRapidaAperta(false),
      concentrazioneAperta,
      apriConcentrazione: () => setConcentrazioneAperta(true),
      chiudiConcentrazione: () => setConcentrazioneAperta(false),
      toast,
      mostraToast,
      nascondiToast,
      confirm,
      chiediConferma: (c) => setConfirm(c),
      chiudiConferma: () => setConfirm(null),
      vibra,
    }),
    [
      lm,
      state,
      tick,
      nowMs,
      timerVivo,
      refresh,
      porta,
      subOggi,
      subInbox,
      subPlancia,
      giornataAncora,
      ritualeDaAprire,
      fuocoScelto,
      altreAperte,
      filtri,
      lezDaProvare,
      setPorta,
      apriRituale,
      consumaRitualeDaAprire,
      setFiltri,
      sheet,
      notaRapidaAperta,
      concentrazioneAperta,
      toast,
      mostraToast,
      nascondiToast,
      confirm,
      vibra,
    ],
  );

  return <LMContext.Provider value={value}>{children}</LMContext.Provider>;
}

export function useLM(): LMContextValue {
  const ctx = useContext(LMContext);
  if (!ctx) throw new Error('useLM deve stare dentro LMProvider');
  return ctx;
}
