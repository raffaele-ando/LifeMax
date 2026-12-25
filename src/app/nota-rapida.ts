/* LA NOTA RAPIDA: il tasto +, il tasto C. */
import { LM } from '../dati/dati';
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { render } from './app';
import { bloccaSfondo, entraFuoco, esceFuoco, verificaModalita } from './fogli';
import { toast } from './messaggi';
import { aggiornaNav } from './navigazione';
import { perId } from './nodi';

/* ---------- cattura istantanea ---------- */

export const $ovl = perId('overlay-cattura');
const $inp = perId<HTMLInputElement>('input-cattura');

export function apriCattura(): void {
  /* se era già aperto non si entra una seconda volta nella modalità:
     si entrerebbe due volte e si uscirebbe una sola, e la pila resterebbe
     con dentro un livello che non se ne va più */
  var giaAperto = !$ovl.hidden;
  $ovl.hidden = false;
  document.body.classList.add('cattura-su');
  bloccaSfondo(true);
  $inp.value = '';
  aggiornaSalvaCattura();
  if (giaAperto) $inp.focus();
  else entraFuoco(presa($ovl.querySelector<HTMLElement>('.pannello-cattura')), true);
}
function chiudiCattura(): void { $ovl.hidden = true; document.body.classList.remove('cattura-su'); bloccaSfondo(false); esceFuoco(); verificaModalita(); }

const $sideCatt = perId('side-cattura');
let giuDentroCatt = false;
function salvaCattura(): void {
  const t = $inp.value.trim();
  if (!t) return;
  const xp = LM.cattura(t);
  toast('Salvato.', xp, 'inbox');
  chiudiCattura();
  aggiornaNav(); render();
}
/* «Salva» con niente da salvare non si può premere */
function aggiornaSalvaCattura(): void { (perId('cattura-salva') as HTMLButtonElement).disabled = !$inp.value.trim(); }

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaNotaRapida(): void {
  perId('corpo-cattura').insertAdjacentHTML('afterbegin', ICO('bolt', 18));
  presa($sideCatt.querySelector<HTMLElement>('.cattura-cta-testo')).innerHTML = ICO('bolt', 15) + ' Aggiungi una nota';
  $sideCatt.addEventListener('click', apriCattura);
  $ovl.addEventListener('pointerdown', function (e) { giuDentroCatt = e.target !== $ovl; }, true);
  $ovl.addEventListener('click', function (e) {
    var dentro = giuDentroCatt; giuDentroCatt = false;
    if (e.target === $ovl && !dentro) chiudiCattura();
  });
  /* col dito non c'era NESSUNA via d'uscita visibile: toccare fuori funziona
     ma non si vede, e la nota che parlava di «Esc» era per la tastiera */
  perId('cattura-chiudi').addEventListener('click', chiudiCattura);
  $inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') salvaCattura();
    if (e.key === 'Escape') chiudiCattura();
  });
  perId('cattura-salva').addEventListener('click', salvaCattura);
  $inp.addEventListener('input', aggiornaSalvaCattura);

  document.addEventListener('keydown', function (e) {
    const digitando = /input|textarea|select/i.test((document.activeElement && document.activeElement.tagName) || '');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); apriCattura(); return; }
    if (digitando) return;
    if (e.key === 'c' || e.key === 'C') { e.preventDefault(); apriCattura(); }
    if (e.key === 'Escape' && !$ovl.hidden) chiudiCattura();
  });
}
