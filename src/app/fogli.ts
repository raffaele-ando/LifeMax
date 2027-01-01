/* I PANNELLI: aprirli, chiuderli, trascinarli, e la modalità. */
import { avviaChiudiTrascinando } from '../gesti/chiudi-trascinando';
import { presa } from '../tipi/presa';
import { disegnaPezzo, ganci } from './iscrizioni';
import { avvisoAperto } from './messaggi';
import { $vista, perId } from './nodi';
import { $ovl } from './nota-rapida';
import { $conc, chiudiConcentrazione, concentrazioneAperta } from './viste/timer';

/* ---------- pannello (sheet) ---------- */

export const $sheet = perId('sheet-overlay');
/* Toccare fuori chiude — ma solo se il tocco è NATO fuori. Premendo dentro
   al foglio e rilasciando oltre il suo bordo (il dito che scivola via da un
   pulsante, il mouse trascinato) il clic arriva all'antenato comune, cioè
   all'overlay, e il foglio si chiudeva da solo: hai cambiato idea su un
   pulsante e ti sei ritrovato senza pannello. */
/* Si ricorda solo il caso che va impedito — «il tocco è nato DENTRO» — e in
   tutti gli altri si chiude. Al contrario (ricordare «è nato fuori») un clic
   senza un pointerdown davanti, come quello che manda una tecnologia
   assistiva o una prova automatica, non avrebbe chiuso niente. */
let giuDentroSheet = false;
/* quando un campo del foglio ha appena avuto il fuoco o cambiato valore:
   chiudendosi, il selettore dell'ora di Android manda un clic che può
   cadere sul velo, e il foglio si richiudeva appena scelto l'orario */
let campoToccato = 0;

const $sheetPanel = $sheet.querySelector<HTMLElement>('.sheet');
/* CHI SCORRE dentro il pannello. Non è più il pannello: il pannello sta
   fermo (testata e maniglia comprese) e scorre il suo corpo. Chi ha
   bisogno della posizione dello scorrimento — il gesto per chiudere, e il
   ritorno in cima quando il pannello cambia contenuto — deve chiederla a
   lui, se no legge sempre zero e il gesto parte anche a metà pagina. */
const $sheetScorre = $sheet.querySelector<HTMLElement>('.sheet-corpo');
/* Anima l'ingresso UNA volta e poi toglie la classe: se restasse attaccata,
   ogni elemento ricreato dopo (una spunta, un filtro) ripartirebbe con la
   stessa animazione e sembrerebbe un refresh continuo. */
/* Cambiare PAGINA e cambiare SEZIONE non sono la stessa cosa, e non devono
   avere la stessa animazione. Le tre sezioni di «Oggi» (Adesso, La giornata,
   Rituali) sono tre indirizzi diversi, quindi ogni passaggio finiva in
   «cambio pagina»: si rialzava tutto a scaglioni, titolo compreso, e anche
   la riga di linguette che avevi appena toccato — quella spariva e tornava
   sotto il dito. Settecentocinquanta millisecondi in cui si muove ogni
   cosa: da fuori è una ricarica. Nelle altre pagine (Attività, Andamento)
   si anima solo il corpo e l'intestazione sta ferma. Ora fanno tutte così:
   `sezione` lascia in pace il titolo e le linguette. */
/* la clessidra che toglie la classe dell'animazione, appesa al nodo stesso */
interface NodoConMemoria extends HTMLElement { __timerAnim?: ReturnType<typeof setTimeout> }

/* RIPARTIRE SENZA RIFARE I CONTI DELL'IMPAGINAZIONE.
   Per far ripartire un'animazione CSS il modo che si trova scritto ovunque
   è togliere la classe, leggere `offsetWidth` per costringere il browser a
   prendere atto, e rimetterla. Quella lettura però rifà l'impaginazione di
   tutto quello che c'è dentro — e capita nell'istante peggiore, subito dopo
   che la pagina è stata riscritta da capo: col profilatore era la voce più
   cara di un cambio di schermata, 107 ms su dodici cambi.
   `getAnimations()` fa la stessa cosa senza impaginare: annulla quelle che
   stanno girando, e la classe rimessa ne fa partire una nuova. */
