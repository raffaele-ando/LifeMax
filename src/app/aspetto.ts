/* TEMA, STILE, EFFETTI. */
import { LM } from '../dati/dati';
import { LM_FORMA } from '../grafica/angoli';
import type { Stato } from '../tipi/stato';
import { render } from './app';

/* ---------- tema & skin ---------- */

export function applicaTema(): void {
  const s = LM.load();
  const modo = s.profilo.modo || 'auto';
  const scuroOS = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const scuro = modo === 'dark' || (modo === 'auto' && scuroOS);
  document.documentElement.setAttribute('data-mode', scuro ? 'dark' : 'light');
  document.documentElement.setAttribute('data-skin', s.profilo.skin || 'quiete');
  /* gli effetti viaggiano con il tema: sono tutti e due «come si vede»,
     e tutti e due devono valere dal primo disegno, non dal secondo */
  var eff = s.profilo.effetti || 'pieni';
  if (eff === 'pieni') document.documentElement.removeAttribute('data-effetti');
  else document.documentElement.setAttribute('data-effetti', eff);
}

export function setModo(m: Stato['profilo']['modo']): void {
  const s = LM.load();
  s.profilo.modo = m;
  LM.registra('impostazioni', 'Tema impostato su ' + (m === 'auto' ? 'automatico' : m === 'dark' ? 'scuro' : 'chiaro'), false);
  LM.save(); applicaTema(); render();
}
/* Gli effetti: uno strumento di misura, non una preferenza di gusto. Vedi
   il commento lungo in stile/andamento.css. Cambiandoli va rifatta la forma di tutto,
   perché «minimi» toglie i ritagli e «pieni» li rimette. */
export function setEffetti(v: Stato['profilo']['effetti']): void {
  const s = LM.load();
  if ((s.profilo.effetti || 'pieni') === v) return;
  s.profilo.effetti = v;
  LM.registra('impostazioni', 'Effetti impostati su ' + v, false);
  LM.save();
  applicaTema();
  /* «minimi» toglie i ritagli e «pieni» li rimette: la forma va rifatta da
     capo, se no restano quelli di prima finché non si ricarica */
  LM_FORMA.scorda();
  render();
}
/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaAspetto(): void {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    applicaTema(); render();
  });
}
