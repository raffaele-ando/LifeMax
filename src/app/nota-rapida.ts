/* LA NOTA RAPIDA: il tasto +, il tasto C. */
import { LM } from '../dati/dati';
import { presa } from '../tipi/presa';
import { render } from './app';
import { bloccaSfondo, entraFuoco, esceFuoco, verificaModalita } from './fogli';
import { toast } from './messaggi';
import { disegnaPezzo } from './iscrizioni';
import { perId } from './nodi';

/* ---------- cattura istantanea ---------- */

export const $ovl = perId('overlay-cattura');
/* a ogni apertura il campo riparte vuoto */
export let aperture = 0;

export function apriCattura(): void {
  /* se era già aperto non si entra una seconda volta nella modalità:
     si entrerebbe due volte e si uscirebbe una sola, e la pila resterebbe
     con dentro un livello che non se ne va più */
  const giaAperto = !$ovl.hidden;
  aperture++;
  disegnaPezzo('nota-rapida', $ovl);
  $ovl.hidden = false;
  document.body.classList.add('cattura-su');
  bloccaSfondo(true);
  if (giaAperto) perId('input-cattura').focus();
  else entraFuoco(presa($ovl.querySelector<HTMLElement>('.pannello-cattura')), true);
}
export function chiudiCattura(): void { $ovl.hidden = true; document.body.classList.remove('cattura-su'); bloccaSfondo(false); esceFuoco(); verificaModalita(); }
export function salvaCattura(testo: string): void {
  const t = testo.trim();
  if (!t) return;
  const xp = LM.cattura(t);
  toast('Salvato.', xp, 'inbox');
  chiudiCattura();
  render();
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaNotaRapida(): void {
  let giuDentro = false;
  $ovl.addEventListener('pointerdown', function (e) { giuDentro = e.target !== $ovl; }, true);
  $ovl.addEventListener('click', function (e) {
    const dentro = giuDentro; giuDentro = false;
    if (e.target === $ovl && !dentro) chiudiCattura();
  });

  document.addEventListener('keydown', function (e) {
    const digitando = /input|textarea|select/i.test((document.activeElement && document.activeElement.tagName) || '');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); apriCattura(); return; }
    if (digitando) return;
    if (e.key === 'c' || e.key === 'C') { e.preventDefault(); apriCattura(); }
    if (e.key === 'Escape' && !$ovl.hidden) chiudiCattura();
  });
}
