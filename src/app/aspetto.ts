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
export function setSkin(sk: Stato['profilo']['skin']): void {
  const s = LM.load();
  s.profilo.skin = sk;
  LM.registra('impostazioni', 'Aspetto impostato su ' + (sk === 'arcade' ? 'Arcade' : 'Aurora'), false);
  LM.save(); applicaTema(); render();
}
/* La barra a tre porte si può spegnere: chi la vuole com'era prima
   ritrova le otto voci, e nessuna schermata sparisce in nessuno dei due
   casi — cambia solo da dove ci si arriva. */
export function setNav(v: NonNullable<Stato['profilo']['nav']>): void {
  const s = LM.load();
  if ((s.profilo.nav || 'tre') === v) return;
  s.profilo.nav = v;
  LM.registra('impostazioni', 'Navigazione impostata su ' + (v === 'tutte' ? 'tutte le pagine' : 'tre porte'), false);
  LM.save(); render();
}
/* Lo sfoglio di lato si puo' spegnere. Un gesto che si scopre per sbaglio
   e non si puo' togliere e' una trappola: chi lo trova fastidioso deve
   poterlo chiudere senza cercare, non imparare a tenere il dito dritto. */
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
/* LA FORMA DI «ADESSO». Le altre voci di «Aspetto» cambiano come si vede
   l'app; questa cambia COSA C'È SULLA SCHERMATA, e per questo non basta
   ridisegnare: `spina` e `poi` mettono in pagina anche la coda di oggi,
   che la scheda non nomina. Un `render()` basta lo stesso — la scena si
   ricostruisce da capo a ogni giro — ma la barra d'azione di `spina` e
   `poi` vive FUORI dalla scena, appoggiata in fondo allo schermo, e quella
   va tolta a mano quando si torna a `scheda`: se no resta lì, sopra una
   schermata che ha già i suoi tasti, e sono due. */
export function setForma(v: NonNullable<Stato['profilo']['forma']>): void {
  const s = LM.load();
  if ((s.profilo.forma || 'poi') === v) return;
  s.profilo.forma = v;
  LM.registra('impostazioni', 'Schermata «Adesso» impostata su ' + v, false);
  LM.save();
  const vecchia = document.querySelector('.fuoco-fascia');
  if (vecchia) vecchia.remove();
  render();
}
export function setScorri(v: Stato['profilo']['scorri']): void {
  const s = LM.load();
  if ((s.profilo.scorri || 'si') === v) return;
  s.profilo.scorri = v;
  LM.registra('impostazioni', 'Scorrimento fra le schermate ' + (v === 'no' ? 'spento' : 'acceso'), false);
  LM.save(); render();
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaAspetto(): void {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    applicaTema(); render();
  });
}
