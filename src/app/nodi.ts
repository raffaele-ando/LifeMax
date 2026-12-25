/* PRENDERE UN NODO DALLA PAGINA, e scrivere testo senza rischi. */
import { esc as escapa } from '../componenti/stringhe';
import { presa } from '../tipi/presa';

export const esc = escapa;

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

/* E UN CAMPO, che non è un elemento qualunque.
   `querySelector` torna un `HTMLElement`, e `value` non sta lì: sta su
   `HTMLInputElement`. Qui dentro un selettore come `'#prom-server'` è un
   campo per costruzione — l'HTML lo abbiamo scritto noi tre righe sopra — e
   scrivere il tipo esatto in venti punti sarebbe venti volte la stessa
   informazione. Queste due funzioni la dicono una volta.  */
export function campo(dove: ParentNode, sel: string): HTMLInputElement {
  return presa(dove.querySelector<HTMLInputElement>(sel));
}
export function campoSe(dove: ParentNode, sel: string): HTMLInputElement | null {
  return dove.querySelector<HTMLInputElement>(sel);
}
export function campoId(id: string): HTMLInputElement | null {
  return document.getElementById(id) as HTMLInputElement | null;
}

export const $vista = perId('vista');
