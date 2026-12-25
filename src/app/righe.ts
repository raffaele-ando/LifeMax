/* LE RIGHE CONDIVISE: aggiunta rapida, aree, testata della pagina. */
import { LM } from '../dati/dati';
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import type { Area } from '../tipi/stato';
import { esc } from './nodi';

/* ---------- riga di aggiunta rapida ----------
   Aggiungere è la cosa che si fa più spesso e più di fretta: se il campo
   sta in fondo alla pagina, il pensiero si perde prima di arrivarci — con
   l'attenzione che salta, la finestra utile tra «mi è venuto in mente» e
   «l'ho scritto» si misura in secondi. Quindi sta in cima.

   Ma in cima non può occupare mezzo schermo, o coprirebbe proprio ciò che
   si è venuti a vedere. Quindi è UNA riga: il campo e il più. Le opzioni
   per pianificare (quando, area, giorni) si aprono solo mentre scrivi —
   cioè esattamente quando non stai leggendo la lista — e si richiudono da
   sole appena hai finito. A riposo non costa niente.

   Su un telefono c'è un motivo in più: la tastiera copre il fondo dello
   schermo, e un campo in basso finisce sotto la tastiera che serve a
   riempirlo. In alto resta sempre visibile. */

/* L'etichetta di un gruppo. Porta il segno della cosa che nomina, quando
   quella cosa ha già un segno suo: dentro una scheda lunga è quello che
   fa trovare il blocco giusto senza rileggere tutte le intestazioni. Dove
   un segno onesto non c'è — «Dopo questa», «Le altre» — non se ne inventa
   uno: un glifo scelto per riempire il posto è una figura in più da
   decifrare, non un aiuto.  */
export function etichetta(testo: string, ico?: string, conta?: number | string): string {
  return '<div class="lista-eti">' + (ico ? ICO(ico, 11) : '') + testo +
    (conta != null ? ' <span>' + conta + '</span>' : '') + '</div>';
}

export function rigaAggiunta(id: string, segnaposto: string, opzioniHtml?: string): string {
  return '<form class="agg" id="' + id + '" autocomplete="off" novalidate>' +
    '<div class="agg-riga">' +
    '<input type="text" class="agg-testo" placeholder="' + esc(segnaposto) + '" aria-label="' + esc(segnaposto) + '" enterkeyhint="done">' +
    /* il segno più dice da sé cosa fa: quando lo schermo è strettissimo la
       scritta sparisce e il tasto resta comunque comprensibile */
    '<button class="btn btn-mini btn-tinta agg-ok" type="submit" aria-label="Aggiungi">' + ICO('plus', 15) + '<span class="agg-ok-eti">Aggiungi</span></button></div>' +
    (opzioniHtml ? '<div class="agg-opz" hidden>' + opzioniHtml + '</div>' : '') +
    '</form>';
}

/* i form già collegati: vedi il commento dentro a `wireRigaAggiunta` */
export const collegate = new WeakSet<Element>();

/* Collega la riga: le opzioni si aprono al primo carattere, si chiudono
   quando il campo torna vuoto e si perde il fuoco. `onInvio(testo, opz)`
   riceve il testo e il contenitore delle opzioni. */
export function wireRigaAggiunta(scope: ParentNode, id: string, onInvio: (testo: string, opz: HTMLElement) => void): void {
  const form = scope.querySelector<HTMLElement>('#' + id);
  if (!form) return;
  /* UNA VOLTA SOLA PER NODO, e non è prudenza: è una perdita misurata.
     Chi chiama è un effetto di React che gira a ogni ridisegno, e React il
     `<form>` lo TIENE fra un disegno e l'altro — è lo stesso nodo. Senza
     questo controllo ogni giro ne attaccava altri cinque: dieci ridisegni,
     cinquanta ascoltatori, e l'app sta aperta per giorni su un telefono.
     Il `submit` sembrava innocuo perché il campo si svuota e i doppioni
     escono subito dal controllo del testo vuoto — ma `input`, `focus`,
     `keydown` e `focusout` scattavano davvero N volte, e ognuno dei
     `focusout` metteva giù il suo `setTimeout`.
     Il segno sta sul NODO e non in una variabile di modulo: quando React
     rifà il form per davvero, il nodo nuovo non è in questo insieme e si
     ricollega — che è quello che deve succedere.
     E sta in un `WeakSet` e non in un attributo `data-`: un attributo è DOM,
     cioè una cosa che si vede in pagina, e `prove/design/impronte.js` ha ragione a
     chiamarla una differenza. Un insieme debole dice la stessa cosa senza
     lasciare traccia, e lascia andare il nodo appena la pagina lo butta. */
  if (collegate.has(form)) return;
  collegate.add(form);
  /* il campo lo ha scritto `rigaAggiunta` dentro a quel form: se non c'è,
     non c'è niente da collegare — e prima si andava avanti a chiamare
     `inp.addEventListener` su un niente */
  const inp = form.querySelector<HTMLInputElement>('.agg-testo');
  if (!inp) return;
  const opz = form.querySelector<HTMLElement>('.agg-opz');
  const ilForm = form;
  function apri(v: boolean) {
    if (!opz) return;
    opz.hidden = !v;
    ilForm.classList.toggle('agg-aperta', !!v);
  }
  inp.addEventListener('input', function () { if (inp.value.trim()) apri(true); });
  inp.addEventListener('focus', function () { if (inp.value.trim()) apri(true); });
  /* Esc svuota e richiude: una via d'uscita senza dover cancellare a mano */
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.stopPropagation(); inp.value = ''; apri(false); inp.blur(); }
  });
  form.addEventListener('focusout', function () {
    setTimeout(function () {
      if (!form.contains(document.activeElement) && !inp.value.trim()) apri(false);
    }, 0);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const v = inp.value.trim();
    if (!v) { inp.focus(); return; }
    /* SENZA OPZIONI SI PASSA IL FORM. `onInvio` riceve il contenitore delle
       opzioni per andarci a leggere l'area scelta; dove le opzioni non ci
       sono, tutti i chiamanti fanno `sel ? sel.value : 'altro'` — cioè
       cercano dentro e non trovano. Passare il form invece di un niente è la
       stessa cosa per loro, e non è più un `null` che gira. */
    onInvio(v, opz || form);
    inp.value = '';
    apri(false);
    /* il fuoco resta nel campo: chi butta giù una cosa spesso ne butta giù
       tre di seguito, e non deve ricliccare ogni volta */
    inp.focus();
  });
}

