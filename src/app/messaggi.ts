/* I MESSAGGI CHE PASSANO E GLI AVVISI CHE CHIEDONO, con «Annulla». */
import { LM } from '../dati/dati';
import { flyXp } from '../gesti/animazioni';
import type { NomeSegno } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { render } from './app';
import { $sheet, bloccaSfondo, entraFuoco, esceFuoco, verificaModalita } from './fogli';
import { disegnaPezzo, smontaPezzo } from './iscrizioni';
import { perId } from './nodi';
import { festeggia } from './suoni';

/* ---------- avvisi ----------
   Le domande importanti le fa l'app, non il browser. Un confirm() di
   sistema arriva senza titolo, con i pulsanti «OK/Annulla» che non dicono
   cosa stanno per fare, e su iPhone si presenta come un avviso del sito.
   Le linee guida Apple (Alerts) chiedono l'opposto: un titolo che è la
   domanda, una riga che spiega la conseguenza, e pulsanti che nominano
   l'azione — con quella distruttiva in rosso. */
/* la domanda che sta aperta adesso: una sola, e chi ne fa una seconda mentre
   la prima è lì riceve un «no» invece di sovrapporsi */
export let avvisoAperto: HTMLElement | null = null;

/* LE PAROLE DI UNA DOMANDA. `azione` e `annulla` nominano quello che fa il
   tasto — «Carica l'esempio», non «OK» — ed è il motivo per cui questa
   funzione esiste invece di `confirm()`. */
export interface OpzAvviso {
  titolo: string;
  testo?: string;
  azione?: string;
  annulla?: string;
  pericolo?: boolean;
}
/* quello che la domanda aperta sta chiedendo: lo disegna cornice/Avviso.tsx */
export let domanda: OpzAvviso | null = null;
export let rispondi: (si: boolean) => void = function () { /* nessuna domanda */ };

export function avviso(opz: OpzAvviso, onSi?: () => void, onNo?: () => void): void {
  if (avvisoAperto) { if (onNo) onNo(); return; }
  const ovl = document.createElement('div');
  ovl.className = 'avviso-ovl';
  document.body.appendChild(ovl);
  avvisoAperto = ovl;
  /* se l'avviso arriva sopra un pannello, anche quello diventa inerte */
  const sottostante = $sheet.hidden ? null : $sheet;
  if (sottostante) sottostante.setAttribute('inert', '');
  bloccaSfondo(true);
  domanda = opz;
  rispondi = function (si) {
    if (avvisoAperto !== ovl) return;
    avvisoAperto = null; domanda = null;
    document.removeEventListener('keydown', viaEsc);
    smontaPezzo(ovl);
    ovl.remove();
    if (!si && onNo) onNo();
    if (sottostante) sottostante.removeAttribute('inert');
    bloccaSfondo(false);
    esceFuoco();
    verificaModalita();
    if (si && onSi) onSi();
  };
  disegnaPezzo('avviso', ovl);
  entraFuoco(presa(ovl.querySelector<HTMLElement>('.avviso')));
  /* fuori dall'avviso e Esc = annulla: la via d'uscita non deve mai mancare */
  let giuDentro = false;
  ovl.addEventListener('pointerdown', function (e) { giuDentro = e.target !== ovl; }, true);
  ovl.addEventListener('click', function (e) {
    const d = giuDentro; giuDentro = false;
    if (e.target === ovl && !d) rispondi(false);
  });
  ovl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); rispondi(false); } });
  function viaEsc(e: KeyboardEvent) { if (e.key === 'Escape') rispondi(false); }
  document.addEventListener('keydown', viaEsc);
}

/* ---------- toast ---------- */

/* un toast con un tasto: «Annulla», e cosa fare se lo si tocca */
export interface AzioneToast { eti: string; fai: () => void }
/* SUL TELEFONO I MESSAGGI STANNO IN BASSO, sopra la barra: in alto coprivano
   le linguette per tre secondi (sette con «Annulla»), e «Annulla» era il
   punto più lontano dal pollice. La misura è la stessa del foglio di stile. */
