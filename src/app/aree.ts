/* LE AREE: quale, quali sono accese, con quale nasce una cosa nuova. */
import { LM } from '../dati/dati';
import { presa } from '../tipi/presa';
import type { Area } from '../tipi/stato';

export function areaById(id: string | null | undefined): Area {
  const aree = LM.load().aree;
  /* l'ultima è «Altro», e c'è sempre: `statoVuoto()` la mette, e le aree non
     si cancellano (si spengono) */
  return aree.find(function (a) { return a.id === id; }) || presa(aree[aree.length - 1]);
}
export function areeAttive(): Area[] {
  const s = LM.load();
  return s.aree.filter(function (a) { return s.areeAttive.indexOf(a.id) >= 0; });
}
/* l'area con cui nasce una cosa nuova: quella scelta in Impostazioni, se c'è
   ed è ancora accesa, se no quella che dice chi chiama, se no «Altro» */
export function areaNuova(ripiego?: string): string {
  const s = LM.load(), scelta = s.profilo.areaNuova;
  if (scelta === '-') return 'altro';
  if (scelta && s.areeAttive.indexOf(scelta) >= 0) return scelta;
  return ripiego || 'altro';
}
