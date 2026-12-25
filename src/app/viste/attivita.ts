/* ATTIVITÀ: l'elenco, i filtri, la riga, la scheda. */
import { LM } from '../../dati/dati';
import { ICO } from '../../grafica/icone';
import { presa } from '../../tipi/presa';
import { giorno as comeGiorno } from '../../tipi/stato';
import type { Attivita, Mancata, Passo } from '../../tipi/stato';
import { render } from '../app';
import { titoloSheetModificabile } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { conAnnulla, toast } from '../messaggi';
import { aggiornaNav } from '../navigazione';
import { esc } from '../nodi';
import { areaById, areaNuova, segnoArea, selectAree, wireRigaAggiunta } from '../righe';
import { schermo } from '../stato';
import type { OpzRigaAtt } from '../stato';
import { etichettaGiorno } from '../tempo';
import { scadInfo } from '../tempo';

/* ============================================================
   L'ARCHIVIO DELLE REVIEW

   Tutte in una lista sola, dalla più recente, con dentro quello che avevi
   scritto — non un elenco di date da aprire una per una. Le review servono
   messe in fila: «cosa mi ha bloccato» ripetuto per sei sere di seguito è
   un'informazione che nessuna delle sei singole aveva.
   Le tre specie stanno insieme e si distinguono dal segno, non da un
   filtro: sono poche, e un filtro su poche cose è un comando in più per
   guardare meno roba.
   ============================================================ */
export function apriArchivioReview() {
  apriFoglio('Riflessioni passate', 'review', {});
}

/* ============================================================
   «NON CI SONO RIUSCITO»

   Il perché si chiede, ma non si pretende: cinque risposte a un tocco e un
   campo libero, e si può chiudere senza rispondere. Chiedere un perché
   obbligatorio nel momento in cui una cosa è andata male è il modo più
   rapido per far smettere di dirlo — e a quel punto si torna a cancellare,
   che è la cosa che questo esito esiste per evitare.
   Le cinque risposte non sono un questionario: sono le quattro cause che
   l'app può fare qualcosa per te (tempo, energia, dimensione, vaghezza) più
   «altro». Una cosa mancata perché «era troppo grossa» è una cosa da
   spezzare, e prima o poi sarà l'app a poterlo dire.
   ============================================================ */
/* «quanto» in parole, per le righe che lo mostrano */
export function etichettaQuanto(m: Mancata): string {
  if (!m) return '';
  var g = LM.QUANTO_FATTO.find(function (x) { return x.id === m.quanto; });
  return g ? g.eti.toLowerCase() : 'non completata';
}

export function chiediMancata(id: string, testo: string, dopo?: () => void): void {
  apriFoglio('Attività non completata', 'mancata', { id: id, testo: testo, dopo: dopo });
}

/* lo stato di questa schermata vive in `schermo.att`, in cima al file:
   qui c'è solo il nome corto con cui lo chiamano le righe qui sotto — è lo
   stesso oggetto, non una copia. */
export const att = schermo.att;

/* ============================================================
   VISTA: ATTIVITÀ
   Rifatta partendo da cosa si viene a fare qui, non da cosa si può
   mostrare. I lavori sono due: svuotare la coda delle note appena
   catturate, e scegliere cosa fare da una lista. Tutto il resto — le
   scadenze, i progetti, le aree — non è un altro posto: è un modo di
   guardare la stessa lista.

   Com'era: quattro linguette, di cui due («In arrivo», «Progetti») erano
   sottoinsiemi della terza disegnati da funzioni diverse, con impaginati
   diversi. Dentro, altri cinque modi di tagliare la stessa lista:
   pastiglie delle aree, un interruttore per le aree vuote, la ricerca,
   tre fasce di importanza, due tasti «mostra il resto». Fino a diciotto
   comandi prima di vedere un'attività. E la stessa riga aveva tre
   densità diverse a seconda della fascia, con una striscia di colore sul
   fianco che ripeteva un'informazione già data dall'icona.

   Com'è: due destinazioni e UNA fila di filtri, dove «Con una data» e
   «Progetti» stanno accanto alle aree. Una sola riga, uguale in ogni
   elenco dell'app: comando a sinistra, titolo, valore a destra,
   freccina. Toccando la riga si apre la sua scheda, che è l'unico posto
   dove si sistemano le cose (giorno, scadenza, passi, area, nome).
   ============================================================ */


