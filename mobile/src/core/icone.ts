/* ============================================================
   LifeMax — l'iconografia
   Griglia 24px, terminali arrotondati, colore sempre currentColor:
   l'identità cromatica resta al testo e al contesto, mai all'icona da sola.
   Lo spessore non è fisso — lo calcola `tratto()` più sotto.

   UN SEGNO, UNA COSA
   Ogni segno dice una cosa, e quella cosa la dice lui e nessun altro. Non è
   una regola di stile: un segno che vuol dire due cose costringe a leggere
   l'etichetta accanto per capire quale delle due, e a quel punto il segno non
   serve più a niente — tanto vale togliersi l'icona. Chi legge male le
   etichette (occhio che salta, schermo piccolo, fretta) resta senza appoggio.

   Il significato di ognuno sta scritto in `SENSO`, in fondo al file, e non è
   un commento: `prove/design/icone.ts` lo legge, controlla che nessun segno sia
   senza significato e che nessun significato sia scritto due volte, e conta
   con quante etichette diverse ogni segno compare nell'app. Un segno preciso
   che si ritrova accanto a cinque frasi diverse ha ricominciato a voler dire
   più cose: la prova si ferma lì.

   È già capitato, ed è così che si presenta:
     · `check` diceva insieme «fatto», «scelto fra tanti» e «salvato»;
     · `star` era la priorità del giorno e anche «tenuta in cima»;
     · `clock` era un'ora del giorno, una durata e «aspetta, non ci sono
       abbastanza dati»;
     · `refresh` era «si ripete», «riprova» e il tema «Auto»;
     · la pagina Giornata portava l'orologio, che dentro quella stessa pagina
       compare venti volte con l'altro senso;
     · la pagina Rituali portava il sole, che nella pagina è il mattino.

   DUE FAMIGLIE CHE NON SI MESCOLANO
   · I SEGNI DI SISTEMA dicono un'azione o uno stato, e la dicono in tutta
     l'app allo stesso modo. Nessuno di questi può essere scelto come icona
     di un'area.
   · I SEGNI DELLE AREE nominano un pezzo di vita e servono solo a quello.
     Se comparissero altrove, l'icona scelta per «Salute» si ritroverebbe due
     righe sotto a dire un'altra cosa.

   DA DOVE VENGONO
   Le disegna `strumenti/segni/disegna.ts`, che riscrive `PATHS` qui sotto: non si toccano
   a mano. Ogni disegno è a pezzi numerati (`data-p`): li muove `src/gesti/icone.ts`.
   ============================================================ */
import { presa } from './tipi/presa';

/* I TRACCIATI SONO DATI, non codice: li scrive `strumenti/segni/disegna.ts`. Il nome
   però è un tipo (`NomeSegno`): un segno che non esiste non compila. */