let girata = 0;
export function animaIngresso(el: HTMLElement | null, sezione?: boolean, verso?: number): void {
  if (!el) return;
  const n = el as NodoConMemoria;
  const dove = verso || 0;
  /* DI LATO, SE DI LATO SI E' ANDATI.
     Cambiando sezione ogni figlio della pagina saliva da sedici pixel piu'
     in basso sfumando, uno dopo l'altro, per mezzo secondo buono. Salire
     sfumando e' il movimento di «e' arrivata una pagina nuova», ed e'
     esattamente quello che si sentiva scorrendo di lato: sembrava che il
     sito si ricaricasse da capo invece di essersi spostato di una casella.
     Le sezioni di una pagina stanno UNA ACCANTO ALL'ALTRA — la riga di
     linguette lo dice — quindi il movimento che le lega e' orizzontale, e
     va nel verso in cui ci si e' spostati. Vale anche toccando la linguetta,
     non solo sfogliando: il modello dello spazio e' lo stesso comunque ci
     si arrivi.
     E' anche molto meno lavoro: una animazione sola sul contenitore invece
     di una per ogni figlio, e la sola `transform` che la scheda grafica sa
     fare da sé. */
  const cls = sezione ? (dove > 0 ? 'sez-enter-dx' : (dove < 0 ? 'sez-enter-sx' : 'sez-enter')) : 'vista-enter';
  el.classList.remove('sez-enter-dx');
  el.classList.remove('sez-enter-sx');
  el.classList.remove('vista-enter');
  el.classList.remove('sez-enter');
  /* PER FAR RIPARTIRE UN'ANIMAZIONE NON SERVE NÉ IMPAGINARE NÉ CHIEDERE.
     `void offsetWidth` rifà l'impaginazione di tutto; `getAnimations()` non
     impagina ma costringe lo stesso a rifare i conti dello stile — col
     profilatore erano 72 ms su un'apertura di schermata. Basta cambiare
     NOME all'animazione: due classi che si danno il cambio, e il browser ne
     vede una nuova senza che nessuno gli abbia chiesto niente. */
  girata = girata ? 0 : 1;
  el.classList.remove('anim-a'); el.classList.remove('anim-b');
  el.classList.add(girata ? 'anim-a' : 'anim-b');
  el.classList.add(cls);
  if (n.__timerAnim) clearTimeout(n.__timerAnim);
  n.__timerAnim = setTimeout(function () { el.classList.remove(cls); }, 900);
}

/* ---------- modalità ----------
   Un pannello modale, secondo le linee guida Apple, prende davvero il
   controllo: quello che c'è sotto non si tocca e non si raggiunge, il
   fuoco entra dentro, il tasto Tab gira in tondo lì dentro, e quando si
   chiude il fuoco torna esattamente da dove era partito. Prima il fuoco
   restava fuori: con la tastiera si continuava a girare per la pagina
   dietro senza vedere dove si era, e chi usa un lettore di schermo
   leggeva il contenuto coperto. */
/* i pannelli si possono impilare (un avviso sopra un pannello): si tiene
   la pila, così l'ultimo che si chiude restituisce il fuoco a quello sotto
   e lo sfondo torna vivo solo quando non c'è più niente sopra. */
export const pilaModali: { pannello: HTMLElement; prima: Element | null }[] = [];