/* ============================================================
   GLI AIUTANTI DI ATTIVITÀ.

   Stavano dentro alla vecchia `vistaInbox` per abitudine, non per
   necessità: nessuno di loro chiude su qualcosa di quella chiamata. Sono
   usciti perché li chiama il componente, e `attRigaHtml` deve produrre la
   stessa identica riga di prima: l'unico modo di esserne certi è che sia la
   stessa funzione invece di una copia.
   ============================================================ */
/* ---------- Da fare: una lista, una fila di filtri ---------- */
/* quante ne mostra il gruppo «Altre» prima di chiedere se vuoi le altre */
export const MURO = 12;

/* Le opzioni compaiono mentre scrivi, su una riga sola: prima c'era
   «QUANDO?» sopra le pastiglie e «in» davanti all'area — due etichette
   per due cose che si capiscono da sole. */

export function opzDaFare() {
  var oggiK = LM.todayKey();
  return '<button type="button" class="q-chip" data-nuovoq="' + oggiK + '">Oggi</button>' +
    '<button type="button" class="q-chip" data-nuovoq="' + LM.addDays(oggiK, 1) + '">Domani</button>' +
    '<button type="button" class="q-chip on" data-nuovoq="">Senza data</button>' +
    selectAree('agg-bk-area', areaFiltro() || areaNuova(), 'Area', 'agg-sel-area');
}

export function wireAggiunta(box: HTMLElement): void {
  wireRigaAggiunta(box, 'agg-bk', function (v, opz) {
    var sel = opz.querySelector<HTMLElement>('[data-nuovoq].on');
    /* i tre valori li scrive `opzDaFare`: oggi, domani, o vuoto */
    const quando = sel ? sel.getAttribute('data-nuovoq') || '' : '';
    var selArea = opz.querySelector<HTMLSelectElement>('#agg-bk-area');
    var nb = LM.aggiungiBacklog(v, selArea ? selArea.value : 'altro');
    if (quando) {
      const g = comeGiorno(quando);
      LM.backlogInOggi(nb.id, g);
      toast('«' + v + '» pianificata ' + etichettaGiorno(g).toLowerCase() + '.', 0, 'calendar');
    } else {
      toast('«' + v + '» aggiunta a «Da fare».', 0, 'lista');
    }
    opz.querySelectorAll<HTMLElement>('[data-nuovoq]').forEach(function (c) { c.classList.toggle('on', !c.getAttribute('data-nuovoq')); });
    aggiornaNav(); render();
  });
}

/* i due filtri che non sono aree */
export function areaFiltro() { return (att.area === 'tutte' || att.area === 'data' || att.area === 'progetti') ? null : att.area; }
export function passaFiltro(b: Attivita): boolean {
  if (att.area === 'data') return !!b.scadenza;
  if (att.area === 'progetti') return !!(b.steps && b.steps.length);
  return true;
}
export function nomeFiltro() {
  if (att.area === 'data') return 'Con una data';
  if (att.area === 'progetti') return 'Progetti';
  if (att.area === 'tutte') return 'Tutte';
  return areaById(att.area).nome;
}