export const PATHS = {
  target: '<circle data-p="0" cx="12" cy="12" r="9"/><circle data-p="1" cx="12" cy="12" r="4.4"/><circle data-p="2" cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><path data-p="3" opacity="0" d="M10.7 13.3 20.9 3.1"/><path data-p="4" opacity="0" d="M17.3 3.1v3.6h3.6"/>',
  giornata: '<path data-p="0" d="M3 6.9h3"/><path data-p="1" d="M3 12.45h3"/><path data-p="2" d="M3 18h3"/><path data-p="3" d="M13.58 3H17.92C20.01 3 21 3.99 21 6.08V7.72C21 9.81 20.01 10.8 17.92 10.8H13.58C11.49 10.8 10.5 9.81 10.5 7.72V6.08C10.5 3.99 11.49 3 13.58 3z"/><path data-p="4" d="M13.3 15H18.2C20.1 15 21 15.9 21 17.8V18.2C21 20.1 20.1 21 18.2 21H13.3C11.4 21 10.5 20.1 10.5 18.2V17.8C10.5 15.9 11.4 15 13.3 15z"/><path data-p="5" opacity="0" d="M13.3 15H18.2C20.1 15 21 15.9 21 17.8V18.2C21 20.1 20.1 21 18.2 21H13.3C11.4 21 10.5 20.1 10.5 18.2V17.8C10.5 15.9 11.4 15 13.3 15z" fill="currentColor" stroke="none"/>',
  lista: '<path data-p="0" pathLength="1" d="M19.425 4.575C20.475 5.625 21 7.2 21 9.3v5.4C21 18.9 18.9 21 14.7 21H9.3C5.1 21 3 18.9 3 14.7V9.3C3 5.1 5.1 3 9.3 3h5.4C16.8 3 18.375 3.525 19.425 4.575z"/><path data-p="1" pathLength="1" stroke-dasharray="0.63 2" stroke-dashoffset="0" d="M7.3 11.8l3.5 3.5L21.3 4.8"/>',
  inbox: '<path data-p="0" d="M8.54 4H15.46C19.23 4 21 5.77 21 9.54V14.96C21 18.73 19.23 20.5 15.46 20.5H8.54C4.77 20.5 3 18.73 3 14.96V9.54C3 5.77 4.77 4 8.54 4z"/><path data-p="1" d="M3 13h3.9c1 0 1.5.5 2 1.3.6 1 1.3 1.5 3.1 1.5s2.5-.5 3.1-1.5c.5-.8 1-1.3 2-1.3H21"/><path data-p="2" opacity="0" d="M9 8.5h6"/><path data-p="3" opacity="0" d="M3 13h3.9c1 0 1.5.5 2 1.3.6 1 1.3 1.5 3.1 1.5s2.5-.5 3.1-1.5c.5-.8 1-1.3 2-1.3H21v1.9C21 18.4 19 20.5 14.9 20.5H9.1C5 20.5 3 18.4 3 14.9z" fill="currentColor" stroke="none"/>',
  rituali: '<path data-p="0" d="M6.3 17a5.7 5.7 0 0 1 11.4 0"/><path data-p="1" d="M2.9 17h.2"/><path data-p="2" d="M20.9 17h.2"/><path data-p="3" d="M3 21h18"/><path data-p="4" d="M12 3.5v3.6"/><path data-p="5" d="M4.2 9.2l1.7 1.7"/><path data-p="6" d="M19.8 9.2l-1.7 1.7"/><path data-p="7" opacity="0" d="M6.3 17a5.7 5.7 0 0 1 11.4 0z" fill="currentColor"/>',
  dashboard: '<path data-p="0" d="M5.8 3H6.8C8.7 3 9.6 3.9 9.6 5.8V18.2C9.6 20.1 8.7 21 6.8 21H5.8C3.9 21 3 20.1 3 18.2V5.8C3 3.9 3.9 3 5.8 3z"/><path data-p="1" d="M16.5 3H18.2C20.1 3 21 3.9 21 5.8V7.2C21 9.1 20.1 10 18.2 10H16.5C14.6 10 13.7 9.1 13.7 7.2V5.8C13.7 3.9 14.6 3 16.5 3z"/><path data-p="2" d="M16.5 14H18.2C20.1 14 21 14.9 21 16.8V18.2C21 20.1 20.1 21 18.2 21H16.5C14.6 21 13.7 20.1 13.7 18.2V16.8C13.7 14.9 14.6 14 16.5 14z"/><path data-p="3" opacity="0" d="M16.5 3H18.2C20.1 3 21 3.9 21 5.8V7.2C21 9.1 20.1 10 18.2 10H16.5C14.6 10 13.7 9.1 13.7 7.2V5.8C13.7 3.9 14.6 3 16.5 3z" fill="currentColor" stroke="none"/>',
  quaderno: '<path data-p="0" d="M9.97 3H15.53C18.57 3 20 4.43 20 7.47V16.53C20 19.57 18.57 21 15.53 21H9.97C6.93 21 5.5 19.57 5.5 16.53V7.47C5.5 4.43 6.93 3 9.97 3z"/><path data-p="1" d="M3 8h4.8"/><path data-p="2" d="M3 16h4.8"/><path data-p="3" pathLength="1" d="M12 8h4"/><path data-p="4" pathLength="1" d="M12 12.5h4"/>',
  flask: '<path data-p="0" d="M8.3 3h7.4"/><path data-p="1" d="M9.6 3v5.7L4.7 17c-1.2 2.1-.2 4 2.2 4h10.2c2.4 0 3.4-1.9 2.2-4l-4.9-8.3V3"/><path data-p="2" d="M7 14.2h10"/><path data-p="3" opacity="0" d="M6.4 14.2h11.2l1.7 2.8c1.2 2.1.2 4-2.2 4H6.9c-2.4 0-3.4-1.9-2.2-4z" fill="currentColor" stroke="none"/>',
  atom: '<g data-p="0"><g transform="rotate(45 12 12)"><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/></g></g><circle data-p="1" cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  palette: '<path data-p="0" d="M12 21a9 9 0 1 1 9-9c0 2.6-1.7 4-4 4h-1.5c-1.6 0-2.3 1.3-1.5 2.6.7 1.2-.3 2.4-2 2.4z"/><circle data-p="1" cx="8" cy="12.5" r="1.5" fill="currentColor" stroke="none"/><circle data-p="2" cx="10.5" cy="8" r="1.5" fill="currentColor" stroke="none"/><circle data-p="3" cx="15.5" cy="8.8" r="1.5" fill="currentColor" stroke="none"/>',
  ingranaggio: '<path data-p="0" d="M12 2.9L12.67 3.01L13.31 3.33L13.77 4.25L14.1 5.18L14.51 5.6L14.95 5.87L15.44 6.04L16.02 6.1L16.96 5.78L17.96 5.58L18.61 5.86L19.11 6.33L19.45 6.92L19.59 7.62L19.16 8.55L18.64 9.39L18.57 9.97L18.63 10.49L18.8 10.97L19.12 11.47L19.95 12L20.74 12.65L20.92 13.34L20.87 14.02L20.62 14.66L20.16 15.2L19.16 15.45L18.18 15.57L17.68 15.88L17.32 16.24L17.04 16.68L16.85 17.23L16.96 18.22L16.94 19.24L16.51 19.81L15.95 20.2L15.3 20.4L14.58 20.37L13.77 19.75L13.06 19.06L12.51 18.86L12 18.8L11.49 18.86L10.94 19.06L10.23 19.75L9.42 20.37L8.7 20.4L8.05 20.2L7.49 19.81L7.06 19.24L7.04 18.22L7.15 17.23L6.96 16.68L6.68 16.24L6.32 15.88L5.82 15.57L4.84 15.45L3.84 15.2L3.38 14.66L3.13 14.02L3.08 13.34L3.26 12.65L4.05 12L4.88 11.47L5.2 10.97L5.37 10.49L5.43 9.97L5.36 9.39L4.84 8.55L4.41 7.62L4.55 6.92L4.89 6.33L5.39 5.86L6.04 5.58L7.04 5.78L7.98 6.1L8.56 6.04L9.05 5.87L9.49 5.6L9.9 5.18L10.23 4.25L10.69 3.33L11.33 3.01z"/><circle data-p="1" cx="12" cy="12" r="2.9"/>',
  aree: '<path data-p="0" d="M10.5 4.1c.7-1.2 2.3-1.2 3 0l2.7 4.5c.7 1.2-.1 2.4-1.5 2.4H9.3c-1.4 0-2.2-1.2-1.5-2.4z"/><path data-p="1" d="M5.66 14.2H7.14C8.95 14.2 9.8 15.05 9.8 16.86V18.34C9.8 20.15 8.95 21 7.14 21H5.66C3.85 21 3 20.15 3 18.34V16.86C3 15.05 3.85 14.2 5.66 14.2z"/><circle data-p="2" cx="17.4" cy="17.6" r="3.5"/>',
  aiuto: '<path data-p="0" d="M7 8.3C7.2 5 9.1 3 12.2 3c3 0 5 1.9 5 4.6 0 4.1-5.2 4.1-5.2 8.2"/><circle data-p="1" cx="12" cy="20.3" r="1.7" fill="currentColor" stroke="none"/>',
  terminale: '<path data-p="0" d="M8.54 4H15.46C19.23 4 21 5.77 21 9.54V14.96C21 18.73 19.23 20.5 15.46 20.5H8.54C4.77 20.5 3 18.73 3 14.96V9.54C3 5.77 4.77 4 8.54 4z"/><path data-p="1" d="M7.5 9l3.2 3-3.2 3"/><path data-p="2" d="M13.8 15.5H17"/>',
  altro: '<circle data-p="0" cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle data-p="1" cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle data-p="2" cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>',
  altreOpzioni: '<circle data-p="0" cx="12" cy="5" r="1.8" fill="currentColor" stroke="none"/><circle data-p="1" cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle data-p="2" cx="12" cy="19" r="1.8" fill="currentColor" stroke="none"/>',
  presa: '<circle data-p="0" cx="8.8" cy="5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="1" cx="15.2" cy="5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="2" cx="8.8" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="3" cx="15.2" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="4" cx="8.8" cy="19" r="1.7" fill="currentColor" stroke="none"/><circle data-p="5" cx="15.2" cy="19" r="1.7" fill="currentColor" stroke="none"/>',
  cuffie: '<path data-p="0" d="M3 16.5V12a9 9 0 0 1 18 0v4.5"/><path data-p="1" d="M5.6 13H5.6C7.37 13 8.2 13.83 8.2 15.6V18.2C8.2 19.97 7.37 20.8 5.6 20.8H5.6C3.83 20.8 3 19.97 3 18.2V15.6C3 13.83 3.83 13 5.6 13z"/><path data-p="2" d="M18.4 13H18.4C20.17 13 21 13.83 21 15.6V18.2C21 19.97 20.17 20.8 18.4 20.8H18.4C16.63 20.8 15.8 19.97 15.8 18.2V15.6C15.8 13.83 16.63 13 18.4 13z"/>',
  calendarioCollegato: '<path data-p="0" d="M21 11V10.7C21 6.5 18.9 4.4 14.7 4.4H9.3C5.1 4.4 3 6.5 3 10.7v4C3 18.9 5.1 21 9.3 21h1.7"/><path data-p="1" d="M3 10.3h7"/><path data-p="2" d="M21 21l-6.3-6.3"/><path data-p="3" d="M14.7 19.5v-4.8h4.8"/><path data-p="4" d="M8 2.8v3.2"/><path data-p="5" d="M16 2.8v3.2"/>',
  notaFissa: '<path data-p="0" d="M12 4H9C5 4 3 6 3 10v5c0 4 2 6 6 6h5c4 0 6-2 6-6v-3"/><path data-p="1" pathLength="1" d="M8 11.5h7"/><path data-p="2" pathLength="1" d="M8 16h4"/><circle data-p="3" cx="18.2" cy="5.8" r="3" fill="currentColor" stroke="none"/>',
  fonte: '<path data-p="0" d="M12.5 3H10C6.6 3 5 4.6 5 8v8c0 3.4 1.6 5 5 5h4c3.4 0 5-1.6 5-5V9.5z"/><path data-p="1" d="M12.5 3v3.5c0 2 1 3 3 3H19"/><path data-p="2" pathLength="1" d="M9.5 15.2h5"/>',
  funziona: '<path data-p="0" d="M7.8 10.6l3.5-6.4c.4-.8 1-1.2 1.8-1.2 1.5 0 2.4 1.3 2.1 2.9L14.6 9H18c2.2 0 3.4 1.6 2.9 3.7l-1.2 4.9C19.1 20 17.8 21 15.6 21H7.8z"/><path data-p="1" d="M7.8 10.6H5.6c-1.6 0-2.3.7-2.3 2.3v5.8c0 1.6.7 2.3 2.3 2.3h2.2"/>',
  nonFunziona: '<g data-p="0"><g transform="rotate(180 12 12)"><path d="M7.8 10.6l3.5-6.4c.4-.8 1-1.2 1.8-1.2 1.5 0 2.4 1.3 2.1 2.9L14.6 9H18c2.2 0 3.4 1.6 2.9 3.7l-1.2 4.9C19.1 20 17.8 21 15.6 21H7.8zM7.8 10.6H5.6c-1.6 0-2.3.7-2.3 2.3v5.8c0 1.6.7 2.3 2.3 2.3h2.2"/></g></g>',
  sun: '<circle data-p="0" cx="12" cy="12" r="3.7"/><path data-p="1" d="M12 3.9L12 2.7"/><path data-p="2" d="M17.73 6.27L18.58 5.42"/><path data-p="3" d="M20.1 12L21.3 12"/><path data-p="4" d="M17.73 17.73L18.58 18.58"/><path data-p="5" d="M12 20.1L12 21.3"/><path data-p="6" d="M6.27 17.73L5.42 18.58"/><path data-p="7" d="M3.9 12L2.7 12"/><path data-p="8" d="M6.27 6.27L5.42 5.42"/><circle data-p="9" opacity="0" cx="12" cy="12" r="3.7" fill="currentColor" stroke="none"/>',
  moon: '<path data-p="0" d="M20.6 14.6A9 9 0 1 1 9.4 3.4a7.2 7.2 0 0 0 11.2 11.2z"/><path data-p="1" opacity="0" d="M20.6 14.6A9 9 0 1 1 9.4 3.4a7.2 7.2 0 0 0 11.2 11.2z" fill="currentColor" stroke="none"/>',
  automatico: '<circle data-p="0" cx="12" cy="12" r="9"/><path data-p="1" d="M12 7.3a4.7 4.7 0 0 1 0 9.4z" fill="currentColor"/>',
  clock: '<circle data-p="0" cx="12" cy="12" r="9"/><path data-p="1" d="M12 7v5l3.5 2"/>',
  durata: '<circle data-p="0" cx="12" cy="13.9" r="7.1"/><path data-p="1" d="M9.5 2.8h5"/><path data-p="2" d="M12 2.8v4"/><path data-p="3" d="M12 13.9l2.7-2.7"/>',
  ritmo: '<circle data-p="0" cx="12" cy="13.5" r="7.4"/><path data-p="1" d="M2.9 6l3-2.9"/><path data-p="2" d="M21.1 6l-3-2.9"/><path data-p="3" d="M12 9.5v4l2.6 1.6"/>',
  calendar: '<path data-p="0" d="M8.54 4.4H15.46C19.23 4.4 21 6.17 21 9.94V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V9.94C3 6.17 4.77 4.4 8.54 4.4z"/><path data-p="1" d="M8 2.8v3.2"/><path data-p="2" d="M16 2.8v3.2"/><path data-p="3" d="M3 10.3h18"/>',
  scadenza: '<path data-p="0" d="M8.5 21C4.8 20.7 3 18.6 3 14.7v-4C3 6.5 5.1 4.4 9.3 4.4h5.4c3 0 5 1.1 5.9 3.4"/><path data-p="1" d="M3 10.3h5.5"/><path data-p="2" d="M16 13.7v2.5l1.9 1.1"/><path data-p="3" d="M8 2.8v3.2"/><path data-p="4" d="M16 2.8v3.2"/><circle data-p="5" cx="16" cy="16" r="5.2"/>',
  fineperiodo: '<path data-p="0" d="M8.9 3h6.2c.6 0 1 .2 1.4.6l3.9 3.9c.4.4.6.8.6 1.4v6.2c0 .6-.2 1-.6 1.4l-3.9 3.9c-.4.4-.8.6-1.4.6H8.9c-.6 0-1-.2-1.4-.6l-3.9-3.9c-.4-.4-.6-.8-.6-1.4V8.9c0-.6.2-1 .6-1.4l3.9-3.9C7.9 3.2 8.3 3 8.9 3z"/><path data-p="1" d="M8.3 12h7.4"/>',
  unGiorno: '<path data-p="0" d="M8.54 3H15.46C19.23 3 21 4.77 21 8.54V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V8.54C3 4.77 4.77 3 8.54 3z"/><path data-p="1" d="M10 9.3l2.6-1.7v8.8"/>',
  unaSettimana: '<path data-p="0" d="M8.54 3H15.46C19.23 3 21 4.77 21 8.54V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V8.54C3 4.77 4.77 3 8.54 3z"/><path data-p="1" d="M9 3v18"/><path data-p="2" d="M15 3v18"/><path data-p="3" opacity="0" d="M9 3h6v18H9z" fill="currentColor" stroke="none"/>',
  unMese: '<path data-p="0" d="M8.54 3H15.46C19.23 3 21 4.77 21 8.54V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V8.54C3 4.77 4.77 3 8.54 3z"/><path data-p="1" d="M9 3v18"/><path data-p="2" d="M15 3v18"/><path data-p="3" d="M3 9h18"/><path data-p="4" d="M3 15h18"/><path data-p="5" opacity="0" d="M9 9h6v6H9z" fill="currentColor" stroke="none"/>',
  unAnno: '<circle data-p="0" cx="3.8" cy="5.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="1" cx="9.3" cy="5.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="2" cx="14.7" cy="5.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="3" cx="20.2" cy="5.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="4" cx="3.8" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="5" cx="9.3" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="6" cx="14.7" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="7" cx="20.2" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle data-p="8" cx="3.8" cy="18.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="9" cx="9.3" cy="18.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="10" cx="14.7" cy="18.5" r="1.7" fill="currentColor" stroke="none"/><circle data-p="11" cx="20.2" cy="18.5" r="1.7" fill="currentColor" stroke="none"/>',
  riepilogo: '<path data-p="0" d="M8.54 3H15.46C19.23 3 21 4.77 21 8.54V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V8.54C3 4.77 4.77 3 8.54 3z"/><path data-p="1" pathLength="1" stroke-dasharray="0.28 2" stroke-dashoffset="0" d="M7.7 16.3V7.3"/><path data-p="2" pathLength="1" stroke-dasharray="0.56 2" stroke-dashoffset="0" d="M12 16.3V7.3"/><path data-p="3" pathLength="1" stroke-dasharray="0.42 2" stroke-dashoffset="0" d="M16.3 16.3V7.3"/>',
  schermoGrande: '<path data-p="0" d="M6.92 3.5H17.08C19.75 3.5 21 4.75 21 7.42V12.38C21 15.05 19.75 16.3 17.08 16.3H6.92C4.25 16.3 3 15.05 3 12.38V7.42C3 4.75 4.25 3.5 6.92 3.5z"/><path data-p="1" d="M12 16.3v4.5"/><path data-p="2" d="M8 20.8h8"/>',
  schermoPiccolo: '<path data-p="0" d="M10.2 2.8H13.8C16.66 2.8 18 4.14 18 7V17C18 19.86 16.66 21.2 13.8 21.2H10.2C7.34 21.2 6 19.86 6 17V7C6 4.14 7.34 2.8 10.2 2.8z"/><path data-p="1" d="M11.2 17h1.6"/>',
  rimanda: '<path data-p="0" d="M21 12a9 9 0 1 0-9.5 9"/><path data-p="1" d="M12 7v5l2 1.2"/><path data-p="2" d="M14.5 18H21"/><path data-p="3" d="M18 15l3 3-3 3"/>',
  salta: '<path data-p="0" pathLength="1" d="M3 14.3C4 9.3 7.4 6.3 11.8 6.3c3.9 0 7 2.5 8.9 6.8"/><path data-p="1" d="M20.9 7.5v5.8h-5.8"/><circle data-p="2" cx="12" cy="17" r="1.9" fill="currentColor" stroke="none"/>',
  bed: '<path data-p="0" d="M3 4.5V20"/><path data-p="1" d="M3 16h18"/><path data-p="2" d="M21 20v-5.5C21 11 19.5 9.5 16 9.5H3"/>',
  coffee: '<path data-p="0" d="M4 9.5h13v4.7c0 4.6-2 6.8-6.5 6.8S4 18.8 4 14.2z"/><path data-p="1" d="M17 11h.8a2.7 2.7 0 0 1 0 5.4h-.9"/><path data-p="2" d="M8.3 2.9v2.5"/><path data-p="3" d="M12.7 2.9v2.5"/>',
  utensils: '<path data-p="0" d="M3 3v4.5c0 2.7 1.5 4 4.5 4s4.5-1.3 4.5-4V3"/><path data-p="1" d="M7.5 3v18"/><path data-p="2" d="M20.7 21V3c-2.9 1-4.3 4-4.3 8.5v2.5h4.3"/>',
  ancora: '<circle data-p="0" cx="12" cy="5.4" r="2.5"/><path data-p="1" d="M12 7.9V21"/><path data-p="2" d="M8.7 12h6.6"/><path data-p="3" d="M3.5 12.9c0 5 3.2 8.1 8.5 8.1s8.5-3.1 8.5-8.1"/>',
  play: '<path data-p="0" d="M6.8 6.3c0-2.3 1.6-3.2 3.5-2L18.9 9.8c1.8 1.1 1.8 3.3 0 4.4l-8.6 5.5c-1.9 1.2-3.5.3-3.5-2z"/>',
  pause: '<path data-p="0" d="M6.86 4H7.14C8.95 4 9.8 4.85 9.8 6.66V17.34C9.8 19.15 8.95 20 7.14 20H6.86C5.05 20 4.2 19.15 4.2 17.34V6.66C4.2 4.85 5.05 4 6.86 4z"/><path data-p="1" d="M16.86 4H17.14C18.95 4 19.8 4.85 19.8 6.66V17.34C19.8 19.15 18.95 20 17.14 20H16.86C15.05 20 14.2 19.15 14.2 17.34V6.66C14.2 4.85 15.05 4 16.86 4z"/>',
  attesa: '<path data-p="0" d="M12 3v3.5"/><path data-p="1" d="M12 17.5V21"/><path data-p="2" d="M3 12h3.5"/><path data-p="3" d="M17.5 12H21"/><path data-p="4" d="M5.64 5.64l2.47 2.47"/><path data-p="5" d="M15.89 15.89l2.47 2.47"/><path data-p="6" d="M5.64 18.36l2.47-2.47"/><path data-p="7" d="M15.89 8.11l2.47-2.47"/>',
  tempospeso: '<path data-p="0" d="M9.5 4.7a8.3 8.3 0 1 0 9.8 9.8"/><path data-p="1" d="M14.3 3v6.7H21C20.7 6 18 3.3 14.3 3z"/>',
  polso: '<path data-p="0" d="M3 5.5h10.5"/><path data-p="1" d="M19.5 5.5H21"/><path data-p="2" d="M3 12h1.5"/><path data-p="3" d="M10.5 12H21"/><path data-p="4" d="M3 18.5h7.5"/><path data-p="5" d="M16.5 18.5H21"/><circle data-p="6" cx="16.5" cy="5.5" r="2.6"/><circle data-p="7" cx="7.5" cy="12" r="2.6"/><circle data-p="8" cx="13.5" cy="18.5" r="2.6"/>',
  batteria: '<path data-p="0" d="M6.7 6H15.2C18.06 6 19.4 7.34 19.4 10.2V13.8C19.4 16.66 18.06 18 15.2 18H6.7C3.84 18 2.5 16.66 2.5 13.8V10.2C2.5 7.34 3.84 6 6.7 6z"/><path data-p="1" d="M21.9 10.7v2.6"/><path data-p="2" d="M6.95 10.3v3.4"/><path data-p="3" d="M10.95 10.3v3.4"/><path data-p="4" d="M14.95 10.3v3.4"/>',
  mirino: '<path data-p="0" d="M3 8.3C3.1 4.7 4.7 3.1 8.3 3"/><path data-p="1" d="M15.7 3c3.6.1 5.2 1.7 5.3 5.3"/><path data-p="2" d="M21 15.7c-.1 3.6-1.7 5.2-5.3 5.3"/><path data-p="3" d="M8.3 21c-3.6-.1-5.2-1.7-5.3-5.3"/><circle data-p="4" cx="12" cy="12" r="3.2"/>',
  smile: '<circle data-p="0" cx="12" cy="12" r="9"/><circle data-p="1" cx="8.9" cy="9.8" r="1.4" fill="currentColor" stroke="none"/><circle data-p="2" cx="15.1" cy="9.8" r="1.4" fill="currentColor" stroke="none"/><path data-p="3" d="M7.7 13.9c1.7 3.7 6.9 3.7 8.6 0"/>',
  trendUp: '<path data-p="0" pathLength="1" d="M3 17.5l5.7-5.7 4 4L21 7.5"/><path data-p="1" d="M15.5 6.5H21V12"/>',
  solito: '<path data-p="0" d="M5 19.3a9 9 0 1 1 14 0"/><path data-p="1" d="M12 15l3.9-4.5"/><circle data-p="2" cx="12" cy="15" r="1.8" fill="currentColor" stroke="none"/>',
  confronto: '<path data-p="0" d="M12 3v18"/><path data-p="1" d="M7.5 21h9"/><path data-p="2" d="M4.5 6.5h15"/><path data-p="3" d="M6 6.5l-3.2 7.3c.9 2.7 5.5 2.7 6.4 0z"/><path data-p="4" d="M18 6.5l-3.2 7.3c.9 2.7 5.5 2.7 6.4 0z"/>',
  flame: '<path data-p="0" d="M12.3 2.9c.5 3.7 6.7 6.1 6.7 11.7 0 3.9-3 6.5-7 6.5s-7-2.6-7-6.5c0-2.3 1-4.1 2.5-5.6.3 1.6 1.1 2.5 2.3 2.7-.5-3.3.2-6.6 2.5-8.8z"/>',
  concluso: '<path data-p="0" d="M5.8 3h7.4"/><path data-p="1" d="M7.1 3v5.7L2.9 16.6C1.8 18.9 2.8 21 5.4 21h4.3"/><path data-p="2" d="M11.9 3v5.7l2.2 3.9"/><path data-p="3" pathLength="1" d="M12.8 17.2l3 3 5.4-6"/>',
  plus: '<path data-p="0" d="M12 4.5v15"/><path data-p="1" d="M4.5 12h15"/>',
  check: '<path data-p="0" pathLength="1" d="M4.3 12.7l5 5L19.7 6.7"/>',
  x: '<path data-p="0" d="M6 6l12 12"/><path data-p="1" d="M18 6 6 18"/>',
  scelto: '<circle data-p="0" cx="12" cy="12" r="9"/><path data-p="1" pathLength="1" d="M8 12.3l2.8 2.8L16 9.5"/>',
  trash: '<path data-p="0" d="M3.7 6.9h16.6"/><path data-p="1" d="M8.5 6.9V5.8c0-2 .9-2.9 2.9-2.9h1.2c2 0 2.9.9 2.9 2.9v1.1"/><path data-p="2" d="M5.6 6.9l.6 10.2C6.4 19.9 7.6 21 10.3 21h3.4c2.7 0 3.9-1.1 4.1-3.9l.6-10.2"/><path data-p="3" d="M12 11.5v4.8"/>',
  save: '<path data-p="0" d="M14.2 3H7.4C4.2 3 3 4.2 3 7.4v9.2C3 19.8 4.2 21 7.4 21h9.2c3.2 0 4.4-1.2 4.4-4.4V9.8z"/><path data-p="1" d="M8 21v-5.7h8V21"/><path data-p="2" d="M8 3v4.7h4.3"/>',
  annulla: '<path data-p="0" d="M8.5 4.5 4 9l4.5 4.5"/><path data-p="1" pathLength="1" d="M4 9h10.7a5.7 5.7 0 0 1 0 11.4H9"/>',
  riprova: '<path data-p="0" d="M20.7 3.5v5.2h-5.2"/><path data-p="1" pathLength="1" d="M20.3 8.5A9 9 0 1 0 21 13"/>',
  refresh: '<path data-p="0" pathLength="1" stroke-dasharray="0.3333 2" stroke-dashoffset="0" d="M3.5 11.2C3.5 7.7 5.2 6 8.7 6H15.3C18.8 6 20.5 7.7 20.5 11.2V12.8C20.5 16.3 18.8 18 15.3 18H3.7"/><path data-p="1" pathLength="1" d="M15.3 6H20.3"/><path data-p="2" d="M16.7 2.7 20.3 6l-3.6 3.3"/><path data-p="3" pathLength="1" stroke-dasharray="0.3333 2" stroke-dashoffset="0" d="M20.5 12.8C20.5 16.3 18.8 18 15.3 18H8.7C5.2 18 3.5 16.3 3.5 12.8V11.2C3.5 7.7 5.2 6 8.7 6H20.3"/><path data-p="4" pathLength="1" d="M8.7 18H3.7"/><path data-p="5" d="M7.3 14.7 3.7 18l3.6 3.3"/><path data-p="6" opacity="0" d="M16.7 2.7 20.3 6l-3.6 3.3z" fill="currentColor"/><path data-p="7" opacity="0" d="M7.3 14.7 3.7 18l3.6 3.3z" fill="currentColor"/>',
  arrowRight: '<path data-p="0" d="M4 12h16"/><path data-p="1" d="M13.7 5.7 20 12l-6.3 6.3"/>',
  chevronGiu: '<path data-p="0" d="M5.8 9l6.2 6.2L18.2 9"/>',
  lente: '<circle data-p="0" cx="10.5" cy="10.5" r="7.5"/><path data-p="1" d="M16 16l5 5"/>',
  imbuto: '<path data-p="0" d="M3 5.5h18"/><path data-p="1" d="M7 12h10"/><path data-p="2" d="M10.7 18.5h2.6"/>',
  star: '<path data-p="0" d="M11.55 3.92Q12 3 12.45 3.92L14.54 8.15Q14.82 8.72 15.45 8.81L20.12 9.48Q21.13 9.63 20.4 10.34L17.03 13.63Q16.57 14.08 16.68 14.71L17.47 19.36Q17.64 20.37 16.74 19.89L12.56 17.7Q12 17.4 11.44 17.7L7.26 19.89Q6.36 20.37 6.53 19.36L7.32 14.71Q7.43 14.08 6.97 13.63L3.6 10.34Q2.87 9.63 3.88 9.48L8.55 8.81Q9.18 8.72 9.46 8.15z"/>',
  pin: '<path data-p="0" d="M7.8 3h8.4"/><path data-p="1" d="M9 3v5.2l-3.8 4v3.6h13.6v-3.6l-3.8-4V3"/><path data-p="2" d="M12 15.8v5.4"/>',
  sparkles: '<path data-p="0" d="M3 7C3.2 4.3 4.3 3.2 7 3"/><path data-p="1" d="M17 3c2.7.2 3.8 1.3 4 4"/><path data-p="2" d="M21 17c-.2 2.7-1.3 3.8-4 4"/><path data-p="3" d="M7 21c-2.7-.2-3.8-1.3-4-4"/><path data-p="4" d="M11 3h2"/><path data-p="5" d="M11 21h2"/><path data-p="6" d="M3 11v2"/><path data-p="7" d="M21 11v2"/><path data-p="8" pathLength="1" d="M8.3 9.9h7.4"/><path data-p="9" pathLength="1" d="M8.3 14.3h4"/>',
  cervello: '<path data-p="0" d="M12 5.8C12 4 10.9 3 9.4 3 7.8 3 6.7 4 6.6 5.6 4.7 5.9 3.6 7.2 3.6 9c0 .9.3 1.7.8 2.3C3.5 12 3 13.1 3 14.3c0 1.9 1.2 3.3 3 3.7.2 1.8 1.5 3 3.2 3 1.7 0 2.8-1.1 2.8-2.8z"/><path data-p="1" d="M12 5.8C12 4 13.1 3 14.6 3c1.6 0 2.7 1 2.8 2.6 1.9.3 3 1.6 3 3.4 0 .9-.3 1.7-.8 2.3.9.7 1.4 1.8 1.4 3 0 1.9-1.2 3.3-3 3.7-.2 1.8-1.5 3-3.2 3-1.7 0-2.8-1.1-2.8-2.8"/><path data-p="2" d="M4.4 11.3c.9-.6 1.9-.7 3-.3"/><path data-p="3" d="M19.6 11.3c-.9-.6-1.9-.7-3-.3"/>',
  dati: '<ellipse data-p="0" cx="12" cy="6" rx="8" ry="3"/><path data-p="1" d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path data-p="2" d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  download: '<path data-p="0" d="M12 3v11.5"/><path data-p="1" d="M7.2 10l4.8 4.8 4.8-4.8"/><path data-p="2" d="M3.5 15.8v.7C3.5 19.5 5 21 8 21h8c3 0 4.5-1.5 4.5-4.5v-.7"/>',
  upload: '<path data-p="0" d="M12 14.8V3.3"/><path data-p="1" d="M7.2 7.8 12 3l4.8 4.8"/><path data-p="2" d="M3.5 15.8v.7C3.5 19.5 5 21 8 21h8c3 0 4.5-1.5 4.5-4.5v-.7"/>',
  archivio: '<path data-p="0" d="M5.38 3.5H18.62C20.24 3.5 21 4.26 21 5.88V6.42C21 8.04 20.24 8.8 18.62 8.8H5.38C3.76 8.8 3 8.04 3 6.42V5.88C3 4.26 3.76 3.5 5.38 3.5z"/><path data-p="1" d="M4.8 8.8v8.2c0 2.9 1.1 4 4 4h6.4c2.9 0 4-1.1 4-4V8.8"/><path data-p="2" d="M10 13.5h4"/>',
  copy: '<path data-p="0" d="M12.7 8.5H16.8C19.66 8.5 21 9.84 21 12.7V16.8C21 19.66 19.66 21 16.8 21H12.7C9.84 21 8.5 19.66 8.5 16.8V12.7C8.5 9.84 9.84 8.5 12.7 8.5z"/><path data-p="1" d="M4.7 15.2C3.5 14.5 3 13.5 3 12V7.2C3 4.2 4.2 3 7.2 3H12c1.5 0 2.5.5 3.2 1.7"/>',
  share: '<circle data-p="0" cx="6" cy="12" r="2.9"/><circle data-p="1" cx="17.8" cy="5.9" r="2.9"/><circle data-p="2" cx="17.8" cy="18.1" r="2.9"/><path data-p="3" pathLength="1" d="M8.6 10.7l6.6-3.5"/><path data-p="4" pathLength="1" d="M8.6 13.3l6.6 3.5"/>',
  cloud: '<path data-p="0" d="M7.6 19C4.9 19 3 17.2 3 14.7c0-2.2 1.5-3.9 3.6-4.3C7.2 7.3 9.5 5 12.5 5c3.1 0 5.5 2.2 5.9 5.2 1.6.6 2.6 2.1 2.6 3.9 0 2.8-1.9 4.9-4.6 4.9z"/>',
  cloudCheck: '<path data-p="0" d="M7.6 19C4.9 19 3 17.2 3 14.7c0-2.2 1.5-3.9 3.6-4.3C7.2 7.3 9.5 5 12.5 5c3.1 0 5.5 2.2 5.9 5.2 1.6.6 2.6 2.1 2.6 3.9 0 2.8-1.9 4.9-4.6 4.9z"/><path data-p="1" pathLength="1" d="M9 13l2.2 2.2 4-4.2"/>',
  cloudSpento: '<path data-p="0" d="M7.6 19C4.9 19 3 17.2 3 14.7c0-2.2 1.5-3.9 3.6-4.3C7.2 7.3 9.5 5 12.5 5c3.1 0 5.5 2.2 5.9 5.2 1.6.6 2.6 2.1 2.6 3.9 0 2.8-1.9 4.9-4.6 4.9z"/><path data-p="1" d="M3.5 3.5l17 17"/>',
  soloQui: '<path data-p="0" d="M6.88 4H17.12C18.74 4 19.5 4.76 19.5 6.38V12.62C19.5 14.24 18.74 15 17.12 15H6.88C5.26 15 4.5 14.24 4.5 12.62V6.38C4.5 4.76 5.26 4 6.88 4z"/><path data-p="1" d="M4.9 14.6 2.7 18.3c-.5.9 0 1.7 1 1.7h16.6c1 0 1.5-.8 1-1.7l-2.2-3.7"/>',
  avviso: '<path data-p="0" d="M9.4 4.7c1.2-2.1 4-2.1 5.2 0l6 10.8c1.2 2.2-.1 4.5-2.6 4.5H6c-2.5 0-3.8-2.3-2.6-4.5z"/><path data-p="1" d="M12 8.8v3.7"/><circle data-p="2" cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/>',
  logout: '<path data-p="0" d="M10.5 3H9.3C5.1 3 3 5.1 3 9.3v5.4C3 18.9 5.1 21 9.3 21h1.2"/><path data-p="1" d="M9.5 12H21"/><path data-p="2" d="M16.5 7.5 21 12l-4.5 4.5"/>',
  campana: '<path data-p="0" d="M12 3C8.5 3 6.3 5.4 6.2 8.7 6 12.3 5.3 13 4.2 14.4c-.9 1.2-.4 2.5 1.1 2.5h13.4c1.5 0 2-1.3 1.1-2.5-1.1-1.4-1.8-2.1-2-5.7C17.7 5.4 15.5 3 12 3z"/><path data-p="1" d="M10.2 21.2h3.6"/><path data-p="2" opacity="0" d="M2.2 7.9c.2-2.1 1-3.9 2.3-5.3"/><path data-p="3" opacity="0" d="M21.8 7.9c-.2-2.1-1-3.9-2.3-5.3"/>',
  campanaOff: '<path data-p="0" d="M12 3C8.5 3 6.3 5.4 6.2 8.7 6 12.3 5.3 13 4.2 14.4c-.9 1.2-.4 2.5 1.1 2.5h13.4c1.5 0 2-1.3 1.1-2.5-1.1-1.4-1.8-2.1-2-5.7C17.7 5.4 15.5 3 12 3z"/><path data-p="1" d="M10 21.2h3.6"/><path data-p="2" d="M3.2 3.8 19.5 21"/>',
  book: '<path data-p="0" d="M12 6.7C10.6 5 8.2 4.2 3 4.2v14c5.2 0 7.6.8 9 2.6"/><path data-p="1" d="M12 6.7C13.4 5 15.8 4.2 21 4.2v14c-5.2 0-7.6.8-9 2.6"/><path data-p="2" d="M12 6.7v14.1"/><path data-p="3" d="M12 6.7C13.4 5 15.8 4.2 21 4.2v14c-5.2 0-7.6.8-9 2.6" opacity="0"/><path data-p="4" d="M12 6.7C13.4 5 15.8 4.2 21 4.2v14c-5.2 0-7.6.8-9 2.6" opacity="0"/>',
  heart: '<path data-p="0" d="M12 20.8C8.8 18.6 3 14.7 3 9.5 3 6.5 5.2 4.4 7.8 4.4c1.8 0 3.3.9 4.2 2.5.9-1.6 2.4-2.5 4.2-2.5 2.6 0 4.8 2.1 4.8 5.1 0 5.2-5.8 9.1-9 11.3z"/>',
  users: '<circle data-p="0" cx="9" cy="7.4" r="3.9"/><path data-p="1" d="M3 20.7c0-3.8 2-6 6-6s6 2.2 6 6"/><path data-p="2" d="M15.9 3.8a3.9 3.9 0 0 1 0 7.2"/><path data-p="3" d="M18.4 15.3c1.7.9 2.6 2.7 2.6 5.4"/>',
  user: '<circle data-p="0" cx="12" cy="7.3" r="4.3"/><path data-p="1" d="M4.5 21c0-4.1 2.5-6.3 7.5-6.3s7.5 2.2 7.5 6.3"/><circle data-p="2" opacity="0" cx="12" cy="7.3" r="4.3" fill="currentColor" stroke="none"/>',
  wallet: '<path data-p="0" d="M7.7 7H16.3C19.49 7 21 8.51 21 11.7V16.3C21 19.49 19.49 21 16.3 21H7.7C4.51 21 3 19.49 3 16.3V11.7C3 8.51 4.51 7 7.7 7z"/><path data-p="1" d="M3 10.5V8.7c0-2.2.9-3.3 3.1-3.8l7.9-1.8c2-.4 3.3.6 3.3 2.6V7"/><circle data-p="2" cx="16.5" cy="14" r="1.7" fill="currentColor" stroke="none"/>',
  landmark: '<path data-p="0" d="M4 9.3 10.6 4c1-.8 1.8-.8 2.8 0L20 9.3z"/><path data-p="1" d="M3 21h18"/><path data-p="2" d="M6 9.3V21"/><path data-p="3" d="M12 9.3V21"/><path data-p="4" d="M18 9.3V21"/>',
  rocket: '<g data-p="0"><g transform="rotate(45 12 12)"><path d="M12 1.3c3 2.3 4.5 5.5 4.5 9.3 0 1.8-.3 3.5-.9 5.2H8.4c-.6-1.7-.9-3.4-.9-5.2 0-3.8 1.5-7 4.5-9.3zM7.5 11.2 4.6 14v4.2l3.8-2.4M16.5 11.2l2.9 2.8v4.2l-3.8-2.4M12 19.8v1.7"/><circle cx="12" cy="9" r="1.6" fill="currentColor" stroke="none"/></g></g>',
  briefcase: '<path data-p="0" d="M7.76 7H16.24C19.48 7 21 8.52 21 11.76V16.04C21 19.28 19.48 20.8 16.24 20.8H7.76C4.52 20.8 3 19.28 3 16.04V11.76C3 8.52 4.52 7 7.76 7z"/><path data-p="1" d="M8 7V6c0-2.1 1-3.1 3.1-3.1h1.8C15 2.9 16 3.9 16 6v1"/><path data-p="2" d="M3 13.3h18"/>',
  lightbulb: '<path data-p="0" d="M9.2 16.8c0-1.9-.8-2.8-1.8-3.9-1.1-1.1-1.7-2.3-1.7-3.8C5.7 5.6 8.4 3 12 3s6.3 2.6 6.3 6.1c0 1.5-.6 2.7-1.7 3.8-1 1.1-1.8 2-1.8 3.9z"/><path data-p="1" d="M10.3 21.2h3.4"/>',
  casa: '<path data-p="0" d="M3 11.8c0-1.4.4-2.3 1.5-3.3l4.4-3.9c2.2-2 4-2 6.2 0l4.4 3.9c1.1 1 1.5 1.9 1.5 3.3v3.5c0 4-1.7 5.7-5.7 5.7H8.7C4.7 21 3 19.3 3 15.3z"/><path data-p="1" d="M9.3 21v-3.7c0-1.8.9-2.8 2.7-2.8s2.7 1 2.7 2.8V21"/>',
  musica: '<circle data-p="0" cx="6.2" cy="18" r="3"/><circle data-p="1" cx="17.6" cy="15.8" r="3"/><path data-p="2" d="M9.2 18V6.2l11.4-2.4v12"/>',
  globo: '<circle data-p="0" cx="12" cy="12" r="9"/><ellipse data-p="1" cx="12" cy="12" rx="4.3" ry="9"/><path data-p="2" d="M3 12h18"/>',
  pesi: '<g data-p="0"><g transform="rotate(-45 12 12)"><path d="M6.2 5.5H6.2C7.9 5.5 8.7 6.3 8.7 8V16C8.7 17.7 7.9 18.5 6.2 18.5H6.2C4.5 18.5 3.7 17.7 3.7 16V8C3.7 6.3 4.5 5.5 6.2 5.5z"/><path d="M17.8 5.5H17.8C19.5 5.5 20.3 6.3 20.3 8V16C20.3 17.7 19.5 18.5 17.8 18.5H17.8C16.1 18.5 15.3 17.7 15.3 16V8C15.3 6.3 16.1 5.5 17.8 5.5z"/><path d="M8.7 12h6.6M.9 12h2.8M20.3 12h2.8"/></g></g>',
  shield: '<path data-p="0" d="M12 3c2 1.7 4.5 2.5 7.7 2.6v6.2c0 4.6-2.7 7.6-7.7 9.4-5-1.8-7.7-4.8-7.7-9.4V5.6C7.5 5.5 10 4.7 12 3z"/>',
  adesso: '<circle data-p="0" cx="12" cy="12" r="9"/><path data-p="1" d="M9.3 8.9c0-1.3 1-1.8 2-1.1l4.3 3c.9.6.9 1.8 0 2.4l-4.3 3c-1 .7-2 .2-2-1.1z"/><path data-p="2" opacity="0" d="M9.3 8.9c0-1.3 1-1.8 2-1.1l4.3 3c.9.6.9 1.8 0 2.4l-4.3 3c-1 .7-2 .2-2-1.1z" fill="currentColor" stroke="none"/>',
  daFare: '<circle data-p="0" cx="6.2" cy="6.5" r="3.2"/><circle data-p="1" cx="6.2" cy="17.5" r="3.2"/><path data-p="2" d="M13.7 6.5H21"/><path data-p="3" d="M13.7 17.5H21"/><circle data-p="4" opacity="0" cx="6.2" cy="6.5" r="3.2" fill="currentColor" stroke="none"/>',
  scoperte: '<circle data-p="0" cx="12" cy="12" r="9"/><path data-p="1" d="M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z"/><path data-p="2" opacity="0" d="M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z" fill="currentColor" stroke="none"/>',
  registro: '<path data-p="0" d="M6 8C6 4.4 7.4 3 11 3h2c3.6 0 5 1.4 5 5v13l-6-4.5L6 21z"/><path data-p="1" opacity="0" d="M6 8C6 4.4 7.4 3 11 3h2c3.6 0 5 1.4 5 5v13l-6-4.5L6 21z" fill="currentColor" stroke="none"/>',
  suoni: '<path data-p="0" d="M3 9.2v5.6h3.5l5.5 4.7v-15L6.5 9.2z"/><path data-p="1" d="M16.2 9.5l5 5"/><path data-p="2" d="M21.2 9.5l-5 5"/><path data-p="3" opacity="0" d="M15.8 8.4c2.2 1.9 2.2 5.3 0 7.2"/><path data-p="4" opacity="0" d="M18.7 5.3c3.4 3.5 3.4 9.9 0 13.4"/>',
  vibrazione: '<path data-p="0" d="M10.86 3H13.14C15.42 3 16.5 4.08 16.5 6.36V17.64C16.5 19.92 15.42 21 13.14 21H10.86C8.58 21 7.5 19.92 7.5 17.64V6.36C7.5 4.08 8.58 3 10.86 3z"/><path data-p="1" d="M11.5 16.8h1"/><path data-p="2" d="M3 9v6"/><path data-p="3" d="M21 9v6"/>',
  movimento: '<path data-p="0" d="M11 4.8c1 5.5 2.6 7.2 8 8.2-5.4 1-7 2.7-8 8.2-1-5.5-2.6-7.2-8-8.2 5.4-1 7-2.7 8-8.2z"/><path data-p="1" d="M19 2.8v4.4"/><path data-p="2" d="M16.8 5h4.4"/>',
  riflessioni: '<path data-p="0" d="M8.7 3.5h6.6c4 0 5.7 1.7 5.7 5.5v2.5c0 3.8-1.7 5.5-5.7 5.5H12l-5 4v-4.2C4.2 16.4 3 14.7 3 11.5V9c0-3.8 1.7-5.5 5.7-5.5z"/><path data-p="1" pathLength="1" d="M8 8.3h8"/><path data-p="2" pathLength="1" d="M8 12.5h4.5"/>',
  costanza: '<path data-p="0" d="M8.54 4.4H15.46C19.23 4.4 21 6.17 21 9.94V15.46C21 19.23 19.23 21 15.46 21H8.54C4.77 21 3 19.23 3 15.46V9.94C3 6.17 4.77 4.4 8.54 4.4z"/><path data-p="1" d="M8 2.8v3.2"/><path data-p="2" d="M16 2.8v3.2"/><path data-p="3" pathLength="1" d="M8 13l2.8 2.8 5.2-5.6"/>',
  bilancio: '<path data-p="0" d="M8 4.6C5.9 4.8 5 6 5 8.8v7.4C5 19.6 6.6 21 10 21h4c3.4 0 5-1.4 5-4.8V8.8c0-2.8-.9-4-3-4.2"/><path data-p="1" pathLength="1" d="M9 11.5h6"/><path data-p="2" pathLength="1" d="M9 16h3.5"/><path data-p="3" d="M10.6 2.8H13.4C14.83 2.8 15.5 3.47 15.5 4.9V4.9C15.5 6.33 14.83 7 13.4 7H10.6C9.17 7 8.5 6.33 8.5 4.9V4.9C8.5 3.47 9.17 2.8 10.6 2.8z"/>',
  pomodoro: '<path data-p="0" d="M12 7.4c5.9-1.3 9 1.5 9 5.9 0 4.6-3.7 7.7-9 7.7s-9-3.1-9-7.7c0-4.4 3.1-7.2 9-5.9z"/><path data-p="1" d="M12 7.4V3"/><path data-p="2" d="M7.8 4.6 12 7.4l4.2-2.8"/>',
  cronometro: '<path data-p="0" pathLength="1" d="M6.5 7.5c-2.5 0-3.7 2-3.7 4.5s1.2 4.5 3.7 4.5c4.5 0 6.5-9 11-9 2.5 0 3.7 2 3.7 4.5s-1.2 4.5-3.7 4.5c-4.5 0-6.5-9-11-9z"/>',
  sessione: '<path data-p="0" d="M5 3h14"/><path data-p="1" d="M5 21h14"/><path data-p="2" d="M7 3v2.5C7 8.8 9 10.3 12 12c3-1.7 5-3.2 5-6.5V3"/><path data-p="3" d="M7 21v-2.5c0-3.3 2-4.8 5-6.5 3 1.7 5 3.2 5 6.5V21"/>',
  motivo: '<path data-p="0" d="M12.2 3H18c2 0 3 1 3 3v5.8c0 1.3-.4 2.1-1.3 3l-4.9 4.9c-1.7 1.7-3.3 1.7-5 0l-5.5-5.5c-1.7-1.7-1.7-3.3 0-5l4.9-4.9c.9-.9 1.7-1.3 3-1.3z"/><circle data-p="1" cx="16" cy="8" r="1.6" fill="currentColor" stroke="none"/>',
  nota: '<path data-p="0" d="M21 10.5V9.3C21 5.1 18.9 3 14.7 3H9.3C5.1 3 3 5.1 3 9.3v5.4C3 18.9 5.1 21 9.3 21h1.2"/><path data-p="1" d="M17.3 14v7"/><path data-p="2" d="M13.8 17.5h7"/><path data-p="3" pathLength="1" d="M8 9h8"/>'
} satisfies Record<string, string>;
export type NomeSegno = keyof typeof PATHS;


