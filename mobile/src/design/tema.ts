/* SISTEMA DI DESIGN «KUBO» — valori copiati fedelmente da `src/stile/token.css`
   e `docs/design.md`. Nessun colore inventato fuori da qui. */
import { useColorScheme } from 'react-native';
import type { Area, Slot } from '../core/tipi/stato';

export interface AreaColore {
  tinta: string;
  tenue: string;
  testo: string;
}

export interface Palette {
  scuro: boolean;
  pagina: string;
  paginaAlto: string;
  superficie1: string;
  superficie2: string;
  superficie3: string;
  lineaDecor: string;
  lineaDecorForte: string;
  lineaControllo: string;
  testo1: string;
  testo2: string;
  testo3: string;
  testoDisattivo: string;
  testoSuPieno: string;
  azione: string;
  azionePremuta: string;
  azioneTesto: string;
  azioneLinea: string;
  azioneTenue: string;
  successo: string;
  successoTesto: string;
  successoPieno: string;
  successoTenue: string;
  errore: string;
  erroreTesto: string;
  errorePieno: string;
  erroreTenue: string;
  oro: string;
  oroTenue: string;
  oroProfondo: string;
  testoSuOro: string;
  dato1: string;
  dato2: string;
  dato3: string;
  rampa: [string, string, string, string];
  area: Record<Slot, AreaColore>;
  timerFondo: string;
  timerTesto1: string;
  timerTesto2: string;
  timerTesto3: string;
  timerAnello: string;
  timerAnelloPausa: string;
  timerTraccia: string;
  timerTasto: string;
  timerFine: string;
  velo: string;
  kuboVisore: string;
  kuboCorpo: string;
  kuboBlu: string;
  kuboScintilla: string;
  bianco: string;
}

export const CHIARO: Palette = {
  scuro: false,
  pagina: '#f6f6f6',
  paginaAlto: '#f6f6f6',
  superficie1: '#ffffff',
  superficie2: '#f3f3f3',
  superficie3: '#e9e9e9',
  lineaDecor: '#e2e2e2',
  lineaDecorForte: '#d1d1d1',
  lineaControllo: '#777777',
  testo1: '#111111',
  testo2: '#525252',
  testo3: '#696969',
  testoDisattivo: '#a6a6a6',
  testoSuPieno: '#ffffff',
  azione: '#0151e3',
  azionePremuta: '#003caf',
  azioneTesto: '#064cce',
  azioneLinea: '#0151e3',
  azioneTenue: '#eaf1ff',
  successo: '#0ea371',
  successoTesto: '#066b4b',
  successoPieno: '#078058',
  successoTenue: '#dcf7eb',
  errore: '#b3261e',
  erroreTesto: '#b3261e',
  errorePieno: '#b3261e',
  erroreTenue: '#ffe9e7',
  oro: '#ffc021',
  oroTenue: '#fff3d1',
  oroProfondo: '#b07800',
  testoSuOro: '#111111',
  dato1: '#b07800',
  dato2: '#0151e3',
  dato3: '#525252',
  rampa: ['#fff3d1', '#ffdc80', '#ffc021', '#e08a00'],
  area: {
    1: { tinta: '#7d56f1', tenue: '#f0eefe', testo: '#5f3cac' },
    2: { tinta: '#de5a18', tenue: '#ffece3', testo: '#8e3c02' },
    3: { tinta: '#d63265', tenue: '#ffeaec', testo: '#a0163e' },
    4: { tinta: '#4e8f03', tenue: '#eaf4df', testo: '#446401' },
    5: { tinta: '#0081b5', tenue: '#e0f4ff', testo: '#066082' },
    6: { tinta: '#cc45c4', tenue: '#fce9fb', testo: '#872887' },
    7: { tinta: '#017b7f', tenue: '#daf7f8', testo: '#016569' },
    8: { tinta: '#858991', tenue: '#ebf0f8', testo: '#54585f' },
  },
  timerFondo: '#0a0a0a',
  timerTesto1: '#f5f5f5',
  timerTesto2: '#b8b8b8',
  timerTesto3: '#979797',
  timerAnello: '#719def',
  timerAnelloPausa: '#808080',
  timerTraccia: 'rgba(255,255,255,0.09)',
  timerTasto: 'rgba(255,255,255,0.10)',
  timerFine: '#ffc021',
  velo: 'rgba(10,10,10,0.45)',
  kuboVisore: '#1d2a62',
  kuboCorpo: '#e2e4fa',
  kuboBlu: '#0151e3',
  kuboScintilla: '#ffc021',
  bianco: '#ffffff',
};