function focalizzabili(radice: HTMLElement): HTMLElement[] {
  const tutti = Array.prototype.slice.call(radice.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )) as HTMLElement[];
  return tutti.filter(function (e) { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
}

/* il resto dell'app diventa inerte: niente clic, niente Tab, niente voce */
export function isolaSfondo(attiva: boolean): void {
  ['.app', '.tabbar', '#banda-demo'].forEach(function (sel) {
    document.querySelectorAll<HTMLElement>(sel).forEach(function (el) {
      if (attiva) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
      else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    });
  });
}

export function entraFuoco(pannello: HTMLElement, suCampo?: boolean): void {
  pilaModali.push({ pannello: pannello, prima: document.activeElement });
  isolaSfondo(true);
  setTimeout(function () {
    /* il fuoco va sul pannello, non sul primo campo: mettere a fuoco un
       campo apre la tastiera del telefono anche quando il pannello serve
       solo per leggere. Fa eccezione la cattura, che esiste per scrivere. */
    const campo = suCampo ? focalizzabili(pannello).filter(function (e) {
      return /input|textarea/i.test(e.tagName) && (e as HTMLInputElement).type !== 'button';
    })[0] : null;
    (campo || pannello).focus();
  }, 30);
}
export function esceFuoco(): void {
  const uscito = pilaModali.pop();
  /* sotto a un pannello può esserci il timer a schermo intero: allora il resto
     dell'app resta inerte anche quando il pannello se ne va */
  if (!pilaModali.length) isolaSfondo(concentrazioneAperta());
  if (!uscito) return;
  /* si torna dove si era. Se quel pulsante nel frattempo è stato
     ridisegnato, il fuoco va sul contenuto della pagina: mai sul nulla,
     o col Tab si ricomincia dall'inizio del documento. */
  const valido = !!uscito.prima && uscito.prima !== document.body && document.contains(uscito.prima);
  const dove = (valido ? uscito.prima : $vista) as HTMLElement;
  if (dove) { try { dove.focus({ preventScroll: true }); } catch (e) { void e; } }
}

/* Come si torna da dove si è entrati. Cinque pannelli si aprono da dentro
   un altro — «Aree», «Sonno e pasti», «Backup», «Primi passi»,
   «Registro tecnico» tutti da «Impostazioni» — e finora non c'era modo
   di tornare indietro: chiudevi e riaprivi. Chi apre un pannello dice come
   si riapre lui, e da lì in poi il ritorno è automatico. */
/* COME SI RIAPRE UN PANNELLO: il suo nome (che finisce scritto sul tasto
   «‹ Impostazioni») e la funzione che lo rimette in piedi. */
export interface Riapri { nome: string; apri: () => void }

let pilaSheet: Riapri[] = [];
let riapriCorrente: Riapri | null = null;
let staTornandoSheet = false;

export function apriSheet(
  titolo: string,
  monta: (root: HTMLElement) => void,
  largo?: boolean,
  riapri?: Riapri | null
): void {
  /* Un pannello che ne apre un altro (impostazioni → «le tue aree») non è
     un secondo pannello: è lo stesso foglio con dentro un'altra cosa. Se
     si entrasse di nuovo nella modalità, la pila si riempirebbe di un
     livello che nessuno toglie e il resto dell'app resterebbe inerte —
     cioè non cliccabile — per sempre. */
  const giaAperto = !$sheet.hidden;
  /* Riaprire IL PANNELLO CHE È GIÀ APERTO non è entrare in un altro: se si
     impilasse, la via del ritorno porterebbe a se stessa e il tasto
     «Indietro» resterebbe acceso per sempre. Capita davvero adesso che la
     porta delle impostazioni sta nella barra in basso: si tocca due volte. */
  const stessoDiPrima = !!(riapri && riapriCorrente && riapri.nome === riapriCorrente.nome);
  if (!giaAperto) pilaSheet = [];
  else if (!staTornandoSheet && !stessoDiPrima && riapriCorrente) pilaSheet.push(riapriCorrente);
  riapriCorrente = riapri || null;
  scriviTestaSheet(titolo);
  /* il corpo di prima si stacca da solo: `monta` smonta e rimonta */
  if ($sheetPanel) $sheetPanel.classList.toggle('sheet-largo', !!largo);
  $sheet.hidden = false;
  bloccaSfondo(true);
  monta(perId('sheet-corpo'));
  if (giaAperto) { if ($sheetScorre) $sheetScorre.scrollTop = 0; if ($sheetPanel) $sheetPanel.focus({ preventScroll: true }); }
  else { animaIngressoSheet(); if ($sheetPanel) entraFuoco($sheetPanel); }
}

/* L'ingresso del foglio: una volta, quando si apre. La classe se ne va da
   sola appena l'animazione finisce, così nessun'altra classe può farla
   ricominciare (vedi `.sheet-entra` nel foglio di stile). */
function animaIngressoSheet(): void {
  if (!$sheetPanel) return;
  const pan = $sheetPanel;
  $sheetPanel.classList.remove('sheet-entra');
  /* si rilegge una proprietà per forzare il ricalcolo: senza, togliere e
     rimettere la classe nello stesso giro non riparte */
  void $sheetPanel.offsetWidth;
  $sheetPanel.classList.add('sheet-entra');
  const via = function () { pan.classList.remove('sheet-entra'); };
  pan.addEventListener('animationend', via, { once: true });
  setTimeout(via, 500);
}

/* la testa del pannello: la disegna cornice/TestaFoglio.tsx. `giro` cambia a ogni
   pannello, così il campo del nome riparte da capo. */
export let testaFoglio: { titolo: string; indietro: string | null; modifica: ((v: string) => void) | null; giro: number } = { titolo: '', indietro: null, modifica: null, giro: 0 };
function scriviTestaSheet(titolo: string, modifica?: (v: string) => void): void {
  const prima = pilaSheet[pilaSheet.length - 1];
  testaFoglio = { titolo: titolo, indietro: prima ? prima.nome : null, modifica: modifica || null, giro: testaFoglio.giro + 1 };
  disegnaTestaFoglio();
}
export function disegnaTestaFoglio(): void { disegnaPezzo('testa-foglio', presa($sheet.querySelector<HTMLElement>('.sheet-testa'))); }

export function tornaIndietroSheet(): void {
  const dove = pilaSheet.pop();
  if (!dove) { chiudiSheet(); return; }
  riapriCorrente = null;
  staTornandoSheet = true;
  dove.apri();
  staTornandoSheet = false;
}
/* Il nome di una cosa si cambia dove lo si legge: nel titolo del
   pannello. Prima c'era una riga «Nome» con dentro un campo, cioè lo
   stesso testo scritto due volte a tre centimetri di distanza. */
export function titoloSheetModificabile(valore: string, onCambio: (v: string) => void): void { scriviTestaSheet(valore, onCambio); }

export function chiudiSheet(): void {
  $sheet.hidden = true;
  ganci.smontaFoglio();
  document.dispatchEvent(new CustomEvent('lm:sheet-chiuso'));
  if ($sheetPanel) $sheetPanel.classList.remove('sheet-largo');
  bloccaSfondo(false);
  esceFuoco();
  verificaModalita();
}

/* Rete di sicurezza: se non c'è più niente di aperto, l'app deve essere
   viva. Un livello di modalità rimasto appeso non si vede — si scopre
   scoprendo che l'app non risponde più a niente. */
export function verificaModalita(): void {
  const qualcosaAperto = !$sheet.hidden || !$ovl.hidden || !!avvisoAperto;
  if (qualcosaAperto) return;
  pilaModali.length = 0;
  isolaSfondo(false);
  if (document.body.classList.contains('sfondo-fermo')) bloccaSfondo(false);
}

/* Con un pannello aperto la pagina sotto deve stare FERMA: prima si poteva
   scorrere (e cliccare) il contenuto dietro, con lo sfocato che restava sul
   posto e mostrava un taglio netto. Congeliamo lo scorrimento mantenendo la
   posizione, e lo restituiamo alla chiusura. */
let scrollCongelato = 0;
export function bloccaSfondo(attiva: boolean): void {
  /* c'è ancora qualcosa sopra? allora lo sfondo resta fermo */
  const altro = document.querySelector<HTMLElement>('.overlay:not([hidden]), .sheet-overlay:not([hidden]), .avviso-ovl');
  if (attiva) {
    if (document.body.classList.contains('sfondo-fermo')) return;
    scrollCongelato = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.style.top = (-scrollCongelato) + 'px';
    document.body.classList.add('sfondo-fermo');
  } else {
    if (!document.body.classList.contains('sfondo-fermo')) return;
    if (altro) return; // c'è ancora un altro pannello aperto
    document.body.classList.remove('sfondo-fermo');
    document.body.style.top = '';
    window.scrollTo(0, scrollCongelato);
  }
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaFogli(): void {
  /* la maniglia è il comando di chiusura col dito: si trascina giù, e se la
     si tocca chiude. Non è una decorazione accanto a una x. */
  perId('sheet-maniglia').addEventListener('click', chiudiSheet);
  $sheet.addEventListener('pointerdown', function (e) { giuDentroSheet = e.target !== $sheet; }, true);
  ['focusin', 'change', 'input'].forEach(function (ev) {
    $sheet.addEventListener(ev, function (e) {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) campoToccato = Date.now();
    }, true);
  });
  $sheet.addEventListener('click', function (e) {
    var dentro = giuDentroSheet; giuDentroSheet = false;
    if (Date.now() - campoToccato < 1200) return;
    if (e.target === $sheet && !dentro) chiudiSheet();
  });
  /* Tab gira dentro il pannello aperto invece di uscirne */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && concentrazioneAperta()) { chiudiConcentrazione(); return; }
    if (e.key !== 'Tab') return;
    const pannello = avvisoAperto ? avvisoAperto.querySelector<HTMLElement>('.avviso')
      : (!$sheet.hidden ? $sheetPanel : (!$ovl.hidden ? $ovl.querySelector<HTMLElement>('.pannello-cattura') : (concentrazioneAperta() ? $conc : null)));
    if (!pannello) return;
    const f = focalizzabili(pannello);
    if (!f.length) { e.preventDefault(); pannello.focus(); return; }
    const primo = presa(f[0]), ultimo = presa(f[f.length - 1]);
    if (!pannello.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? ultimo : primo).focus(); return; }
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
  });

  avviaChiudiTrascinando($sheet, $sheetPanel, $sheetScorre, chiudiSheet);
}