/* ---------- CHE COSA VUOL DIRE OGNUNO ----------
   Una riga per segno, e la riga è unica: se due segni finissero per dire la
   stessa cosa, uno dei due è di troppo. `prove/design/icone.ts` lo verifica.

   `generico` sono le poche figure che per natura compaiono accanto a molte
   frasi diverse restando una cosa sola: la spunta sta accanto a ogni cosa
   spuntabile dell'app, il cestino accanto a ogni cosa che si butta. Per
   tutti gli altri la prova conta le etichette e si ferma alla quinta. */
export const SENSO: Record<NomeSegno, string> = {
  /* le pagine */
  target: 'Oggi, e portare una cosa in Oggi',
  adesso: 'la cosa da fare in questo momento',
  daFare: '«Da fare», e rimettere una cosa lì',
  scoperte: 'le scoperte: che cosa funziona per te',
  registro: 'il registro delle scoperte',
  giornata: 'la giornata ora per ora',
  lista: 'Attività: tutto quello che c’è da fare',
  inbox: 'le note prese al volo, ancora da sistemare',
  rituali: 'i momenti fissi della giornata',
  dashboard: 'l’andamento, tutto insieme',
  quaderno: 'il diario',
  flask: 'gli esperimenti',
  atom: 'perché funziona',
  palette: 'il laboratorio del design',
  ingranaggio: 'le impostazioni, di tutto o di una cosa sola',
  aree: 'le aree di vita',
  aiuto: 'come si usa',
  terminale: 'cosa sta succedendo dentro l’app',
  altro: 'il menu delle pagine che non stanno nella barra',
  altreOpzioni: 'le altre cose che puoi fare su questa riga',
  cuffie: 'la musica sotto il lavoro',
  calendarioCollegato: 'un calendario esterno collegato, e ciò che ne arriva',
  notaFissa: 'la nota che resta fra le notifiche',
  fonte: 'lo studio da cui viene',

  /* IL VERDETTO SU DI TE, che non è una misura: due segni, uno per verso.
     Il segno della spunta vuol già dire «fatto» e la croce «chiudi»: usarli
     anche qui avrebbe voluto dire due cose con la stessa figura. */
  funziona: 'una cosa che ti funziona',
  nonFunziona: 'una cosa che non ti funziona',

  /* il tempo */
  sun: 'il mattino, e il tema chiaro',
  moon: 'la sera, e il tema scuro',
  automatico: 'segue il sistema',
  clock: 'un’ora del giorno',
  durata: 'il timer, e quanto dura',
  calendar: 'una data precisa',
  unGiorno: 'l’arco di un giorno',
  unaSettimana: 'l’arco di una settimana',
  unMese: 'l’arco di un mese',
  unAnno: 'l’arco di un anno',
  riepilogo: 'il riepilogo, i numeri in breve',
  schermoGrande: 'la larghezza di un monitor',
  schermoPiccolo: 'la larghezza di un telefono',
  scadenza: 'una data entro cui',
  fineperiodo: 'finisce qui',
  rimanda: 'spostare a più tardi',
  salta: 'scavalcare oggi',
  ritmo: 'il ritmo di base: sonno e pasti',
  bed: 'l’ora di dormire',
  coffee: 'la colazione',
  utensils: 'gli altri pasti',
  ancora: 'il gancio dell’intenzione: quando e dove',
  play: 'far partire il timer',
  sessione: 'il timer con una durata fissa',
  pomodoro: 'il timer a pomodoro',
  cronometro: 'il timer senza fine',
  pause: 'fermare il timer',
  attesa: 'non ci sono ancora abbastanza dati',
  tempospeso: 'come è andato il tempo',

  /* le misure */
  polso: 'il check-in',
  costanza: 'la costanza: i giorni in cui le cose si fanno',
  bilancio: 'il bilancio della settimana',
  riflessioni: 'le riflessioni scritte in passato',
  motivo: 'il motivo, scelto fra tanti',
  batteria: 'l’energia',
  mirino: 'la concentrazione',
  smile: 'l’umore',
  trendUp: 'l’andamento nel tempo',
  solito: 'il tuo livello di solito',
  confronto: 'prima e dopo messi a confronto',
  flame: 'la serie di giorni di fila',
  concluso: 'un esperimento chiuso',

  /* le azioni */
  plus: 'creare',
  check: 'fatto',
  scelto: 'questo è quello scelto, fra tanti',
  x: 'chiudere, togliere',
  trash: 'eliminare',
  save: 'salvare',
  annulla: 'tornare indietro di un passo',
  riprova: 'riprovare adesso',
  refresh: 'una cosa che si ripete: un’abitudine',
  arrowRight: 'vai, apri',
  chevronGiu: 'c’è dell’altro in quella direzione',
  presa: 'trascinare',
  lente: 'cercare',
  imbuto: 'filtrare',
  nota: 'aggiungere una nota al volo',
  star: 'la priorità del giorno',
  pin: 'tenuta in cima',
  sparkles: 'i dati di esempio',
  cervello: 'il second brain',

  /* i dati e l’account */
  dati: 'i tuoi dati, tutti insieme',
  download: 'far arrivare un file qui: importare, scaricare',
  upload: 'mandare fuori i dati: esportare, inviare',
  archivio: 'i backup',
  copy: 'copiare',
  share: 'condividere',
  cloud: 'il cloud',
  cloudSpento: 'il cloud non risponde da un po’',
  soloQui: 'i dati stanno solo su questo dispositivo',
  avviso: 'qualcosa non è andato',
  cloudCheck: 'i dati sono salvati nel tuo account',
  logout: 'uscire',

  /* i promemoria */
  suoni: 'i suoni',
  vibrazione: 'la vibrazione',
  movimento: 'le animazioni',
  campana: 'i promemoria',
  campanaOff: 'spegnere i promemoria',

  /* i segni delle aree: nominano un pezzo di vita, e solo quello */
  book: 'area: studio',
  heart: 'area: salute',
  users: 'area: relazioni',
  wallet: 'area: soldi',
  landmark: 'area: casa e burocrazia',
  rocket: 'area: progetti',
  briefcase: 'area: lavoro',
  lightbulb: 'area: idee ed esplorazione',
  casa: 'area: la casa',
  musica: 'area: musica',
  globo: 'area: viaggi e mondo',
  pesi: 'area: allenamento',
  user: 'area: te stesso',
  shield: 'area: sicurezza e difese'
};