/* «DA FARE» LO DISEGNA IL COMPONENTE, e qui non c'è più.

   C'era `disegnaDaFare(box)`: centosessantaquattro righe che costruivano a
   mano la barra, il pannello dei filtri, i tre gruppi e i loro fili. Le
   stesse cose le fa `schermi/Attivita.tsx`, che chiama da qui gli aiutanti
   veri — `attRigaHtml` per le righe, `opzDaFare` e `wireAggiunta` per la
   riga d'aggiunta, `areaFiltro`/`passaFiltro`/`nomeFiltro` per il filtro —
   e disegna la struttura per conto suo. Tenere anche l'altra versione
   voleva dire due sorgenti per la stessa schermata, che è il difetto da cui
   viene tutto questo lavoro.

   Con lei è sparito `ridisegnaAtt`, il gancio che puntava «a chi sta
   disegnando in questo momento»: adesso chi disegna è React, `LM.save()`
   manda `lm:change` e il ridisegno arriva da sé. Dove il gancio si chiamava
   per una cosa che i dati non toccano — il titolo del pannello appena
   cambiato a mano — si chiama `render()`. */

/* ---------- la riga, una sola in tutta l'app ----------
   comando a sinistra, titolo (più una riga sotto solo se ha qualcosa da
   dire), valore a destra, freccina. Niente tre densità, niente striscia
   di colore sul fianco: l'area la dice la sua icona davanti al titolo. */
export function attRigaHtml(b: Attivita, opts?: OpzRigaAtt): string {
  var isProg = !!(b.steps && b.steps.length);
  var av = isProg ? LM.avanzamentoProgetto(b) : null;
  var ar = areaById(b.areaId);
  var inAgenda = LM.snapshot().azioni.filter(function (a) {
    return !a.done && a.data >= LM.todayKey() && (isProg ? (a.passoDi && a.passoDi.b === b.id) : a.passoDi === null && a.testo === b.testo);
  }).sort(function (x, y) { return x.data < y.data ? -1 : 1; });

  var sotto = [];
  /* i passi stanno sotto il nome, non accanto: accanto gli toglievano un terzo
     della riga e sul telefono un titolo di quattro parole andava a capo tre volte */
  if (isProg && av) sotto.push('<span>' + av.fatti + ' di ' + av.tot + ' passi</span>');
  if (b.scadenza) {
    var si = scadInfo(b.scadenza);
    sotto.push('<span class="sub-scad ' + si.cls + '">' + (si.d < 0 ? 'scaduta ' + si.testo : 'scade ' + si.testo) + '</span>');
  }
  if (inAgenda.length) {
    sotto.push('<span class="sub-agenda">' + (isProg && inAgenda.length > 1
      ? inAgenda.length + ' passi pianificati'
      /* `inAgenda.length` è > 0: il ramo è dentro il suo controllo */
      : 'pianificata per ' + etichettaGiorno(presa(inAgenda[0]).data).toLowerCase()) + '</span>');
  }
  /* il motivo si scrive solo se dice qualcosa che la riga non dice già:
     «iniziata, 1 di 3» accanto a «1 di 3» in coda è la stessa cosa due volte */
  if (!sotto.length && opts && opts.motivo && !isProg && !(opts.da === 'scadenza' && b.scadenza)) {
    sotto.push('<span>' + esc(opts.motivo) + '</span>');
  }

  /* la prima non si colora più: un «+ Oggi» pieno sembrava già premuto */
  var pieno = false;
  /* «PORTA IN OGGI» NON È UNA SPUNTA. Stava a sinistra, quadrato, dove
     in ogni app c'è la casella per segnare fatto, e tutti lo prendevano per
     quella. Adesso è una pastiglia con scritto «Oggi», a destra, prima della
     freccia: dice cosa fa. */
  var vaOggi = '<button class="va-oggi' + (pieno ? ' piena' : '') + '" data-bkoggi="' + b.id + '"' +
    ' aria-label="' + (isProg ? 'Sposta in Oggi il prossimo passo di ' : 'Sposta in Oggi ') + esc(b.testo) + '">' +
    ICO('plus', 13) + '<span>Oggi</span></button>';
  /* la spunta per chi l'ha già fatta: un'attività di questa lista si può
     chiudere anche senza passare da Oggi (i progetti si chiudono passo per passo) */
  /* chi è diviso in passi non si spunta in un colpo: allo stesso posto, e della
     stessa misura, ha un anello che dice a che punto è (come i giorni del mese).
     Sta dentro al tasto che apre la scheda, dove i passi si spuntano */
  var anello = isProg && av ? '<span class="spunta-passi" aria-hidden="true" style="--p:' + (av.tot ? av.fatti / av.tot : 0) + '"></span>' : '';
  var spunta = isProg ? '' : '<button class="spunta-tonda" data-bkfatta="' + b.id + '" aria-label="Segna come fatta ' + esc(b.testo) + '"></button>';
  return '<div class="lista-riga att-riga' + (b.mancata ? ' mancata-riga' : '') + '" data-bid="' + b.id + '">' + spunta +
    '<button class="lista-apri" data-bkapri="' + b.id + '" aria-label="Apri ' + esc(b.testo) + '">' + anello +
    '<span class="lista-corpo">' +
    '<span class="lista-tit">' +
    (b.pin ? '<span class="tit-pin" title="Fissata in alto">' + ICO('pin', 11) + '</span>' : '') +
    segnoArea(ar, 13, 'tit-area') +
    esc(b.testo) + '</span>' +
    (sotto.length ? '<span class="lista-sub">' + sotto.join(' · ') + '</span>' : '') +
    '</span>' +
    '</button>' + vaOggi +
    '</div>';
}

