/* QUELLO CHE STAI SCRIVENDO NON SI PERDE. Le riflessioni si salvano col loro
   tasto: chiudendo l'app prima, le righe scritte sparivano. Restano su questo
   dispositivo finché non salvi, e tornano nel campo.
   Una bozza è di chi l'ha scritta (l'account unito), e dopo due settimane si
   butta. */
const BOZZE = 'lifemax.bozze';
type Bozza = { chi: string; ts: number; v: Record<string, string> };
function leggiBozze(): Record<string, Bozza> {
  try {
    const b = JSON.parse(localStorage.getItem(BOZZE) || '{}') as Record<string, Bozza>, out: Record<string, Bozza> = {};
    for (const k in b) { const x = b[k]; if (x && x.v && Date.now() - x.ts < 14 * 86400000) out[k] = x; }
    return out;
  } catch (_e) { return {}; }
}
function scriviBozze(b: Record<string, Bozza>): void {
  try { if (Object.keys(b).length) localStorage.setItem(BOZZE, JSON.stringify(b)); else localStorage.removeItem(BOZZE); } catch (_e) { /* memoria piena: resta nel campo */ }
}
function chiScrive(): string { try { return localStorage.getItem('lm-account-unito') || ''; } catch (_e) { return ''; } }

/* quello che c'era scritto in quel campo, se la bozza è di chi usa l'app adesso */
export function bozza(chiave: string, campo: string): string | undefined {
  const b = leggiBozze()[chiave];
  return b && b.chi === chiScrive() ? b.v[campo] : undefined;
}
export function tieniBozza(chiave: string, campo: string, testo: string): void {
  const t = leggiBozze(), mia = t[chiave], x = mia && mia.chi === chiScrive() ? mia : { chi: chiScrive(), ts: 0, v: {} as Record<string, string> };
  x.ts = Date.now(); x.v[campo] = testo; t[chiave] = x; scriviBozze(t);
}
export function scordaBozza(chiave: string): void { const t = leggiBozze(); if (t[chiave]) { delete t[chiave]; scriviBozze(t); } }
