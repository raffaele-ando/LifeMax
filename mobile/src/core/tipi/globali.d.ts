import type { ApiLM } from '../dati/dati';

export type OrigineCambio = 'remoto' | 'altra-finestra' | 'ricarica';

export interface RegistroMinimo {
  add(livello: string, cat: string, testo: string, dett?: string): void;
  errore(cat: string, testo: string, dett?: string): void;
  evento?(tipo: string, dati?: Record<string, unknown>, testo?: string, livello?: string): void;
}

declare global {
  interface Window {
    LM: ApiLM;
    LMLog?: RegistroMinimo;
    LM_AUTH?: { available: boolean; user: { uid: string; email?: string | null; name?: string | null } | null };
    LM_SYNC?: { status?: string; lastSync?: number; error?: string };
    LM_SPIA?: string;
  }
}

export {};
