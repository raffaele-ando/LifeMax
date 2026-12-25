/* I PANNELLI: aprirli, chiuderli, trascinarli, e la modalità. */
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { ganci } from './iscrizioni';
import { avvisoAperto } from './messaggi';
import { $vista, esc, perId } from './nodi';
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

let wireSheet: ((root: HTMLElement) => void) | null = null;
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
/* Scrive solo se il contenuto è davvero cambiato. La colonna a sinistra, la
   barra in basso e il fondo della colonna venivano ricostruiti a OGNI
   ridisegno — cioè anche quando spunti una cosa, e la barra in basso è
   sempre in vista: la pastiglia col numero si buttava via e si rifaceva per
   tornare identica. Confrontare due stringhe costa niente rispetto a
   distruggere e ricreare trenta elementi. */
/* DUE COSE APPESE A UN NODO, e stanno qui perché è dove si usano.
   `__ultimoHtml` è l'HTML che ci abbiamo scritto NOI l'ultima volta;
   `__timerAnim` è la clessidra che toglie la classe dell'animazione. Sono
   proprietà nostre su un elemento del DOM: senza dichiararle il compilatore
   ha ragione a dire che non esistono. */
interface NodoConMemoria extends HTMLElement {
  __ultimoHtml?: string;
  __timerAnim?: ReturnType<typeof setTimeout>;
}

export function scriviSe(el: HTMLElement | null, html: string): boolean {
  if (!el) return false;
  const n = el as NodoConMemoria;
  /* Il confronto è con la stringa che abbiamo scritto NOI, non con
     `innerHTML` riletto: il browser aggiunge `xmlns` a ogni <svg> quando
     serializza, e in quest'app di icone ce n'è in ogni riga. Rileggendo, la
     barra in basso tornava 66 caratteri più lunga di com'era stata scritta,
     il confronto non era mai vero e il guard non serviva a niente. */
  if (n.__ultimoHtml === html) return false;
  n.innerHTML = html;
  n.__ultimoHtml = html;
  return true;
}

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
export let staTornandoSheet = false;
export function mettiStaTornandoSheet(v: typeof staTornandoSheet): void { staTornandoSheet = v; }

