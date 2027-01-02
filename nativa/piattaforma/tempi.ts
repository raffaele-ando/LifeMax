/* QUANTO CI METTE, sul telefono vero. Solo tempi e nomi delle schermate; si leggono in Registro tecnico e
   escono con «Copia per assistenza». Tiene gli ultimi 60 per tipo, in memoria: a ogni avvio si riparte. */
type Tipo = 'tocco' | 'schermata' | 'pannello' | 'sfoglio' | 'avvio' | 'fermo';
const T: Record<string, number[]> = {}; const DOVE: Record<string, number[]> = {};
export function segna(t: Tipo, ms: number, dove = ''): void { const l = T[t] || (T[t] = []); l.push(Math.round(ms)); if (l.length > 60) l.shift(); if (dove) { const d = DOVE[dove] || (DOVE[dove] = []); d.push(Math.round(ms)); if (d.length > 20) d.shift(); } }
const meta = (l: number[]): string => { const o = [...l].sort((a, b) => a - b); return `${o[o.length >> 1]} ms (9 su 10 entro ${o[Math.min(o.length - 1, Math.floor(o.length * .9))]}, ${o.length} volte)`; };
export function riassunto(): string {
  const r: string[] = []; for (const [k, n] of [['avvio', 'Avvio'], ['tocco', 'Tocco → risposta'], ['schermata', 'Tocco → schermata'], ['pannello', 'Tocco → pannello'], ['fermo', 'Blocchi oltre 50 ms']] as const) if (T[k]?.length) r.push(n + ': ' + meta(T[k]!));
  const s = T.sfoglio; if (s?.length) r.push(`Sfogli riusciti: ${s.reduce((a, b) => a + b, 0)} su ${s.length}`); for (const d in DOVE) r.push('  ' + d + ': ' + meta(DOVE[d]!)); return r.join('\n') || 'Ancora nessuna misura.';
}

/* IL TOCCO. L'ora del dito e quella di JavaScript partono da due zeri diversi: la differenza più piccola mai vista
   è il salto fra i due, tutto il resto è attesa */
let salto = Infinity;
export const attesa = (ts: number): number => { if (!ts) return 0; const d = performance.now() - ts; if (d < salto) salto = d; return d - salto; };
/* da quando il dito si è alzato a quando la schermata nuova è sullo schermo, e quanto è rimasto fermo nel frattempo */
export function dopoUnTocco(aspettato: number, prima: { dove: string; pannello: boolean }, ora: () => { dove: string; pannello: boolean }): void {
  const t0 = performance.now() - aspettato; let u = performance.now(), n = 0;
  const giro = (): void => { const a = performance.now(); if (a - u > 50) segna('fermo', a - u); u = a; if (++n === 1) segna('tocco', a - t0); if (n === 2) { const q = ora(); if (q.dove !== prima.dove) segna('schermata', a - t0, q.dove); else if (q.pannello && !prima.pannello) segna('pannello', a - t0); } if (n < 60) requestAnimationFrame(giro); }; requestAnimationFrame(giro);
}
export function avviata(): void { const s = (performance as any).rnStartupTiming?.startTime; if (typeof s === 'number') segna('avvio', performance.now() - s); }