/* le figure che stanno accanto a molte frasi restando una cosa sola */
export const GENERICI: NomeSegno[] = ['check', 'plus', 'x', 'trash', 'arrowRight', 'chevronGiu', 'save'];

/* ---------- la scala ----------
   Le icone avevano quattordici misure diverse (da 9 a 28), e nello stesso
   posto ne convivevano tre: un pulsante con la sua da 14 accanto a uno con
   la sua da 18. Sono cinque gradini, uno per ruolo, e non ce n'è un sesto:
   una misura fuori scala viene tirata al gradino più vicino, così non se ne
   reintroduce una per distrazione.

     11  micro    glifo appiccicato a un testo minuscolo (la stellina della
                  priorità, la scadenza dentro una cella di calendario)
     13  piccola  dentro la riga secondaria di un elenco
     15  riga     righe di elenco e pulsanti: il caso normale
     18  azione   l'azione principale, i titoli
     26  grande   stati vuoti e il pulsante tondo

   Lo spessore invece è il contrario: era fisso a 1.8 su una griglia da 24,
   quindi la stessa icona veniva disegnata a 0.9px da 12 e a 1.35px da 18 —
   le piccole sbiadivano e le grandi ingrassavano. Qui lo spessore si ricava
   dalla misura perché il tratto ARRIVI sempre a 1.25px, che è la stessa
   densità del testo accanto. Sopra i 26 il tratto cresce piano, come fanno
   i caratteri quando diventano titoli. */