export function apriSheet(
  titolo: string,
  html: string,
  onWire?: ((root: HTMLElement) => void) | null,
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
  /* se il corpo di prima era di React, va staccato PRIMA di riscriverlo:
     `innerHTML` gli porterebbe via i nodi da sotto e la sua radice
     resterebbe attaccata a roba che non esiste più */
  ganci.smontaFoglio();
  perId('sheet-corpo').innerHTML = html;
  if ($sheetPanel) $sheetPanel.classList.toggle('sheet-largo', !!largo);
  $sheet.hidden = false;
  bloccaSfondo(true);
  wireSheet = onWire || null;
  if (wireSheet) wireSheet(perId('sheet-corpo'));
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

/* la testa del pannello: il nome di dove sei, e — se ci sei entrato da un
   altro pannello — la via per tornare da dove venivi. Il nome del posto di
   prima sta scritto sul tasto: «‹ Impostazioni» dice dove torni, una
   freccia sola no. */
function scriviTestaSheet(titolo: string): void {
  const t = perId('sheet-titolo');
  const b = perId('sheet-indietro');
  t.textContent = titolo;
  if (!b) return;
  if (pilaSheet.length) {
    const dove = presa(pilaSheet[pilaSheet.length - 1]);
    b.hidden = false;
    b.innerHTML = ICO('chevronGiu', 15) + '<span>' + esc(dove.nome || 'Indietro') + '</span>';
    b.setAttribute('aria-label', 'Torna a ' + (dove.nome || 'indietro'));
  } else {
    b.hidden = true;
    b.innerHTML = '';
  }
}

function tornaIndietroSheet(): void {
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
export function titoloSheetModificabile(valore: string, onCambio: (v: string) => void): void {
  const t = perId('sheet-titolo');
  if (!t) return;
  let nome = valore;
  t.innerHTML = '';
  /* una casella di testo, non un campo a riga sola: i nomi lunghi devono
     andare a capo come faceva il titolo, non scomparire a destra */
  const inp = document.createElement('textarea');
  inp.className = 'sheet-titolo-inp';
  inp.rows = 1;
  inp.value = nome;
  inp.setAttribute('aria-label', 'Nome');
  t.appendChild(inp);
  function adatta() { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 'px'; }
  adatta();
  inp.addEventListener('input', adatta);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  inp.addEventListener('change', function () {
    const v = inp.value.replace(/\s+/g, ' ').trim();
    if (!v) { inp.value = nome; adatta(); return; }
    nome = v;
    inp.value = v;
    adatta();
    onCambio(v);
  });
}

export function chiudiSheet(): void {
  $sheet.hidden = true; wireSheet = null;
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
  perId('sheet-chiudi').innerHTML = ICO('x', 18);
  perId('sheet-chiudi').addEventListener('click', chiudiSheet);
  perId('sheet-indietro').addEventListener('click', tornaIndietroSheet);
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

  /* TRASCINARE IL FOGLIO PER CONGEDARLO
     Su TOUCH, e con gli eventi touch: non è un dettaglio di gusto. Con gli
     eventi pointer il browser, appena capisce che il dito si muove dentro
     qualcosa che può scorrere, si prende il gesto e manda `pointercancel` —
     e da lì il foglio non si trascina più, torna su e basta. L'unico modo per
     dirgli «questo gesto è mio» è `preventDefault()` su `touchmove`, che
     funziona solo se l'ascoltatore NON è passivo. Per questo si ascolta
     `touchstart/touchmove/touchend` e non `pointerdown/pointermove`.
     Come si comporta, come su iOS:
       · dalla maniglia e dalla testata si trascina sempre;
       · dal corpo si trascina se il contenuto è già in cima e il dito va in
         giù — cioè esattamente quando in quella direzione non c'è niente da
         scorrere. In tutti gli altri casi il dito scorre, e non si tocca
         niente di quello che fa il browser;
       · il foglio resta opaco: si schiarisce solo il velo dietro;
       · si decide dopo sei pixel, così un tocco resta un tocco;
       · al rilascio: oltre cento pixel o con un colpo secco si congeda
         scivolando giù, altrimenti torna al suo posto con una molla;
       · un gesto ANNULLATO torna sempre al suo posto: annullato non è finito.
     Col mouse il gesto non esiste (c'è la x), e il limite è lo stesso del
     foglio-dal-basso in CSS: 860px. */
  (function trascinaPerChiudere() {
    const SOGLIA = 6;          /* pixel prima di decidere: sotto, è un tocco */
    const CHIUDE = 100;        /* oltre questo, congeda */
    const VELOCE = 0.5;        /* px/ms: un colpo secco congeda comunque */
    /* dov'era il dito quando è scesso, e da che parte l'ha preso. `dallaPresa`
       e non `presa`: `presa()` in questo progetto è l'affermazione «questo
       c'è», e un nome uguale a due passi di distanza è il modo di leggere la
       riga sbagliata. */
    interface Giu { y: number; x: number; top: number; dallaPresa: boolean }
    let giu: Giu | null = null;
    let modo: null | 'trascina' | 'scorri' = null;
    let dy = 0;
    let campioni: { t: number; y: number }[] = [];
    /* QUANDO è finito un trascinamento, non SE è finito. Con un interruttore
       («ho trascinato: sì») il clic da non far passare era il prossimo che
       arrivava, e dopo un trascinamento il clic non arriva: l'interruttore
       restava armato e si mangiava il tocco DOPO, quello vero. Se capitava
       sulla x o sulla maniglia il foglio non si chiudeva più e l'app restava
       inerte. Adesso è un istante, e vale un decimo di secondo. */
    let finitoIl = 0;
    const VALE = 120;          /* ms: solo il clic che nasce da QUEL gesto */

    function dalBasso(): boolean {
      return !!window.matchMedia && window.matchMedia('(max-width: 860px)').matches;
    }
    /* IL VELO E LA SFOCATURA SCENDONO INSIEME.
       Prima si schiariva solo il velo: tirando giù il foglio la pagina dietro
       diventava più chiara ma restava sfocata fino all'ultimo istante, e poi
       tornava a fuoco di colpo alla chiusura. Da fuori sembrava che il foglio
       non stesse davvero andando via — il gesto diceva «sto tornando alla
       pagina» e la pagina restava illeggibile.
       Adesso la sfocatura scala con lo stesso numero: a metà gesto la pagina
       dietro è a metà strada, e quello che stai per raggiungere si legge già.
       È il gesto che mostra la sua destinazione mentre lo fai — la stessa
       cosa che fa il pinch per chiudere un'app su iOS. */
    /* IL VELO È UN ELEMENTO SUO. Era una variabile CSS sul contenitore: a
       ogni fotogramma del gesto il browser ricalcolava lo stile di TUTTO
       quello che c'è nel foglio, ed era quello a farlo andare a scatti. */
    function scriviVelo(k: number): void {
      const v = $sheet.querySelector<HTMLElement>('.sheet-velo');
      if (v) v.style.opacity = String(k);
    }

    /* qualunque cosa sia rimasta di un gesto interrotto */
    function pulisci(): void {
      if (!$sheetPanel) return;
      /* `sheet-entra` compresa: se il dito arriva mentre il foglio sta ancora
         salendo, l'ingresso finisce lì e non riparte dopo */
      $sheetPanel.classList.remove('sheet-trascina', 'sheet-molla', 'sheet-via', 'sheet-entra');
      $sheetPanel.style.transform = '';
      scriviVelo(1);
    }

    function partenza(e: TouchEvent): void {
      giu = null; modo = null; dy = 0; campioni = [];
      /* un gesto interrotto (dito uscito dallo schermo, foglio chiuso da
         codice a metà trascinamento) lasciava il foglio spostato e il velo
         schiarito: si riparte sempre da pulito */
      pulisci();
      if (!dalBasso() || !$sheetPanel || $sheet.hidden) return;
      if (e.touches.length !== 1) return;          /* due dita non sono questo gesto */
      const t = presa(e.touches[0]);
      const bersaglio = e.target as HTMLElement | null;
      /* dentro un campo il dito seleziona il testo, non trascina il foglio */
      if (bersaglio && bersaglio.closest && bersaglio.closest('input, textarea, select, [contenteditable="true"]')) return;
      const dallaPresa = !!(bersaglio && bersaglio.closest && bersaglio.closest('.sheet-maniglia, .sheet-testa'));
      giu = { y: t.clientY, x: t.clientX, top: $sheetScorre ? $sheetScorre.scrollTop : 0, dallaPresa: dallaPresa };
      campioni = [{ t: e.timeStamp, y: t.clientY }];
    }

    function muovi(e: TouchEvent): void {
      const g = giu;
      if (!g || !$sheetPanel) return;
      if (e.touches.length !== 1) { annullaGesto(); return; }
      const t = presa(e.touches[0]);
      const d = t.clientY - g.y;
      if (modo === null) {
        if (Math.abs(d) < SOGLIA && Math.abs(t.clientX - g.x) < SOGLIA) return;
        /* in orizzontale non è il nostro gesto */
        if (Math.abs(t.clientX - g.x) > Math.abs(d)) { modo = 'scorri'; return; }
        /* si trascina dalla presa, oppure dal corpo quando il contenuto è già
           in cima e il dito va in giù: lì sotto non c'è nulla da scorrere */
        modo = (g.dallaPresa || (d > 0 && g.top <= 0)) ? 'trascina' : 'scorri';
      }
      if (modo !== 'trascina') return;
      /* tirando in SU dalla maniglia il foglio non si muove: non c'è niente
         da spegnere e niente da rimettere a posto dopo */
      if (d <= 0 && !$sheetPanel.classList.contains('sheet-trascina')) return;
      $sheetPanel.classList.add('sheet-trascina');
      /* «questo gesto è mio»: senza questo il browser lo prende per uno
         scorrimento e lo annulla, e il foglio non scende di un pixel */
      if (e.cancelable) e.preventDefault();
      dy = Math.max(0, d);
      $sheetPanel.style.transform = 'translateY(' + dy.toFixed(1) + 'px)';
      /* il velo e la sfocatura si schiariscono, il foglio no */
      scriviVelo(Math.max(0.06, 1 - dy / 420));
      campioni.push({ t: e.timeStamp, y: t.clientY });
      if (campioni.length > 6) campioni.shift();
    }

    function fine(): void {
      if (!giu || !$sheetPanel) return;
      const eraTrascina = modo === 'trascina';
      giu = null; modo = null;
      if (!eraTrascina) return;
      /* `performance.now()` e non `Date.now()`: serve un tempo che scorre
         sempre in avanti e che non si possa fermare da fuori (le prove
         fermano `Date` per avere schermate identiche, e con quello il
         confronto valeva sempre zero: il clic veniva mangiato per sempre) */
      if (dy > SOGLIA) finitoIl = performance.now();
      /* velocità sugli ultimi campioni, non su tutto il gesto: chi rallenta
         prima di lasciare non vuole chiudere */
      let v = 0;
      if (campioni.length > 1) {
        const a = presa(campioni[0]), b = presa(campioni[campioni.length - 1]);
        v = (b.y - a.y) / Math.max(1, b.t - a.t);
      }
      $sheetPanel.classList.remove('sheet-trascina');
      if (dy > CHIUDE || v > VELOCE) { congedaScivolando(); return; }
      molla();
    }

    function molla(): void {
      if (!$sheetPanel) return;
      $sheetPanel.classList.add('sheet-molla');
      $sheetPanel.style.transform = '';
      scriviVelo(1);
      setTimeout(function () { if ($sheetPanel) $sheetPanel.classList.remove('sheet-molla'); }, 320);
    }

    /* Annullato non è finito. `touchcancel` vuol dire che il sistema si è
       preso il gesto (una telefonata, il palmo appoggiato): il foglio torna
       al suo posto, sempre. Trattandolo come un rilascio, un gesto
       interrotto a novanta pixel veniva letto come un colpo secco e
       congedava il foglio da sotto le mani. */
    function annullaGesto(): void {
      if (!giu || !$sheetPanel) return;
      const eraTrascina = modo === 'trascina';
      giu = null; modo = null; dy = 0; finitoIl = 0;
      if (!eraTrascina) return;
      $sheetPanel.classList.remove('sheet-trascina');
      molla();
    }

    function congedaScivolando(): void {
      const pan = $sheetPanel;
      if (!pan) return;
      pan.classList.add('sheet-via');
      pan.style.transform = 'translateY(100%)';
      scriviVelo(0);
      let fatto = false;
      function poi() {
        if (fatto) return; fatto = true;
        if (!pan) return;
        pan.classList.remove('sheet-via');
        pan.style.transform = '';
        scriviVelo(1);
        chiudiSheet();
      }
      pan.addEventListener('transitionend', poi, { once: true });
      setTimeout(poi, 300);
    }

    $sheet.addEventListener('touchstart', partenza, { passive: true });
    /* NON passivo: è la sola condizione in cui `preventDefault()` conta */
    $sheet.addEventListener('touchmove', muovi, { passive: false });
    $sheet.addEventListener('touchend', fine);
    $sheet.addEventListener('touchcancel', annullaGesto);
    /* un trascinamento che finisce sopra un pulsante non lo preme: si mangia
       solo il clic che arriva subito dopo, non il prossimo che capita */
    $sheet.addEventListener('click', function (e) {
      if (!finitoIl || performance.now() - finitoIl > VALE) return;
      finitoIl = 0;
      e.stopPropagation(); e.preventDefault();
    }, true);
    /* se il foglio si chiude mentre il dito lo teneva, niente resta appeso */
    document.addEventListener('lm:sheet-chiuso', function () {
      giu = null; modo = null; dy = 0; finitoIl = 0; pulisci();
    });
  })();
}
