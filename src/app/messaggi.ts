/* I MESSAGGI CHE PASSANO E GLI AVVISI CHE CHIEDONO, con «Annulla». */
import { LM } from '../dati/dati';
import { flyXp } from '../gesti/animazioni';
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { render } from './app';
import { $sheet, bloccaSfondo, entraFuoco, esceFuoco, verificaModalita } from './fogli';
import { esc, perId } from './nodi';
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
export function avviso(opz: OpzAvviso, onSi?: () => void, onNo?: () => void): void {
  if (avvisoAperto) { if (onNo) onNo(); return; }
  const ovl = document.createElement('div');
  ovl.className = 'avviso-ovl';
  ovl.innerHTML = '<div class="avviso" role="alertdialog" aria-modal="true" aria-labelledby="avv-tit"' +
    (opz.testo ? ' aria-describedby="avv-txt"' : '') + ' tabindex="-1">' +
    '<h2 id="avv-tit">' + esc(opz.titolo) + '</h2>' +
    (opz.testo ? '<p id="avv-txt">' + esc(opz.testo) + '</p>' : '') +
    '<div class="avviso-azioni">' +
    '<button class="btn btn-grande avv-no">' + esc(opz.annulla || 'Annulla') + '</button>' +
    '<button class="btn btn-grande ' + (opz.pericolo ? 'btn-pericolo' : 'btn-primario') + ' avv-si">' + esc(opz.azione || 'Continua') + '</button>' +
    '</div></div>';
  document.body.appendChild(ovl);
  avvisoAperto = ovl;
  const pannello = presa(ovl.querySelector<HTMLElement>('.avviso'));
  /* se l'avviso arriva sopra un pannello, anche quello diventa inerte */
  const sottostante = $sheet.hidden ? null : $sheet;
  if (sottostante) sottostante.setAttribute('inert', '');
  bloccaSfondo(true);
  entraFuoco(pannello);
  let risposto = false;
  function chiudi(conSi?: boolean) {
    if (!avvisoAperto) return;
    avvisoAperto = null;
    ovl.remove();
    if (!conSi && !risposto && onNo) { risposto = true; onNo(); }
    if (sottostante) sottostante.removeAttribute('inert');
    bloccaSfondo(false);
    esceFuoco();
    verificaModalita();
  }
  presa(ovl.querySelector<HTMLElement>('.avv-no')).addEventListener('click', function () { chiudi(false); });
  presa(ovl.querySelector<HTMLElement>('.avv-si')).addEventListener('click', function () {
    risposto = true; chiudi(true); if (onSi) onSi();
  });
  /* fuori dall'avviso e Esc = annulla: la via d'uscita non deve mai mancare */
  let giuDentro = false;
  ovl.addEventListener('pointerdown', function (e) { giuDentro = e.target !== ovl; }, true);
  ovl.addEventListener('click', function (e) {
    const d = giuDentro; giuDentro = false;
    if (e.target === ovl && !d) chiudi();
  });
  ovl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); chiudi(); } });
  /* la funzione ha un nome perché si stacca da sé: si chiama `viaEsc` e non
     `esc`, che in questo file è la fuga dell'HTML e la copriva */
  document.addEventListener('keydown', function viaEsc(e) {
    if (e.key === 'Escape' && avvisoAperto === ovl) { chiudi(); document.removeEventListener('keydown', viaEsc); }
    if (!avvisoAperto) document.removeEventListener('keydown', viaEsc);
  });
}

/* ---------- toast ---------- */

/* un toast con un tasto: «Annulla», e cosa fare se lo si tocca */
export interface AzioneToast { eti: string; fai: () => void }
/* SUL TELEFONO I MESSAGGI STANNO IN BASSO, sopra la barra: in alto coprivano
   le linguette per tre secondi (sette con «Annulla»), e «Annulla» era il
   punto più lontano dal pollice. La misura è la stessa del foglio di stile. */
function inBasso(): boolean { return window.matchMedia('(max-width: 860px)').matches; }
export function toast(testo: string, xp?: number, icona?: string, azione?: AzioneToast): void {
  const zona = perId('toast-zona');
  const t = document.createElement('div');
  t.className = 'toast' + (azione ? ' toast-lungo' : '');
  t.innerHTML = (icona ? ICO(icona, 15) : ICO('check', 15)) + '<span>' + esc(testo) + '</span>' +
    (xp ? ' <span class="xp">+' + xp + ' punti</span>' : '') +
    (azione ? '<button class="toast-azione">' + esc(azione.eti) + '</button>' : '');
  zona.appendChild(t);
  let ty0 = -1, tdy = 0;
  t.addEventListener('touchstart', function (e) { const p = e.touches[0]; ty0 = p ? p.clientY : -1; tdy = 0; t.style.transition = 'none'; }, { passive: true });
  t.addEventListener('touchmove', function (e) {
    const p = e.touches[0]; if (!p || ty0 < 0) return;
    /* si butta via verso il bordo da cui è arrivato: giù sul telefono, su
       sul computer */
    tdy = inBasso() ? Math.max(0, p.clientY - ty0) : Math.min(0, p.clientY - ty0);
    if (e.cancelable) e.preventDefault();
    t.style.transform = 'translateY(' + tdy + 'px)'; t.style.opacity = String(Math.max(0, 1 - Math.abs(tdy) / 80));
  }, { passive: false });
  t.addEventListener('touchend', function () {
    ty0 = -1; t.style.transition = '';
    if (Math.abs(tdy) > 24) t.remove(); else { t.style.transform = ''; t.style.opacity = ''; }
  });
  if (azione) {
    const tasto = t.querySelector<HTMLElement>('.toast-azione');
    if (tasto) tasto.addEventListener('click', function () { t.remove(); azione.fai(); });
  }
  setTimeout(function () { t.remove(); }, azione ? 7000 : 3000);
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
export function conAnnulla(testo: string, icona: string, fai: () => void): void {
  const foto = LM.fotografa();
  fai();
  const cambio = LM.cambioDa(foto);
  toast(testo, 0, icona, { eti: 'Annulla', fai: function () {
    if (!LM.disfa(cambio)) { toast(LM.motivoRifiuto() || 'Questa modifica non si può più annullare.', 0, 'aiuto'); return; }
    render();
    toast('Ripristinato.', 0, 'annulla');
  } });
}

/* feedback per una spunta: XP che volano + toast quando si completa;
   avviso «spunta tolta» (con gli XP restituiti) quando si annulla per errore */
export function feedbackSpunta(ev: { currentTarget: EventTarget | null }, xp: number, doneMsg: string, icona?: string): void {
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