export function wireLista(scope: ParentNode): void {
  scope.querySelectorAll<HTMLElement>('[data-bkfatta]').forEach(function (t) {
    t.addEventListener('click', function (ev) {
      ev.stopPropagation();
      const id = t.getAttribute('data-bkfatta') || '';
      conAnnulla('Attività completata.', 'check', function () {
        const a = LM.backlogInOggi(id);
        if (a) LM.completaAzione(a.id);
      });
      render();
    });
  });
  scope.querySelectorAll<HTMLElement>('[data-bkoggi]').forEach(function (t) {
    t.addEventListener('click', function () {
      const id = t.getAttribute('data-bkoggi') || '';
      var it = LM.load().backlog.find(function (x) { return x.id === id; });
      if (!it) return;
      if (it.steps && it.steps.length) {
        var passo = LM.prossimoPassoInOggi(id);
        toast(passo ? 'Prossimo passo aggiunto a Oggi.' : 'Nessun passo da aggiungere: sono tutti pianificati o completati.', 0, passo ? 'arrowRight' : 'check');
      } else {
        LM.backlogInOggi(id);
        toast('Attività aggiunta a Oggi.', 0, 'arrowRight');
      }
      aggiornaNav(); render();
    });
  });
  scope.querySelectorAll<HTMLElement>('[data-bkapri]').forEach(function (t) {
    t.addEventListener('click', function () {
      var it = LM.load().backlog.find(function (x) { return x.id === t.getAttribute('data-bkapri'); });
      if (it) apriScheda(it.id);
    });
  });
}

/* ---------- la scheda di un'attività ----------
   L'unico posto dove si sistema una cosa. Prima erano quattro cassetti
   grigi dentro il foglio, ognuno col titolo in maiuscolo DENTRO la
   scatola e una freccina: scatole dentro scatole, e per dare un giorno
   tre modi diversi nello stesso cassetto. Adesso è piatta: le sezioni
   sono etichette sopra il gruppo, come negli elenchi di iOS, e si
   scorre invece di aprire. */
export function apriScheda(id: string): void {
  function trova() { return LM.load().backlog.find(function (x) { return x.id === id; }); }
  var b = trova();
  if (!b) return;
  apriFoglio(b.testo, 'scheda', { id: id });
  titoloSheetModificabile(b.testo, function (v) { LM.modificaBacklog(id, v); render(); });
}

/* Quando fare UN passo: gli stessi tasti-giorno della scheda. */
export function apriQuandoPasso(prog: Attivita, passo: Passo): void {
  apriFoglio(passo.testo, 'quando-passo', { prog: prog, passo: passo });
}

/* Da cosa-da-fare a abitudine: si scelgono i giorni e (se serve) l'ora. */
export function apriDaAbitudine(b: Attivita): void {
  apriFoglio(b.testo, 'da-abitudine', { id: b.id });
}
