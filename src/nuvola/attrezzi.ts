/* GLI ATTREZZI DELLA NUVOLA: quello che serve a tutti i suoi file e non sa niente dello
   stato della sincronizzazione. Non importa nessuno di loro. */
import type { ErroreFirebase } from './sdk';

export function log(liv: 'info' | 'avviso' | 'errore', msg: string, dati?: unknown): void {
  if (window.LMLog) window.LMLog.add(liv, 'cloud', msg, dati);
}
/* un evento strutturato del registro (vedi src/registro/registro.ts) */
export function ev(tipo: string, campi?: Record<string, unknown>, msg?: string, liv?: 'info' | 'avviso' | 'errore'): void {
  try { if (window.LMLog && window.LMLog.evento) window.LMLog.evento(tipo, campi, msg, liv); } catch { /* il registro non ferma niente */ }
}
export function leggi(k: string): string { try { return localStorage.getItem(k) || ''; } catch { return ''; } }
export function scrivi(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* senza memoria */ } }
export function togli(k: string): void { try { localStorage.removeItem(k); } catch { /* niente */ } }

export function messaggio(e: unknown): string {
  if (e instanceof Error) return e.message;
  const f = e as ErroreFirebase | null;
  return (f && (f.message || f.code)) || '';
}
export function codice(e: unknown): string { return ((e as ErroreFirebase | null)?.code || '') + ''; }
/* un errore che vuol dire «manca la rete», e non «c'è un guasto» */
export function eRete(e: unknown): boolean {
  if (!navigator.onLine) return true;
  return /unavailable|offline|network|deadline-exceeded/i.test(codice(e) + ' ' + messaggio(e));
}

export function parseJson(t: string): Record<string, unknown> | null {
  try { const v = JSON.parse(t); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null; } catch { return null; }
}

/* una promessa che non aspetta per sempre: `false` se non risponde in tempo o non riesce */
export function conTempo<T>(p: Promise<T>, ms: number): Promise<T | false> {
  return new Promise(function (ok) {
    let fatto = false;
    const t = setTimeout(function () { if (!fatto) { fatto = true; ok(false); } }, ms);
    p.then(function (v) { if (!fatto) { fatto = true; clearTimeout(t); ok(v); } },
      function () { if (!fatto) { fatto = true; clearTimeout(t); ok(false); } });
  });
}