const SCALA: number[] = [11, 13, 15, 18, 26];
export function gradino(n?: number): number {
  /* `n` arriva anche vuoto: il caso normale è chiamare `<Segno nome="check" />` senza
     misura, e il gradino della riga è il ripiego. */
  const m = Number(n) || 15;
  let vicino = presa(SCALA[0]);
  for (let i = 1; i < SCALA.length; i++) {
    /* a pari distanza si sale: fra 14 e i gradini 13 e 15 vince 15, perché
       una misura tirata verso il basso sparisce, tirata in su no */
    const g = presa(SCALA[i]);
    if (Math.abs(g - m) <= Math.abs(vicino - m)) vicino = g;
  }
  /* oltre la scala (loghi, illustrazioni) si passa la misura così com'è */
  return m > 30 ? m : vicino;
}
export function tratto(size: number): number {
  const sw = 30 / size;
  return Math.round(Math.min(2.5, Math.max(1.15, sw)) * 100) / 100;
}
/* IL DISEGNO DI UN SEGNO, da dare a `Segno` (componenti/componenti.tsx), che è
   l'unico a metterlo in pagina. Lo stesso segno ridà sempre lo stesso oggetto:
   React lo confronta per identità, e uno nuovo a ogni giro vorrebbe dire
   rianalizzare l'SVG a ogni giro. */
const pronti = new Map<string, { __html: string }>();
export function disegnoDi(nome: NomeSegno): { __html: string } {
  let d = pronti.get(nome);
  if (!d) { d = { __html: PATHS[nome] }; pronti.set(nome, d); }
  return d;
}
export const NOMI = Object.keys(PATHS) as NomeSegno[];
/* un nome che arriva dai dati (l'icona di un'area) può essere qualunque cosa */
export function segnoNoto(nome: string | undefined): NomeSegno | undefined {
  return nome && Object.prototype.hasOwnProperty.call(PATHS, nome) ? nome as NomeSegno : undefined;
}
