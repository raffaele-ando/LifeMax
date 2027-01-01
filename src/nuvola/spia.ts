/* ==================================================================
   LA SPIA DEL CLOUD (dicembre 2026)
   ==================================================================
   La sincronizzazione non si fa vedere (vedi `emitSync`): ma se le
   modifiche restano qui per più di due minuti, o il cloud non risponde da
   più di due minuti, un segno piccolo, fermo in un angolo — come la
   nuvoletta sbarrata di Google Documenti — lo dice a chi guarda. Niente
   messaggi, niente finestre: toccandolo dice com'è la situazione, e se ne
   va da solo quando il cloud ha tutto. Le cadute brevi (la metro, un
   ascensore) restano invisibili come prima. */
import { ev, leggi } from './attrezzi';
import { CHI, ULTIMA, currentUser, inDifficolta, sporco } from './nuvola';

const SPIA_MS = 2 * 60000;
let sporcoDa = 0, difficoltaDa = 0;
function testoSpia(ora: number): string {
  const min = function (t: number) { return Math.max(2, Math.round((ora - t) / 60000)); };
  const ultima = Number(leggi(ULTIMA)) || 0;
  const parti: string[] = [];
  if (difficoltaDa) parti.push('Il cloud non risponde da ' + min(difficoltaDa) + ' minuti.');
  if (sporcoDa) parti.push('Ci sono modifiche non ancora nel cloud da ' + min(sporcoDa) + ' minuti.');
  parti.push('Sono salvate su questo dispositivo e si sincronizzano appena il cloud risponde.');
  if (ultima) parti.push('Ultima sincronizzazione: ' + new Date(ultima).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '.');
  return parti.join(' ');
}
function spia(): void {
  const ora = Date.now();
  const dellAccount = !!(currentUser || leggi(CHI));
  if (sporco && dellAccount) { if (!sporcoDa) sporcoDa = ora; } else sporcoDa = 0;
  if (inDifficolta && dellAccount) { if (!difficoltaDa) difficoltaDa = ora; } else difficoltaDa = 0;
  const lunga = (!!sporcoDa && ora - sporcoDa > SPIA_MS) || (!!difficoltaDa && ora - difficoltaDa > SPIA_MS);
  const prima = window.LM_SPIA || '', t = lunga ? testoSpia(ora) : '';
  if (t === prima) return;
  /* qui si dice soltanto come stanno le cose: il segno lo disegna cornice/SpiaCloud.tsx */
  window.LM_SPIA = t;
  window.dispatchEvent(new CustomEvent('lm:spia'));
  if (!t) ev('ui.spia', { mostrata: false });
  else if (!prima) ev('ui.spia', { mostrata: true, sospesoMs: sporcoDa ? ora - sporcoDa : 0, difficoltaMs: difficoltaDa ? ora - difficoltaDa : 0 }, undefined, 'avviso');
}
export function avviaSpia(): void {
  setInterval(spia, 5000);
  window.addEventListener('lm:sync', function () { setTimeout(spia, 0); });
}