export const SCURO: Palette = {
  scuro: true,
  pagina: '#0a0a0a',
  paginaAlto: '#1b1b1b',
  superficie1: '#171717',
  superficie2: '#212121',
  superficie3: '#2b2b2b',
  lineaDecor: '#2b2b2b',
  lineaDecorForte: '#3b3b3b',
  lineaControllo: '#808080',
  testo1: '#f5f5f5',
  testo2: '#b8b8b8',
  testo3: '#979797',
  testoDisattivo: '#6b6b6b',
  testoSuPieno: '#ffffff',
  azione: '#0151e3',
  azionePremuta: '#0248ca',
  azioneTesto: '#7daafd',
  azioneLinea: '#719def',
  azioneTenue: '#10244a',
  successo: '#3ddc97',
  successoTesto: '#3ddc97',
  successoPieno: '#078058',
  successoTenue: '#0d3324',
  errore: '#d43a2f',
  erroreTesto: '#ff9086',
  errorePieno: '#b3261e',
  erroreTenue: '#3b1613',
  oro: '#ffc021',
  oroTenue: '#332600',
  oroProfondo: '#ffc021',
  testoSuOro: '#111111',
  dato1: '#ffc021',
  dato2: '#719def',
  dato3: '#b8b8b8',
  rampa: ['#332600', '#7a5900', '#c78f00', '#ffc021'],
  area: {
    1: { tinta: '#998ef6', tenue: '#27213d', testo: '#c6b9fe' },
    2: { tinta: '#fead90', tenue: '#3a1e10', testo: '#feae87' },
    3: { tinta: '#ec7381', tenue: '#3b1b20', testo: '#ffa9b2' },
    4: { tinta: '#92af34', tenue: '#1f2b0f', testo: '#aed37d' },
    5: { tinta: '#3dc2fe', tenue: '#052a3b', testo: '#76d1fe' },
    6: { tinta: '#d379c8', tenue: '#331d33', testo: '#eea8ec' },
    7: { tinta: '#5ddade', tenue: '#002d2f', testo: '#5ddae0' },
    8: { tinta: '#aaafb6', tenue: '#23272c', testo: '#c0c4cc' },
  },
  timerFondo: '#0a0a0a',
  timerTesto1: '#f5f5f5',
  timerTesto2: '#b8b8b8',
  timerTesto3: '#979797',
  timerAnello: '#719def',
  timerAnelloPausa: '#808080',
  timerTraccia: 'rgba(255,255,255,0.09)',
  timerTasto: 'rgba(255,255,255,0.10)',
  timerFine: '#ffc021',
  velo: 'rgba(0,0,0,0.68)',
  kuboVisore: '#1d2a62',
  kuboCorpo: '#e2e4fa',
  kuboBlu: '#0151e3',
  kuboScintilla: '#ffc021',
  bianco: '#ffffff',
};

export const S = {
  s0: 2,
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 24,
  s6: 32,
  s7: 40,
} as const;

export const F = {
  micro: 11,
  nota: 12,
  voce: 13,
  testo: 15,
  nome: 16,
  titolo: 17,
  sezione: 20,
  grande: 26,
  display: 34,
  eroe: 62,
} as const;

export const P = {
  testo: '400' as const,
  forte: '600' as const,
  titolo: '700' as const,
  display: '800' as const,
};

export interface Raggi {
  r1: number;
  r2: number;
  r3: number;
  tondo: number;
}

export function raggiPer(skin: string | undefined): Raggi {
  return skin === 'arcade'
    ? { r1: 6, r2: 10, r3: 14, tondo: 99 }
    : { r1: 8, r2: 12, r3: 18, tondo: 99 };
}

export function coloreDiArea(tema: Palette, area: Area | undefined): AreaColore {
  const slot: Slot = area?.slot && area.slot >= 1 && area.slot <= 8 ? area.slot : 8;
  return tema.area[slot];
}

export interface Tema extends Palette {
  r: Raggi;
  skin: 'quiete' | 'arcade';
}

export function useTema(modo?: string, skin?: string): Tema {
  const sys = useColorScheme();
  const isDark = modo === 'dark' || (modo !== 'light' && sys === 'dark');
  const base = isDark ? SCURO : CHIARO;
  const sk: 'quiete' | 'arcade' = skin === 'arcade' ? 'arcade' : 'quiete';
  return { ...base, r: raggiPer(sk), skin: sk };
}

export const SERIF = 'serif';