export function inBasso(): boolean { return window.matchMedia('(max-width: 860px)').matches; }
/* quelli in vista adesso: li disegna cornice/Messaggi.tsx */
export interface Messaggio { id: number; testo: string; xp: number; icona: NomeSegno; azione: AzioneToast | undefined }
export let messaggi: Messaggio[] = [];
let ultimo = 0;
function disegna(): void { disegnaPezzo('messaggi', perId('toast-zona')); }
export function togliMessaggio(id: number): void {
  if (!messaggi.some(function (m) { return m.id === id; })) return;
  messaggi = messaggi.filter(function (m) { return m.id !== id; });
  disegna();
}
export function toast(testo: string, xp?: number, icona?: NomeSegno, azione?: AzioneToast): void {
  const id = ++ultimo;
  messaggi = messaggi.concat({ id: id, testo: testo, xp: xp || 0, icona: icona || 'check', azione: azione });
  disegna();
  setTimeout(function () { togliMessaggio(id); }, azione ? 7000 : 3000);
}

/* Le linee guida Apple preferiscono l'annulla alla domanda: chiedere
   conferma ogni volta trasforma un gesto in una pratica, e chi la vede
   dieci volte al giorno smette di leggerla. Quindi le cancellazioni
   piccole si fanno subito, e per qualche secondo si possono rimettere a
   posto. Restano dietro un avviso solo quelle che portano via tutto. */
/* L'ANNULLA DISFA IL GESTO, NON TORNA ALLO STATO DI PRIMA (verifica 4,
   V4-01). Prima si rimetteva la foto di com'era tutto prima del gesto: in
   quei sette secondi poteva arrivare dal cloud una cosa fatta sul telefono,
   e «Annulla» la cancellava ovunque. Adesso si tiene solo la differenza che
   il gesto ha fatto, e si disfa quella; se nel frattempo una delle cose
   toccate è cambiata altrove, non si tocca niente e lo si dice. */
export function conAnnulla(testo: string, icona: NomeSegno, fai: () => void): void {
  const foto = LM.fotografa();
  fai();
  const cambio = LM.cambioDa(foto);
  toast(testo, 0, icona, { eti: 'Annulla', fai: function () {
    if (!LM.disfa(cambio)) { toast(LM.motivoRifiuto() || 'Questa modifica non si può più annullare.', 0, 'avviso'); return; }
    render();
    toast('Ripristinato.', 0, 'annulla');
  } });
}

/* feedback per una spunta: XP che volano + toast quando si completa;
   avviso «spunta tolta» (con gli XP restituiti) quando si annulla per errore */
export function feedbackSpunta(ev: { currentTarget: EventTarget | null }, xp: number, doneMsg: string, icona?: NomeSegno): void {
  if (xp > 0) {
    const dove = ev.currentTarget as HTMLElement | null;
    if (!dove) return;
    const r = dove.getBoundingClientRect();
    flyXp(r.left + r.width / 2, r.top, xp);
    /* lo scoppio attorno al dito, non la pioggia: spuntare una riga in un
       elenco è un gesto piccolo, e una festa grande su un gesto piccolo la
       svaluta per quando servirà davvero */
    festeggia('leggero', r.left + r.width / 2, r.top + r.height / 2);
    toast(doneMsg, xp, icona);
  } else if (xp < 0) {
    toast('Attività di nuovo da fare (' + xp + ' punti)', 0, 'annulla');
  }
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaMessaggi(): void {
  /* con la tastiera aperta il fondo dello schermo è dietro ai tasti: quanto è
     alta lo dice la finestra visibile, e il messaggio le sta sopra */
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const misura = function (): void {
      const k = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--tastiera', (k > 120 && vv.scale < 1.05 ? k : 0) + 'px');
    };
    vv.addEventListener('resize', misura);
    vv.addEventListener('scroll', misura);
  }
}