/* ---------- helper UI ---------- */

export function areaById(id: string | null | undefined): Area {
  const aree = LM.load().aree;
  /* l'ultima è «Altro», e c'è sempre: `statoVuoto()` la mette, e le aree non
     si cancellano (si spengono) */
  return aree.find(function (a) { return a.id === id; }) || presa(aree[aree.length - 1]);
}

/* Il segno dell'area: il glifo colorato che sta accanto a una cosa da fare.
   Era scritto a mano in sei posti con quattro nomi di classe diversi, e in
   quattro di quei sei non diceva il proprio nome a nessuno — il title non
   esiste sul tocco e l'icona è aria-hidden, quindi per chi legge con la voce
   l'area non c'era affatto. Uno solo, che si annuncia. */
export function segnoArea(ar: Area | null | undefined, dim?: number, cls?: string): string {
  if (!ar) return '';
  return '<span class="segno-area' + (cls ? ' ' + cls : '') + '" role="img"' +
    ' aria-label="Area: ' + esc(ar.nome) + '" title="' + esc(ar.nome) + '"' +
    ' style="--c-area:' + LM.coloreArea(ar) + '">' + ICO(ar.icona, dim || 13) + '</span>';
}

export function areeAttive() {
  var s = LM.load();
  return s.aree.filter(function (a) { return s.areeAttive.indexOf(a.id) >= 0; });
}

/* l'area con cui nasce una cosa nuova: quella scelta in Impostazioni, se c'è
   ed è ancora accesa, se no quella che dice chi chiama, se no «Altro» */
export function areaNuova(ripiego?: string): string {
  const s = LM.load();
  const scelta = s.profilo.areaNuova;
  if (scelta === '-') return 'altro';
  if (scelta && s.areeAttive.indexOf(scelta) >= 0) return scelta;
  return ripiego || 'altro';
}
export function selectAree(id: string, selezionata?: string | null, etichetta?: string, cls?: string): string {
  const sel = selezionata === undefined ? areaNuova() : selezionata;
  return '<select id="' + id + '"' + (cls ? ' class="' + cls + '"' : '') + ' aria-label="' + esc(etichetta || 'Area') + '">' + areeAttive().map(function (a) {
    return '<option value="' + a.id + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(a.nome) + '</option>';
  }).join('') + '</select>';
}

/* LA TESTA DI UNA SCHERMATA
   «Cosa servono i titoli se c'è già scritto nei pulsanti i nomi?» Misurato:
   su sei schermate, quattro scrivevano lo stesso nome due volte già sul
   telefono (il titolo e la linguetta attiva), sei su sei su desktop, dove
   lo scrive anche la colonna. E il titolo non era nemmeno coerente: su
   «Adesso» diceva la porta («Oggi»), sulle altre due stanze della stessa
   porta diceva la stanza, e il nome della porta spariva.
   Adesso il nome sta in un posto solo, e quel posto è la navigazione: la
   porta la dice la barra in basso (o la colonna), la stanza la dice la
   linguetta accesa. Il titolo resta come intestazione per chi naviga con
   un lettore di schermo o per intestazioni — dove il nome è già in vista
   non si ripete, e la riga in cima si stampa solo se ha davvero qualcosa da
   tenere (un comando a destra). Su una pagina che si apre dalle
   impostazioni e non sta in nessuna barra il titolo si vede, e lì anche una
   riga di spiegazione serve: la leggi una volta e sai dove sei finito.

   `giaNellaNav`: il nome è già scritto nella navigazione. */
export function topbar(titolo: string, sottotitolo?: string, destra?: string, cls?: string, giaNellaNav?: boolean): string {
  var h1 = '<h1' + (giaNellaNav ? ' class="solo-lettori"' : '') + '>' + titolo + '</h1>';
  if (giaNellaNav && !destra && !sottotitolo) return h1;
  /* una riga che tiene solo un comando è una barra di strumenti, non una
     testa: respira meno sotto */
  return '<div class="topbar' + (giaNellaNav ? ' topbar-nuda' : '') + (cls ? ' ' + cls : '') + '">' +
    (giaNellaNav ? h1 : '<div>' + h1 + (sottotitolo ? '<div class="sottotitolo">' + sottotitolo + '</div>' : '') + '</div>') +
    '<div class="spazio"></div>' + (destra || '') + '</div>';
}
