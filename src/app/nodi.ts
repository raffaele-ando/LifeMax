/* PRENDERE UN NODO DALLA PAGINA. */
import { presa } from '../tipi/presa';

/* ------------------------------------------------------------ PRENDERE UN NODO
   Due modi, e la differenza è tutta.

   `perId` è per i venti nodi che stanno nella pagina da sempre — `#vista`, il
   foglio, la barra, la zona dei toast: sono scritti in `index.html` e non se
   ne va nessuno. Là dentro un controllo sul niente non protegge da niente: se
   `#vista` non c'è, l'app non c'è, e conviene saperlo subito e forte.

   Per tutto il resto — un nodo che una schermata ha appena disegnato e che
   fra un giro e l'altro può non esserci — resta `document.getElementById`, e
   il controllo si scrive: quello è il caso in cui manca davvero, e in questo
   file capita spesso (una schermata cambia mentre un timer sta girando).  */
export function perId<T extends HTMLElement = HTMLElement>(id: string): T {
  return presa(document.getElementById(id)) as T;
}

export const $vista = perId('vista');
