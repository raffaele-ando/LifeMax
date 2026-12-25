/* I RITUALI: mattina, sonno e pasti, check-in, sera, settimana, e le bozze. */
import { LM } from '../../dati/dati';
import { coloriFesta, flyXp } from '../../gesti/animazioni';
import { LMCharts } from '../../grafica/grafici';
import { ICO } from '../../grafica/icone';
import { presa } from '../../tipi/presa';
import { ora as comeOra } from '../../tipi/stato';
import type { Ora } from '../../tipi/stato';
import { render } from '../app';
import { $sheet, apriSheet, chiudiSheet } from '../fogli';
import { conAnnulla, toast } from '../messaggi';
import { aggiornaNav } from '../navigazione';
import { campo, campoId, esc, perId } from '../nodi';
import { areaById, areaNuova, areeAttive, rigaAggiunta, segnoArea, selectAree, wireRigaAggiunta } from '../righe';
import { schermo } from '../stato';
import type { Precisione, StatoRit } from '../stato';
import { suona } from '../suoni';
import { fmtOre } from '../tempo';

/* ============================================================
   VISTA: RITUALI
   ============================================================ */


/* ============================================================
   I RITUALI, IN ORDINE DI GIORNATA
   Prima erano cinque schede pari in una barra: tre momenti del giorno,
   uno della settimana e una schermata di gestione da 38 comandi. Quattro
   nature diverse presentate come cinque scelte uguali — e la scelta
   toccava all'utente anche se l'app sa già che ora è.
   Adesso i momenti del giorno stanno in ordine (mattina, check-in, sera),
   e sotto, staccato, quello che si fa ogni tanto (settimana, abitudini).
   Ogni riga dice se è già stata fatta oggi, e quella dell'ora è già
   aperta: non c'è niente da scegliere per cominciare. */
/* Tre nature diverse, tre gruppi — come le sezioni di un elenco iOS:
     il piano        decidere cosa fare oggi (si scrive)
     come è andata   registrare com'è andata (si misura: check-in, review)
     si ripetono     configurare le cose ricorrenti (si imposta una volta)
   Mettere «Le azioni di oggi» accanto al check-in era mettere una decisione
   accanto a una misura, e le abitudini accanto a entrambe era metterci
   dentro anche un pannello di configurazione. */
/* un gruppo di rituali: l'etichetta della sezione e chi ci sta dentro */
export interface GruppoRit { eti: string; ids: string[] }
export const GRUPPI_RIT: GruppoRit[] = [
  { eti: 'Il piano di oggi',   ids: ['mattina'] },
  /* IL REGISTRO HA UNA RIGA SUA, e si vede dall'elenco senza aprire niente.
     Sonno, pasti e cose fatte erano tre domande sparse in due rituali
     diversi: la notte in cima a «Le azioni di oggi», i pasti dentro la
     «Review della sera» — cioè dietro una sezione che si apre la sera e che
     parla d'altro. Chi cercava dove segnare un pasto non lo trovava, ed è
     esattamente quello che è successo. Sono tre cose che l'app non può
     sapere da sola: stanno insieme, in un posto che porta il loro nome. */
  { eti: 'Il registro di oggi', ids: ['registro'] },
  { eti: 'Bilanci',            ids: ['checkin', 'sera', 'settimana'] }
];

/* un rituale: il segno, il nome, e se è una cosa del giorno o di ogni tanto */
export interface Rituale { id: string; ico: string; nome: string; quando: 'giorno' | 'ogni tanto' }
export const RITUALI: Rituale[] = [
  { id: 'mattina',   ico: 'sun',      nome: 'Piano del giorno',      quando: 'giorno' },
  { id: 'registro',  ico: 'ritmo',    nome: 'Sonno e pasti', quando: 'giorno' },
  { id: 'checkin',   ico: 'polso',    nome: 'Check-in',               quando: 'giorno' },
  { id: 'sera',      ico: 'moon',     nome: 'Fine giornata',          quando: 'giorno' },
  { id: 'settimana', ico: 'calendar', nome: 'Bilancio della settimana', quando: 'ogni tanto' }
];
/* LA COLONNA DEGLI STATI LA DISEGNA REACT, e qui non c'è più niente.

   C'era `aggiornaStatiRituali()`: a ogni `lm:change`, se eri sui Rituali,
   riscriveva l'`innerHTML` di ogni `.rit-stato`. Aveva una buona ragione nel
   sito di prima — le sezioni si ridisegnano da sole, senza passare da
   `render()`, e senza quella riga la colonna continuava a dire «0 di 3 oggi»
   dopo che ne avevi spuntata una.
   Adesso quella colonna è JSX (`Riga` in schermi/Rituali.tsx), e `usaLM` è
   già iscritto a `lm:change`: React la rifà da sé. Le due strade insieme
   erano un guasto vero, non un doppio lavoro: React si teneva il riferimento
   allo `<span class="rs-dett">` che questa funzione aveva appena buttato via,
   e al ridisegno dopo provava a toglierlo da un padre che non ce l'aveva più
   — `NotFoundError: removeChild`, e da lì in poi la schermata non si
   aggiornava più. Si vedeva premendo «Salva» nel rituale del
   mattino, che è il tasto con cui quella schermata comincia: l'ha trovato
   `prove/design/doppioni.js`.
   È la stessa lezione del Design lab e della lista di «Da fare»: un nodo ha
   UN padrone. Se lo disegna React, nessun altro ci mette le mani. */

export function ritualeDellOra() {
  var ora = new Date().getHours();
  return ora < 12 ? 'mattina' : (ora >= 19 ? 'sera' : 'checkin');
}
/* per ogni rituale: se è già stato fatto oggi e come si racconta in una riga */
/* UNA COLONNA, UNA DOMANDA.
   Qui uscivano sei frasi di forma diversa nello stesso posto — «fatto
   stamattina», «2 azioni scelte», «1 oggi», «nessuno oggi», «fatta», «da
   fare» — e chi guardava la colonna doveva leggerle una per una per capire
   se erano un sì, un no o un conteggio. La colonna risponde a UNA domanda,
   «è fatto oggi?», e lo dice sempre nello stesso modo; il numero, quando
   aggiunge qualcosa, sta sotto, più piccolo e muto. */
export function statoRituale(id: string): StatoRit {
  var s = LM.load(), t = LM.todayKey();
  if (id === 'mattina') {
    if (s.pianoMattina[t]) return { fatto: true, testo: 'fatto' };
    /* le azioni possono essere state scelte anche senza passare dal rituale
       (dalla Giornata, o tirandole su da Attività): dire «da fare» e basta
       quando ce ne sono già tre in lista è una bugia che chiede una cosa
       già fatta — il conto lo dice la riga sotto */
    var n = LM.azioniDiOggi().length;
    return { fatto: false, testo: 'da fare', dett: n ? n + ' di 3' : '' };
  }
  if (id === 'registro') {
    /* la riga dice a che punto è il registro, non se «è fatto»: le cose da
       segnare sono tre e arrivano in momenti diversi della giornata */
    var g = s.ritmoGiorno[t] || {};
    var nottePronta = !!(g.sveglia || g.sonno);
    var pasti = (LM.ritmoDi(t).pasti || []);
    var risposti = pasti.filter(function (pa) { return pa.fatto === true || pa.fatto === false; }).length;
    var quante = (nottePronta ? 1 : 0) + risposti;
    var tutte = 1 + pasti.length;
    return { fatto: quante >= tutte, testo: quante >= tutte ? 'fatto' : 'da compilare',
      dett: quante >= tutte ? '' : quante + ' di ' + tutte };
  }
  if (id === 'checkin') {
    var q = s.checkins.filter(function (c) { return c.data === t; }).length;
    return { fatto: q > 0, testo: q > 0 ? 'fatto' : 'da fare', dett: q > 1 ? q + ' oggi' : '' };
  }
  if (id === 'sera') {
    return s.reviewSera[t] ? { fatto: true, testo: 'fatto' } : { fatto: false, testo: 'da fare' };
  }
  var wk = LM.weekKey(t);
  return s.reviewSettimana[wk] ? { fatto: true, testo: 'fatto' } : { fatto: false, testo: 'da fare' };
}

/* Il contenuto di TUTTE le sezioni aperte. Fuori dalla vista perché lo deve
   chiamare anche React, dopo che ha disegnato le sezioni: sono le stesse
   cinque schermate dei rituali, non copie. */
export function disegnaCorpiRituali(): void {
  const disegna: Record<string, (corpo: HTMLElement) => void> = {
    mattina: ritualeMattina, registro: ritualeRegistro,
    checkin: ritualeCheckin, sera: ritualeSera, settimana: ritualeSettimana
  };
  Object.keys(disegna).forEach(function (id) {
    const c = document.getElementById('corpo-rit-' + id);
    const f = disegna[id];
    if (c && f) f(c);
  });
}


function testaRituale(icona: string, titolo: string, sotto?: string): string {
  void icona; void titolo;
  /* senza testo non resta un paragrafo vuoto a fare spazio */
  return sotto ? '<p class="rituale-intro">' + sotto + '</p>' : '';
}

/* ============================================================
   IL RESOCONTO DELLA GIORNATA: la notte, i pasti, e quello che hai fatto
   senza scriverlo
   ============================================================

   Tre dati che l'app non può sapere da sola e che senza qualcuno che li
   chieda non esistono: a che ora hai dormito, se hai mangiato, e le cose che
   hai fatto senza avere voglia di aprire l'app. Chi ha l'ADHD non tiene un
   registro: se il dato dev'essere inserito di sua iniziativa, non c'è.

   QUANDO SI CHIEDE. Ogni domanda arriva nel momento in cui la risposta
   esiste: la notte al mattino, i pasti e il resto la sera. Una volta al
   giorno, e «non adesso» è sempre una risposta valida — la stessa domanda
   resta nei Rituali, dove sta di casa.

   LA NOTTATA. Chi è rimasto alzato fino alle quattro e riapre l'app alle
   quattro e dieci non deve sentirsi chiedere com'è andata la notte: non è
   un giorno nuovo, è lo stesso giorno che continua. Per questo si guarda il
   BUCO fra l'ultima volta che ti ho visto e adesso: sotto le tre ore la
   notte non ci sta, e non si chiede niente. E prima delle cinque non si
   chiede in nessun caso.

   LA PRECISIONE. «Mi sono svegliato alle 7:30» detto da chi ha guardato la
   sveglia e da chi tira a indovinare sono due numeri diversi con lo stesso
   aspetto. E chi tiene alla precisione, se non può dire «più o meno»,
   preferisce non rispondere: succede sempre, e produce un dato mancante
   invece di un dato onesto. Quindi ogni orario porta con sé come è stato
   dato, e la scelta è preselezionata da COME lo si è messo: il tasto «come
   sempre» vale «più o meno», toccare l'orologio e cambiare l'ora vale
   «preciso». Due voci e non cinque: «più o meno» copre tutto il resto, e
   «non me lo ricordo» non è una precisione — è una via d'uscita, quindi è
   un tasto a parte. */

/* --- la notte --- */
/* QUANDO LA NOTTE È GIÀ REGISTRATA la domanda non sparisce: diventa una riga
   che dice cosa c'è scritto, con «cambia» accanto. Sparendo lascerebbe due
   buchi: chi si è sbagliato non ha più dove correggere, e chi ha scacciato
   il pop-up si ritrova la promessa («la domanda resta nei Rituali») non
   mantenuta. */
function bloccoNotte(forzaAperto?: boolean): string {
  var t = LM.todayKey();
  var r = LM.ritmoDi(t);
  var g = LM.load().ritmoGiorno[t] || {};
  var prec = g.prec || 'circa';
  var registrata = !!(g.sveglia || g.sonno);
  if (registrata && !forzaAperto) {
    /* NOME SOPRA, VALORE SOTTO, comando a destra: la forma che hanno le
       righe in tutto il resto dell'app. Prima era una riga sola con
       l'etichetta a sinistra e il valore a destra, e siccome il valore è
       allineato a destra, quando non ci stava non sbordava a destra: sbordava
       a SINISTRA, cioè addosso all'etichetta. Su uno schermo stretto
       «verso le 23:30 → 07:30 · 8h» finiva scritto sopra la parola
       «Stanotte». Incolonnati non si possono più incontrare, a nessuna
       larghezza. */
    return '<div id="blocco-notte">' +
      '<div class="lista"><div class="lista-riga">' +
      '<span class="diario-ico" aria-hidden="true">' + ICO('bed', 15) + '</span>' +
      '<span class="lista-corpo"><span class="lista-tit">Sonno</span>' +
      '<span class="lista-sub">' + (prec === 'circa' ? 'verso le ' : '') + esc(r.sonno) + ' → ' + esc(r.sveglia) +
      ' · ' + fmtOre(LM.minutiSonno(t)) + '</span></span>' +
      '<button class="btn btn-mini" id="notte-cambia">Cambia</button></div></div>' +
      '</div>';
  }
  return '<div id="blocco-notte">' +
    /* le due righe qui sotto hanno già scritto «A letto» e «Sveglio», e
       accanto c'è la riga che chiede quanto sono precisi: la frase che
       ripeteva tutte e tre le cose andava letta prima di poter guardare i
       campi che dicevano lo stesso. Resta il permesso di non saperlo, che
       nessun campo può dare. */
    '<div class="rit-sez"><span>Sonno</span><button class="sp-link" id="notte-solito">Come sempre · ' + esc(r.sonnoRoutine) + '–' + esc(r.svegliaRoutine) + '</button></div>' +
    '<div class="lista">' +
    '<div class="lista-riga sc-riga"><span class="sc-eti">' + ICO('bed', 15) + ' A letto</span>' +
    '<span class="sc-val"><input type="time" id="notte-sonno" class="sc-inline" value="' + esc(r.sonno) + '" aria-label="Ora di andare a letto"></span></div>' +
    '<div class="lista-riga sc-riga"><span class="sc-eti">' + ICO('sun', 15) + ' Sveglia</span>' +
    '<span class="sc-val"><input type="time" id="notte-sveglia" class="sc-inline" value="' + esc(r.sveglia) + '" aria-label="Ora del risveglio"></span></div>' +
    '<div class="lista-riga sc-riga sc-riga-alta"><span class="sc-eti">Precisione</span>' +
    '<span class="sc-val q-chips" id="notte-prec">' +
    '<button class="q-chip' + (prec === 'circa' ? ' on' : '') + '" data-prec="circa">Orario approssimativo</button>' +
    '<button class="q-chip' + (prec === 'preciso' ? ' on' : '') + '" data-prec="preciso">precisi</button>' +
    '</span></div>' +
    '</div>' +
    '<div class="rit-azioni"><button class="btn btn-tinta" id="notte-salva">Salva</button>' +
    '<button class="sp-link" id="notte-boh">Non ricordo gli orari</button></div>' +
    '</div>';
}

function wireNotte(scope: HTMLElement, dopo?: (() => void) | null): void {
  const t = LM.todayKey();
  const cambia = scope.querySelector<HTMLElement>('#notte-cambia');
  if (cambia) {
    cambia.addEventListener('click', function () {
      const padre = scope.parentNode;
      const tmp = document.createElement('div');
      tmp.innerHTML = bloccoNotte(true);
      const nuovo = tmp.firstChild;
      if (!padre || !nuovo) return;
      padre.replaceChild(nuovo, scope);
      const dentro = (padre as ParentNode).querySelector<HTMLElement>('#blocco-notte');
      if (dentro) wireNotte(dentro, dopo);
    });
    return;
  }
  /* la precisione scelta A MANO vince su tutto: due parole e non una stringa
     qualunque — `precisioneValida` nei dati accetta soltanto queste */
  let scelta: Precisione | null = null;
  const forse = scope.querySelector<HTMLElement>('#notte-prec');
  if (!forse) return;
  /* il nodo si ricopia in un `const` già ristretto perché `prec` e
     `mettiPrec` sono dichiarazioni di funzione: risalgono in cima al blocco,
     quindi il compilatore non può sapere che nessuno le chiama prima del
     controllo qui sopra. Ricopiarlo dopo il controllo glielo dice. */
  const chips: HTMLElement = forse;
  function prec(): Precisione {
    const on = chips.querySelector<HTMLElement>('.q-chip.on');
    return (on ? on.getAttribute('data-prec') : 'circa') === 'preciso' ? 'preciso' : 'circa';
  }
  function mettiPrec(v: Precisione) {
    chips.querySelectorAll<HTMLElement>('.q-chip').forEach(function (c) {
      c.classList.toggle('on', c.getAttribute('data-prec') === v);
    });
  }
  chips.querySelectorAll<HTMLElement>('.q-chip').forEach(function (c) {
    c.addEventListener('click', function () {
      scelta = c.getAttribute('data-prec') === 'preciso' ? 'preciso' : 'circa';
      mettiPrec(scelta);
    });
  });
  /* CHI CAMBIA L'ORA STA DANDO UN NUMERO: la scelta si sposta su «precisi»
     da sé, e si VEDE spostarsi — se restasse «più o meno» dopo che uno ha
     messo 7:12 col dito, il dato racconterebbe una cosa diversa da quella
     che è appena stata fatta. Chi ha scelto a mano non viene toccato. */
  ['#notte-sonno', '#notte-sveglia'].forEach(function (sel) {
    const el = scope.querySelector<HTMLElement>(sel);
    if (el) el.addEventListener('change', function () { if (!scelta) mettiPrec('preciso'); });
  });
  function salva(sonno: Ora | null, sveglia: Ora | null, p: Precisione) {
    LM.registraNotte(t, { sonno: sonno, sveglia: sveglia, prec: p });
    const m = LM.minutiSonno(t);
    toast('Notte registrata: ' + Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') +
      (p === 'circa' ? ' (orario approssimativo)' : ''), 0, 'bed');
    if (dopo) dopo();
    render();
  }
  presa(scope.querySelector<HTMLElement>('#notte-solito')).addEventListener('click', function () {
    var r = LM.ritmoDi(t);
    salva(r.sonnoRoutine, r.svegliaRoutine, 'circa');
  });
  presa(scope.querySelector<HTMLElement>('#notte-salva')).addEventListener('click', function () {
    const so = campo(scope, '#notte-sonno').value, sv = campo(scope, '#notte-sveglia').value;
    salva(so ? comeOra(so) : null, sv ? comeOra(sv) : null, prec());
  });
  presa(scope.querySelector<HTMLElement>('#notte-boh')).addEventListener('click', function () {
    /* nessun orario: il giorno resta sul ritmo di base, e non si richiede.
       Meglio un dato che non c'è di un numero inventato. */
    LM.segnaChiesto(t, 'notte');
    toast('Orari di stanotte non registrati.', 0, 'check');
    if (dopo) dopo();
    render();
  });
}

/* --- i pasti e le cose fatte senza scriverle --- */
function bloccoRecupero(tutti?: boolean): string {
  var t = LM.todayKey();
  var r = LM.ritmoDi(t);
  var ora = LM.oraDelGiorno();
  /* NEL POP-UP solo i pasti di cui si può già parlare: alle nove del mattino
     nessuno vuole sentirsi chiedere se ha cenato.
     NELLA SEZIONE invece ci sono tutti, e per una ragione precisa: quella è
     la pagina dove uno va a cercare il posto dove si segnano i pasti, e una
     pagina che a colazione mostra una voce sola e a cena tre non è un posto,
     è un indovinello. La cena di stasera si può anche segnare in anticipo:
     chi salta i pasti lo sa già a mezzogiorno. */
  var pasti = (r.pasti || []).filter(function (pa) { return tutti || LM.minutiDaOra(pa.ora) <= ora + 30; });
  var fatte = LM.load().azioni.filter(function (a) { return a.data === t && a.dopo; });

  var righePasti = pasti.map(function (pa) {
    var risp = pa.fatto;
    /* «a un’altra ora» può essere già la risposta data: allora è quella
       pastiglia a essere accesa, non «sì» */
    var altraOra = risp === true && pa.prec === 'preciso';
    /* la risposta si legge SOTTO il nome, non dentro il tasto: mettendola
       nel tasto, «sì» diventava «sì, verso le 08:00» e i tre tasti andavano
       a capo appena si rispondeva — la riga si muoveva sotto il dito */
    var sotto = risp === true
      ? (pa.prec === 'preciso' ? 'alle ' : 'verso le ') + esc(pa.ora)
      : (risp === false ? 'saltato' : 'di solito alle ' + esc(pa.ora));
    return '<div class="lista-riga sc-riga sc-riga-alta" data-pasto="' + pa.id + '" data-psolito="' + esc(pa.ora || '') + '">' +
      '<span class="sc-eti">' + ICO('utensils', 15) + ' ' + esc(pa.nome) +
      '<small class="rec-solito">' + sotto + '</small></span>' +
      '<span class="sc-val q-chips">' +
      '<button class="q-chip' + (risp === true && !altraOra ? ' on' : '') + '" data-pfatto="si">sì</button>' +
      '<button class="q-chip' + (risp === false ? ' on' : '') + '" data-pfatto="no">no</button>' +
      /* LA TERZA RISPOSTA È IL CAMPO DELL’ORA, non un tasto che apre un
         campo dell’ora. Fra il dito e l’orologio del sistema non c’è
         niente di nostro: nessun ridisegno, nessuna richiesta di fuoco,
         nessuna richiesta di aprire l’orologio.
         Ed è LO STESSO CAMPO di «A letto» e «Sveglio» qui sopra —
         `.sc-inline`, dentro la sua riga, senza cornice — non uno somigliante.
         Le tre versioni con una cornice propria si sono rotte tutte: la
         prima non apriva niente, le altre due aprivano e richiudevano
         subito. La differenza fra quelle e questa non era il `<label>`, era
         il BORDO: un campo con la cornice se la vede ridisegnare da
         `forma.ts` (colore spento, filo, ritaglio), e su Android
         l’orologio di sistema si richiude se l’elemento che l’ha aperto
         viene rimaneggiato mentre è aperto. `.sc-inline` non ha cornice né
         angolo, quindi la forma non lo tocca mai — ed è esattamente per
         questo che quello di «stanotte» ha sempre funzionato.
         (La regola generale sta dall’altra parte: adesso la forma lascia in
         pace qualunque campo abbia il fuoco. Questo qui è la cintura, quella
         sono le bretelle.)
         Parte vuoto apposta: se ci trovasse dentro l’ora solita,
         riscegliere quella stessa ora non farebbe scattare nulla. */
      '<span class="rec-alt' + (altraOra ? ' on' : '') + '"><span class="rec-alt-eti">a un’altra ora</span>' +
      '<input type="time" class="sc-inline rec-ora" data-poraval="1" value="" required aria-label="' + esc(pa.nome) + ' a un’altra ora">' +
      '<span class="rec-ico" aria-hidden="true">' + ICO('clock', 15) + '</span></span>' +
      '</span></div>';
  }).join('');

  return '<div id="blocco-recupero">' +
    /* le due etichette qui sotto dicono già «I pasti di oggi» e «Altre cose
       fatte»: la frase che le annunciava era un indice di due voci messo
       sopra due voci. */
    (righePasti
      ? '<div class="rit-sez"><span>Pasti</span></div><div class="lista">' + righePasti + '</div>'
      : '') +
    '<div class="rit-sez"><span>Altre attività completate' + (fatte.length ? ' · ' + fatte.length : '') + '</span></div>' +
    /* la stessa riga d'aggiunta di tutto il resto dell'app: una cosa per
       volta, e l'area compare quando hai cominciato a scrivere */
    rigaAggiunta('agg-fatto', 'Cosa hai fatto?',
      /* si parte da «Altro / Esplorazione»: una camminata messa d'ufficio in
         «Studio» è un dato sbagliato, e la prima area della lista non ha
         niente a che vedere con quello che uno ha appena scritto */
      '<label class="agg-area"><span class="agg-eti">in</span>' + selectAree('agg-fatto-area', areaNuova()) + '</label>' +
      '<label class="agg-area"><span class="agg-eti">ora</span>' +
      '<input type="time" id="agg-fatto-ora" class="sc-inline" aria-label="Ora approssimativa"></label>') +
    (fatte.length
      ? '<div class="lista mt-s">' + fatte.map(function (a) {
        var ar = areaById(a.areaId);
        return '<div class="lista-riga" data-fid="' + a.id + '">' +
          '<span class="diario-ico ok" aria-hidden="true">' + ICO('check', 15) + '</span>' +
          '<span class="lista-corpo"><span class="lista-tit">' + segnoArea(ar, 13, 'tit-area') + esc(a.testo) + '</span>' +
          (a.ora ? '<span class="lista-sub">verso le ' + esc(a.ora) + '</span>' : '') + '</span>' +
          '<button class="icona-btn icona-pericolo" data-ftogli="' + a.id + '" title="Rimuovi" aria-label="Rimuovi «' + esc(a.testo) + '»">' + ICO('trash', 15) + '</button>' +
          '</div>';
      }).join('') + '</div>'
      : '') +
    '<div class="rit-azioni"><button class="btn btn-primario" id="rec-fine">Fatto</button></div>' +
    '</div>';
}

function wireRecupero(scope: HTMLElement, dopo?: (() => void) | null): void {
  const t = LM.todayKey();
  function rifai() {
    const vecchio = document.getElementById('blocco-recupero');
    if (!vecchio || !vecchio.parentNode) { render(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = bloccoRecupero();
    const nuovo = tmp.firstChild as HTMLElement | null;
    if (!nuovo) { render(); return; }
    vecchio.parentNode.replaceChild(nuovo, vecchio);
    wireRecupero(nuovo, dopo);
  }
  scope.querySelectorAll<HTMLElement>('[data-pasto]').forEach(function (riga) {
    const id = riga.getAttribute('data-pasto');
    if (!id) return;
    const solito = riga.getAttribute('data-psolito');
    const campoOra = riga.querySelector<HTMLInputElement>('[data-poraval]');
    riga.querySelectorAll<HTMLElement>('[data-pfatto]').forEach(function (b) {
      b.addEventListener('click', function () {
        const si = b.getAttribute('data-pfatto') === 'si';
        LM.registraPasto(t, id, { fatto: si, ora: si && solito ? comeOra(solito) : null, prec: 'circa' });
        rifai();
      });
    });
    /* sul campo dell’ora non c’è nessun tocco da ascoltare: aprirlo è
       affare del browser. Qui si ascolta solo l’ora SCELTA — e si salva
       quando è scelta, non prima: un pasto registrato all’ora sbagliata e
       poi corretto lascia due righe nel diario. */
    if (campoOra) campoOra.addEventListener('change', function () {
      if (!campoOra.value) return;
      LM.registraPasto(t, id, { fatto: true, ora: comeOra(campoOra.value), prec: 'preciso' });
      rifai();
    });
  });
  wireRigaAggiunta(scope, 'agg-fatto', function (testo, opz) {
    const sel = opz.querySelector<HTMLSelectElement>('#agg-fatto-area');
    const oraEl = opz.querySelector<HTMLInputElement>('#agg-fatto-ora');
    LM.registraFatta(testo, sel ? sel.value : null, { ora: oraEl && oraEl.value ? comeOra(oraEl.value) : null });
    toast('Attività aggiunta a Oggi.', LM.XP_EVENTI.azione, 'check');
    rifai();
    var inp = document.querySelector<HTMLElement>('#agg-fatto .agg-testo');
    if (inp) inp.focus();
  });
  scope.querySelectorAll<HTMLElement>('[data-ftogli]').forEach(function (b) {
    b.addEventListener('click', function () {
      const id = b.getAttribute('data-ftogli');
      if (!id) return;
      conAnnulla('Attività rimossa.', 'trash', function () { LM.rimuoviAzione(id); });
      rifai();
    });
  });
  presa(scope.querySelector<HTMLElement>('#rec-fine')).addEventListener('click', function () {
    LM.segnaChiesto(t, 'giorno');
    toast('Dati della giornata salvati.', 0, 'check');
    if (dopo) dopo();
    render();
  });
}

/* --- i due pop-up ---
   CHIUDERLO VALE «NON ADESSO». Senza questo, chi lo scaccia se lo ritrova
   davanti al prossimo ricaricamento della pagina, cioè fra dieci minuti: un
   pop-up che torna dopo che l'hai chiuso è la cosa che fa disinstallare le
   app. La domanda non sparisce, si sposta: resta nei Rituali, dove sta di
   casa, e torna da sé domani. */
/* IL REGISTRO DI OGGI: una sezione sola per le tre cose che l'app non può
   sapere da sé. Sopra la notte, sotto i pasti e quello che hai fatto senza
   scriverlo. Sono la stessa specie di domanda — «raccontami un pezzo di
   giornata che io non ho visto» — e prima stavano in due rituali diversi,
   uno dei quali (la review della sera) non le nomina nemmeno nel titolo. */
function ritualeRegistro(corpo: HTMLElement): void {
  corpo.innerHTML = '<div class="card">' + bloccoNotte() + '</div>' +
    '<div class="card">' + bloccoRecupero(true) + '</div>';
  var bn = corpo.querySelector<HTMLElement>('#blocco-notte');
  if (bn) wireNotte(bn, null);
  var br = corpo.querySelector<HTMLElement>('#blocco-recupero');
  /* UN SOLO «FATTO». Il blocco del sonno qui non ha il suo «Salva»: gli orari
     scritti si registrano col tasto in fondo, insieme ai pasti */
  var salvaNotte = corpo.querySelector<HTMLElement>('#notte-salva');
  var fine = corpo.querySelector<HTMLElement>('#rec-fine');
  const notte = bn;
  if (salvaNotte && fine && notte) {
    salvaNotte.hidden = true;
    fine.addEventListener('click', function () {
      const bn = notte;
      var so = bn.querySelector<HTMLInputElement>('#notte-sonno'), sv = bn.querySelector<HTMLInputElement>('#notte-sveglia');
      var on = bn.querySelector<HTMLElement>('#notte-prec .q-chip.on');
      if (so && sv && (so.value || sv.value)) {
        LM.registraNotte(LM.todayKey(), { sonno: so.value ? comeOra(so.value) : null, sveglia: sv.value ? comeOra(sv.value) : null,
          prec: on && on.getAttribute('data-prec') === 'preciso' ? 'preciso' : 'circa' });
      }
    }, true);
  }
  /* «Ho finito» chiude il rituale: il lavoro è fatto, la riga dice «fatto» */
  if (br) wireRecupero(br, function () {
    if (schermo.ritualiAperti) delete schermo.ritualiAperti['registro'];
    render();
  });
}

function popupGiornata(titolo: string, quale: string, html: string, wire: (root: HTMLElement) => void, riapri: () => void): void {
  var t = LM.todayKey();
  function allaChiusura() {
    document.removeEventListener('lm:sheet-chiuso', allaChiusura);
    if (!LM.giaChiesto(t, quale)) LM.segnaChiesto(t, quale);
  }
  document.addEventListener('lm:sheet-chiuso', allaChiusura);
  apriSheet(titolo, '<div class="sc">' + html + '</div>', wire, false, { nome: titolo, apri: riapri });
}
function apriChiestaNotte() {
  popupGiornata('Il sonno di stanotte', 'notte', bloccoNotte(),
    function (root) { wireNotte(root, chiudiSheet); }, apriChiestaNotte);
}
function apriChiestaGiornata() {
  popupGiornata('Pasti e attività fatte', 'giorno', bloccoRecupero(),
    function (root) { wireRecupero(root, chiudiSheet); }, apriChiestaGiornata);
}

/* QUANDO CHIEDERE. Una volta per apertura, e mai a sproposito: le regole
   stanno tutte qui perché sono la parte che si sbaglia. */
export var vistoPrima = 0;
export function mettiVistoPrima(v: typeof vistoPrima): void { vistoPrima = v; }
function forseChiedere() {
  var s = LM.load();
  if (!s.onboarded) return;
  /* niente domande sopra qualcosa che è già aperto */
  if (!perId('sheet-overlay').hidden) return;
  if (perId('onboarding-root').innerHTML) return;
  /* la PRIMA volta che l'app ti vede non ti chiede com'è andata: non ha
     niente con cui confrontare, e sarebbe un interrogatorio all'ingresso */
  if (!vistoPrima) return;
  var t = LM.todayKey();
  var d = new Date();
  var min = d.getHours() * 60 + d.getMinutes();
  /* LE FINESTRE LE DECIDE CHI RICEVE LE DOMANDE. Erano due numeri scritti
     qui dentro — le cinque e le diciannove — e valevano per tutti: chi si
     alza a mezzogiorno si sentiva chiedere della notte a metà pomeriggio, e
     chi cena alle dieci riceveva la domanda sui pasti mentre stava ancora
     cucinando. Adesso stanno in «Sonno e pasti», con l'interruttore per
     spegnerle del tutto: spente, il registro resta comunque nei Rituali. */
  var q = LM.chiediQuando();
  if (q.notte.on && min >= LM.minutiDaOra(q.notte.da) && min < LM.minutiDaOra(q.notte.a) && !LM.giaChiesto(t, 'notte')) {
    /* il buco in cui la notte ci sta. Sotto le tre ore non è una notte:
       è la stessa giornata che continua, e chiedere «com'è andata la notte»
       a chi non è andato a dormire è la cosa più stupida che l'app possa
       fare. */
    if (Date.now() - vistoPrima >= 3 * 3600 * 1000) { apriChiestaNotte(); domandaAperta = 'notte'; domandaNelRegistro('notte'); return; }
  }
  if (q.giorno.on && min >= LM.minutiDaOra(q.giorno.da) && !LM.giaChiesto(t, 'giorno')) { apriChiestaGiornata(); domandaAperta = 'giorno'; domandaNelRegistro('giorno'); return; }  /* il check-in si fa comunque: appena apri, una volta al giorno, te lo
     trovi davanti. Si può chiudere, e per oggi non torna. */
  /* PROPOSTO UNA VOLTA SOLA, SU TUTTI I DISPOSITIVI. Il segno stava nella
     memoria di questo dispositivo (`lm-checkin-chiesto`): chiuso sul
     telefono, il check-in ricompariva aprendo il computer. Adesso sta nei
     dati del giorno e viaggia col cloud; il segno vecchio vale ancora qui. */
  let chiesto = '';
  try { chiesto = localStorage.getItem('lm-checkin-chiesto') || ''; } catch (_e) { /* senza memoria si guarda solo il segno nei dati */ }
  if (d.getHours() >= 5 && chiesto !== t && !LM.giaChiesto(t, 'checkin') && !s.checkins.some(function (c) { return c.data === t; })) {
    LM.segnaChiesto(t, 'checkin');
    domandaAperta = 'checkin';
    apriCheckinVeloce();
    domandaNelRegistro('checkin');
  }
}
/* una domanda dell'apertura, nel registro: se arriva una domanda già
   risolta altrove, si vede quando e con quali dati di qui */
function domandaNelRegistro(quale: string): void {
  if (window.LMLog && window.LMLog.evento) window.LMLog.evento('ui.prompt', { domanda: quale, allineato: !!window.LMAllineamento });
}

/* LE DOMANDE DELL'APERTURA ASPETTANO I DATI DI ADESSO (sync silenziosa).
   Prima la domanda partiva novecento millesimi dopo l'apertura, guardando i
   dati di questo dispositivo — che dopo una notte sono quelli di ieri sera:
   «Come stai?» sul computer, quando sul telefono avevi risposto un'ora fa.
   Adesso si aspetta che la nuvola dica «allineato» (`LMAllineamento`):
   subito se il dispositivo non è di un account o non c'è rete, al primo giro
   finito se no, e comunque non più di due secondi. E se la risposta arriva
   dal cloud mentre la domanda è già aperta, la domanda si chiude da sola,
   senza dire niente (`chiudiDomandaRisposta`). */
let domandaAperta: '' | 'notte' | 'giorno' | 'checkin' = '';
const TETTO_ALLINEAMENTO = 2000;
export function chiediQuandoAllineato(): void {
  const parti = Date.now();
  (function prova() {
    const aspetta = window.LMAllineamento;
    if (aspetta) { void aspetta(Math.max(0, TETTO_ALLINEAMENTO - (Date.now() - parti))).then(forseChiedere); return; }
    /* la nuvola si carica a parte: finché non c'è, si guarda ogni tanto */
    if (Date.now() - parti >= TETTO_ALLINEAMENTO) { forseChiedere(); return; }
    setTimeout(prova, 50);
  })();
}
export function chiudiDomandaRisposta(): void {
  if (!domandaAperta || $sheet.hidden) return;
  const t = LM.todayKey();
  const risposta = domandaAperta === 'checkin'
    ? LM.load().checkins.some(function (c) { return c.data === t; })
    : LM.giaChiesto(t, domandaAperta);
  if (!risposta) return;
  if (window.LMLog) window.LMLog.add('info', 'app', 'domanda «' + domandaAperta + '» già risolta su un altro dispositivo: la chiudo');
  domandaAperta = '';
  chiudiSheet();
}

/* la giornata finita si festeggia: quando l'ultima cosa di oggi passa a
   fatta, e solo in quel momento */
let fatteVisteOggi = -1;

/* LA FESTA: una manciata di coriandoli dal centro dello schermo. Sta su
   quello che si chiude davvero — un rituale, la giornata — non su ogni tocco.
   I colori sono gli stessi della pioggia di `moto.ts`, presi dallo stesso
   posto (`coloriFesta`, che li legge da token.css): oro, il blu di Kubo e il
   suo corpo bianco. Prima qui c'era una seconda tavolozza scritta a mano —
   rosso, giallo, verde, blu, viola, rosa — diversa da quella della pioggia:
   due feste con due arcobaleni, e dentro il verde di «fatto» e il rosso
   dell'errore. */
export function festa(): void {
  if ((LM.load().profilo.effetti || 'pieni') === 'minimi') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const strato = document.createElement('div');
  strato.className = 'festa'; strato.setAttribute('aria-hidden', 'true');
  const COL = coloriFesta();
  let dentro = '';
  for (let i = 0; i < 36; i++) {
    const ang = (Math.PI * 2 * i) / 36 + Math.random() * 0.4;
    const forza = 110 + Math.random() * 190;
    dentro += '<i style="--x:' + Math.round(Math.cos(ang) * forza) + 'px;--y:' + Math.round(Math.sin(ang) * forza - 90) +
      'px;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;--d:' + Math.round(Math.random() * 120) + 'ms;background:' +
      COL[i % COL.length] + (i % 3 === 0 ? ';border-radius:50%' : '') + '"></i>';
  }
  strato.innerHTML = dentro;
  document.body.appendChild(strato);
  setTimeout(function () { strato.remove(); }, 1500);
}

/* IL CHECK-IN IN TRE TOCCHI: tre domande, cinque facce, e alla terza
   risposta è salvato — senza un tasto da cercare. */
export function apriCheckinVeloce(): void {
  const voti: Record<Voto, number> = { energia: 0, focus: 0, umore: 0 };
  const DOM: [Voto, string][] = [['energia', 'Energia'], ['focus', 'Concentrazione'], ['umore', 'Umore']];
  const FACCE = ['😫', '😕', '😐', '🙂', '🤩'];
  apriSheet('Check-in', '<div class="ck">' + DOM.map(function (q) {
    return '<div class="ck-riga"><span class="ck-eti">' + q[1] + '</span><div class="ck-scala" data-campo="' + q[0] + '">' +
      [1, 2, 3, 4, 5].map(function (v) {
        return '<button data-v="' + v + '" aria-label="' + q[1] + ': ' + ANCORE[q[0]][v - 1] + '">' + FACCE[v - 1] + '</button>';
      }).join('') + '</div></div>';
  }).join('') + '</div>', function (root) {
    root.querySelectorAll<HTMLElement>('.ck-scala').forEach(function (sc) {
      sc.querySelectorAll<HTMLElement>('button').forEach(function (b) {
        b.addEventListener('click', function () {
          sc.querySelectorAll<HTMLElement>('button').forEach(function (x) { x.classList.toggle('sel', x === b); });
          sc.classList.add('scelta');
          voti[(sc.getAttribute('data-campo') || 'energia') as Voto] = +(b.getAttribute('data-v') || 0);
          suona('leggero');
          if (!(voti.energia && voti.focus && voti.umore)) return;
          const xp = LM.registraCheckin(voti.energia, voti.focus, voti.umore);
          setTimeout(function () {
            chiudiSheet(); festa(); toast('Check-in fatto', xp, 'check'); render();
          }, 320);
        });
      });
    });
  });
}

function ritualeMattina(corpo: HTMLElement): void {
  var s = LM.load();
  var t = LM.todayKey();
  var piano = s.pianoMattina[t];
  var oggi = LM.azioniDiOggi();

  /* La notte non si racconta più qui: sta nel «Registro di oggi», insieme
     ai pasti e alle cose fatte. Erano tre domande della stessa specie
     sparse in due rituali diversi, e i pasti in particolare finivano dietro
     la review della sera, dove nessuno andava a cercarli. Questo rituale fa
     una cosa sola: scegliere le azioni di oggi. */
  corpo.innerHTML = '<div class="card">' +
    /* Della riga sotto il titolo resta la sola cosa che non si vede: che
       la prima della lista è quella che conta. «Le scegli qui e le fai in
       Oggi. Ogni giorno riparte da capo.» era il funzionamento dell'app
       raccontato sopra una lista in cui si sta già scrivendo. */
    testaRituale('sun', 'Piano del giorno', 'La prima priorità è la più importante.') +
    '<div class="lista-azioni" id="piano-lista"></div>' +
    /* Tre è il consiglio, non un muro: chi ha una giornata piena deve poter
       scrivere quello che gli serve. Oltre le tre lo diciamo e basta. */
    /* la stessa riga d'aggiunta di «Da fare» e delle abitudini: campo e
       «Aggiungi», e l'area compare solo quando hai cominciato a scrivere.
       Prima qui c'erano campo, tendina e tasto tutti in fila, che sul
       telefono andavano a capo su tre righe per aggiungere una cosa. */
    '<div class="mt-s">' +
    rigaAggiunta('agg-piano', oggi.length === 0 ? 'Priorità di oggi' : 'Altra priorità',
      '<label class="agg-area"><span class="agg-eti">in</span>' + selectAree('agg-piano-area') + '</label>') +
    '</div>' +
    /* Tre è il consiglio, e lo diciamo in una riga sola: «Hai 5 azioni per
       oggi. Oltre tre diventa difficile finirle: le altre si possono
       spostare a domani da La giornata» erano due frasi per dire un numero
       e un posto dove andare. */
    (oggi.length > 3 ? '<div class="sotto" style="margin:8px 0 0">Hai ' + oggi.length + ' attività per oggi. Più di tre sono difficili da completare: in <i>La giornata</i> puoi spostarne alcune a domani.</div>' : '') +
    '<label class="campo" for="piano-ifthen">Quando inizi?</label>' +
    '<input type="text" id="piano-ifthen" placeholder="Per esempio: alle 9:00" value="' + (piano ? esc(piano.intenzione) : '') + '">' +
    /* Un pulsante, non due. C'erano «Salva» (pieno, con la freccia,
       +5 XP) e «Inizia ora» accanto: il primo salvava e NON si muoveva,
       nonostante la freccia e la parola «parti»; il secondo andava a Oggi
       senza salvare, quindi l'intenzione appena scritta qui sopra veniva
       buttata. Due tasti per un gesto, divisi a metà così che nessuno dei
       due lo facesse per intero. Ora «Salva» salva e parte davvero;
       quando il piano c'è già diventa «Aggiorna» e resta qui, perché stai
       correggendo, non partendo — e per andare a Oggi c'è la linguetta
       «Adesso», due centimetri sopra. */
    '<div class="riga-flex mt"><button class="btn btn-primario btn-grande" id="btn-salva-piano">' + ICO('save', 15) + (piano ? ' Aggiorna' : ' Salva') + ' <small>+' + LM.XP_EVENTI.pianoMattina + ' punti</small></button></div>' +
    '</div>';

  var lista = perId('piano-lista');
  lista.innerHTML = oggi.length
    ? oggi.map(function (a) {
        var ar = areaById(a.areaId);
        return '<div class="riga-azione' + (a.done ? ' fatta' : '') + '"><span class="testo">' + esc(a.testo) + '</span>' +
          (a.mit ? '<span class="tag-mit">' + ICO('star', 11) + 'Priorità</span>' : '') +
          segnoArea(ar, 15, 'tag-area') + '</div>';
      }).join('')
    : '<div class="vuoto">Nessuna priorità. La prima che aggiungi è la più importante.</div>';

  wireRigaAggiunta(corpo, 'agg-piano', function (testo, opz) {
    var sel = opz ? opz.querySelector<HTMLSelectElement>('select') : null;
    LM.aggiungiAzione(testo, sel ? sel.value : 'altro', { mit: LM.serveMit() });
    render();
  });
  /* aggiungere una priorità ridisegna la scheda: senza la bozza spariva anche qui */
  tieniBozza(corpo, 'piano/' + LM.todayKey(), ['piano-ifthen']);
  presa(document.getElementById('btn-salva-piano')).addEventListener('click', function () {
    var eraSalvato = !!piano;
    scordaBozza('piano/' + LM.todayKey());
    var xp = LM.salvaPianoMattina(presa(campoId('piano-ifthen')).value.trim());
    var mit = LM.azioniDiOggi().find(function (a) { return a.mit; });
    if (mit) {
      mit.ifThen = presa(campoId('piano-ifthen')).value.trim();
      LM.save();
    }
    toast(xp ? 'Piano del giorno salvato' : 'Aggiornato', xp, 'sun');
    /* la prima volta del giorno il piano è appena nato: si va a farlo. Se lo
       stai solo aggiornando resti dove sei. */
    if (!eraSalvato) { location.hash = '#/oggi'; return; }
    render();
  });
}

/* Ancore comportamentali (BARS) per ogni punto della scala: descrivere
   concretamente ogni livello riduce la tendenza a rifugiarsi nel "3".
   Il riferimento "il tuo solito" (media recente) dà un punto d'appoggio
   a chi si sente sempre nella media. */
type Voto = 'energia' | 'focus' | 'umore';
const ANCORE: Record<Voto, [string, string, string, string, string]> = {
  energia: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'],
  focus: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'],
  umore: ['molto basso', 'basso', 'normale', 'buono', 'molto buono']
};

function ritualeCheckin(corpo: HTMLElement, rifai?: boolean): void {
  const diOggi = LM.load().checkins.filter(function (c) { return c.data === LM.todayKey(); }).pop();
  if (diOggi && !rifai) {
    const FACCE = ['😫', '😕', '😐', '🙂', '🤩'];
    const voce = function (eti: string, v: number): string {
      return '<span class="ck-fatto-v"><i>' + (FACCE[v - 1] || '') + '</i>' + eti + '</span>';
    };
    corpo.innerHTML = '<div class="ck-fatto">' + voce('Energia', diOggi.energia) + voce('Concentrazione', diOggi.focus) +
      voce('Umore', diOggi.umore) + '<button class="btn btn-mini btn-ghost" id="ck-rifai">Modifica</button></div>';
    perId('ck-rifai').addEventListener('click', function () { ritualeCheckin(corpo, true); });
    return;
  }
  /* rifacendolo si parte da quello che avevi detto, non da zero */
  const voti: Record<Voto, number> = diOggi ? { energia: diOggi.energia, focus: diOggi.focus, umore: diOggi.umore } : { energia: 0, focus: 0, umore: 0 };
  corpo.innerHTML = '<div class="card">' +
    testaRituale('polso', 'Energia, concentrazione e umore',
      /* la prima metà («Energia, concentrazione e umore su una scala da 1 a
         5») è l'elenco delle tre domande che stanno subito sotto, con le
         scale accanto. Resta la seconda, che nessuna domanda dice e che
         serve a chi tiene alla precisione: il numero di oggi non è un
         voto. */
      'L’andamento nei giorni conta più del valore di oggi.') +
    scala('energia', 'batteria', 'Quanta energia hai?') +
    scala('focus', 'mirino', 'Quanto riesci a concentrarti?') +
    scala('umore', 'smile', 'Come ti senti?') +
    '<div class="riga-flex mt"><button class="btn btn-tonale btn-grande" id="btn-salva-checkin" disabled>' + ICO('save', 15) + ' Registra <small>+' + LM.XP_EVENTI.checkin + ' punti</small></button></div>' +
    '</div><div class="card mt"><h2>' + ICO('trendUp', 15) + ' Andamento degli ultimi 14 giorni</h2><div id="mini-trend"></div></div>';

  /* il parametro si chiamava `campo`, come l'aiutante che prende un input
     in questo file: dentro `scala` quello spariva. */
  function scala(quale: Voto, icona: string, nome: string): string {
    var base = LM.baselineCheckin(quale, 30);
    var anc = ANCORE[quale];
    return '<div class="scala-blocco"><label class="campo">' + ICO(icona, 13) + ' ' + nome + '</label>' +
      '<div class="scala" data-campo="' + quale + '">' +
      [1, 2, 3, 4, 5].map(function (v) {
        return '<button data-v="' + v + '"' + (voti[quale] === v ? ' class="sel" aria-pressed="true"' : '') + ' aria-label="' + v + ', ' + anc[v - 1] + '">' + v + '</button>';
      }).join('') + '</div>' +
      '<div class="scala-legenda"><span>1 · ' + anc[0] + '</span><span>3 · ' + anc[2] + '</span><span>5 · ' + anc[4] + '</span></div>' +
      (base ? '<div class="scala-solito">' + ICO('solito', 13) +
        /* tutto il testo in un solo elemento: il contenitore è inline-flex
           con un gap, e un punto lasciato fuori diventava un pezzo a sé
           staccato di sei pixel («è 4.3 .») */
        '<span>La tua media recente <b>' + base.toFixed(1).replace('.', ',') + '</b></span></div>' : '') +
      '</div>';
  }
  corpo.querySelectorAll<HTMLElement>('.scala').forEach(function (sc) {
    sc.querySelectorAll<HTMLElement>('button').forEach(function (b) {
      b.addEventListener('click', function () {
        sc.querySelectorAll<HTMLElement>('button').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        /* i tre nomi li scrive `scala` qui sopra, da `ANCORE` */
        voti[(sc.getAttribute('data-campo') || 'energia') as Voto] = +(b.getAttribute('data-v') || 0);
        (perId<HTMLButtonElement>('btn-salva-checkin')).disabled = !(voti.energia && voti.focus && voti.umore);
      });
    });
  });
  perId('btn-salva-checkin').addEventListener('click', function (ev) {
    var xp = LM.registraCheckin(voti.energia, voti.focus, voti.umore);
    var r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    flyXp(r.left + r.width / 2, r.top, xp);
    festa(); toast('Check-in fatto', xp, 'check');
    schermo.ritualiAperti = null;
    location.hash = '#/oggi';
    render();
  });

  LMCharts.trend(perId('mini-trend'), [
    { nome: 'Energia', colore: 'var(--dato-1)', punti: LM.serieCheckin('energia', 14) },
    { nome: 'Concentrazione', colore: 'var(--dato-2)', punti: LM.serieCheckin('focus', 14) },
    { nome: 'Umore',   colore: 'var(--dato-3)', punti: LM.serieCheckin('umore', 14) }
  ], { min: 1, max: 5, h: 180 });
}

/* «TIENILA»: prende quello che c'è in un campo della review e ne fa una riga
   fra le cose che hai capito su di te. Il campo resta com'è — la review è il
   racconto di quel giorno, la riga è quello che ne hai imparato: due cose
   diverse, e cancellare la prima per avere la seconda sarebbe una perdita.
   Il tasto si nasconde da sé quando il campo è vuoto o quando quella riga
   c'è già, così non promette due volte la stessa cosa. */
function collegaTenutaLezione(scope: ParentNode, idCampo: string, idTasto: string, verso: 'si' | 'no', forza?: string): void {
  const forseCampo = scope.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + idCampo);
  const forseTasto = scope.querySelector<HTMLElement>('#' + idTasto);
  if (!forseCampo || !forseTasto) return;
  /* ricopiati dopo il controllo: `giaC` e `aggiorna` sono dichiarazioni di
     funzione e risalgono in cima, quindi il compilatore non tiene il
     controllo qui sopra (vedi la stessa cosa in `wireNotte`). */
  const campo = forseCampo, tasto = forseTasto;
  function giaC(v: string): boolean {
    return LM.load().lezioni.some(function (l) {
      return l.verso === verso && l.testo.toLowerCase() === v.toLowerCase();
    });
  }
  function aggiorna() {
    var v = campo.value.trim();
    tasto.hidden = !v || giaC(v);
  }
  campo.addEventListener('input', aggiorna);
  tasto.addEventListener('click', function () {
    var v = campo.value.trim();
    if (!v) return;
    LM.aggiungiLezione(v, verso, { forza: forza || 'notato' });
    toast(verso === 'si' ? 'Salvata in Scoperte, in «Funziona».' : 'Salvata in Scoperte, in «Non funziona».',
      0, verso === 'si' ? 'funziona' : 'nonFunziona');
    aggiorna();
    aggiornaNav();
  });
  aggiorna();
}

/* QUELLO CHE STAI SCRIVENDO NON SI PERDE. Le riflessioni si salvano col loro
   tasto: chiudendo l'app prima, le righe scritte sparivano. Adesso restano su
   questo dispositivo finché non salvi, e tornano nel campo.
   Una bozza è di chi l'ha scritta (l'account unito), e dopo due settimane si
   butta. */
const BOZZE = 'lifemax.bozze';
type Bozza = { chi: string; ts: number; v: Record<string, string> };
function leggiBozze(): Record<string, Bozza> {
  try {
    const b = JSON.parse(localStorage.getItem(BOZZE) || '{}') as Record<string, Bozza>, out: Record<string, Bozza> = {};
    for (const k in b) { const x = b[k]; if (x && x.v && Date.now() - x.ts < 14 * 86400000) out[k] = x; }
    return out;
  } catch (_e) { return {}; }
}
function scriviBozze(b: Record<string, Bozza>): void {
  try { if (Object.keys(b).length) localStorage.setItem(BOZZE, JSON.stringify(b)); else localStorage.removeItem(BOZZE); } catch (_e) { /* memoria piena: resta nel campo */ }
}
function chiScrive(): string { try { return localStorage.getItem('lm-account-unito') || ''; } catch (_e) { return ''; } }
function tieniBozza(corpo: HTMLElement, chiave: string, ids: string[]): void {
  const b = leggiBozze()[chiave], mia = b && b.chi === chiScrive() ? b.v : null;
  ids.forEach(function (id) {
    const c = corpo.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id);
    if (!c) return;
    if (mia && typeof mia[id] === 'string') { c.value = mia[id]; c.dispatchEvent(new Event('input')); }
    c.addEventListener('input', function () {
      const t = leggiBozze(), x = t[chiave] && t[chiave].chi === chiScrive() ? t[chiave] : { chi: chiScrive(), ts: 0, v: {} };
      x.ts = Date.now(); x.v[id] = c.value; t[chiave] = x; scriviBozze(t);
    });
  });
}
function scordaBozza(chiave: string): void { const t = leggiBozze(); if (t[chiave]) { delete t[chiave]; scriviBozze(t); } }

function ritualeSera(corpo: HTMLElement): void {
  var s = LM.load();
  var t = LM.todayKey();
  var rev = s.reviewSera[t];
  const toccate: Record<string, true> = {};
  LM.azioniDiOggi().forEach(function (a) { toccate[a.areaId] = true; });
  var ordinate = areeAttive().slice().sort(function (a, b) { return (toccate[b.id] ? 1 : 0) - (toccate[a.id] ? 1 : 0); });
  var votiOggi = s.valutazioni[t] || {};

  /* I pasti e le cose fatte stavano qui in cima, e qui non si trovavano:
     questa sezione si apre la sera e parla di com'è andata, non di cosa hai
     mangiato. Adesso hanno una riga loro, «Il registro di oggi», due righe
     più su in questa stessa pagina. */
  corpo.innerHTML = '<div class="card">' +
    /* i campi qui sotto portano ognuno la sua domanda scritta sopra: la
       riga che riassumeva tutte e tre («Voto alle aree su cui hai lavorato,
       una cosa andata bene e un ostacolo») era l'indice di una pagina lunga
       mezzo schermo. Resta il tempo che ci vuole, che nessun campo dice. */
    testaRituale('moon', 'Fine giornata', 'Circa 2 minuti.') +
    '<label class="campo">Che voto dai a ogni area? <span class="campo-nota"><span class="nowrap">1 è il minimo</span>, <span class="nowrap">5 il massimo</span></span></label>' +
    '<div id="voti-aree">' + ordinate.map(function (a) {
      return '<div class="voto-area" data-area="' + a.id + '" style="--c-area:' + LM.coloreArea(a) + '">' +
        '<span class="nome">' + ICO(a.icona, 15) + ' ' + esc(a.nome) + '</span>' +
        '<span class="stelline">' + [1, 2, 3, 4, 5].map(function (v) {
          return '<button data-v="' + v + '"' + (votiOggi[a.id] === v ? ' class="sel"' : '') + '>' + v + '</button>';
        }).join('') + '</span></div>';
    }).join('') + '</div>' +
    '<label class="campo" for="sera-vittoria">Cosa è andato bene oggi?</label>' +
    '<input type="text" id="sera-vittoria" value="' + (rev ? esc(rev.vittoria || '') : '') + '" placeholder="Per esempio: niente telefono">' +
    /* QUI L'INSEGNAMENTO È FRESCO E GIÀ SCRITTO. Queste due righe finivano
       in un campo di testo che nessuno riapre: il tasto le porta fra le cose
       che hai capito su di te, dove restano e si contano. La forza è
       «notato una volta», perché è quello che è: un giorno, un'osservazione. */
    '<button class="btn btn-mini" id="sera-vitt-lez" hidden>' + ICO('funziona', 15) + ' Salva in Scoperte</button>' +
    '<label class="campo" for="sera-blocco">Cosa ti ha ostacolato?</label>' +
    '<input type="text" id="sera-blocco" value="' + (rev ? esc(rev.blocco || '') : '') + '" placeholder="Per esempio: troppe notifiche">' +
    '<button class="btn btn-mini" id="sera-blocco-lez" hidden>' + ICO('nonFunziona', 15) + ' Salva in Scoperte</button>' +
    '<div class="riga-flex mt"><button class="btn btn-primario btn-grande" id="btn-salva-sera">' + (rev ? ICO('save', 15) + ' Aggiorna' : ICO('moon', 15) + ' Salva') + ' <small>+' + LM.XP_EVENTI.reviewSera + ' punti</small></button></div>' +
    '</div>';

  /* il tasto compare solo quando c'è qualcosa da tenere, e sparisce quando
     quella riga è già stata tenuta: un tasto sempre acceso che a volte non fa
     niente è un tasto che non si tocca più */
  collegaTenutaLezione(corpo, 'sera-vittoria', 'sera-vitt-lez', 'si');
  collegaTenutaLezione(corpo, 'sera-blocco', 'sera-blocco-lez', 'no');
  tieniBozza(corpo, 'sera/' + t, ['sera-vittoria', 'sera-blocco']);

  corpo.querySelectorAll<HTMLElement>('.voto-area').forEach(function (riga) {
    riga.querySelectorAll<HTMLElement>('button').forEach(function (b) {
      b.addEventListener('click', function () {
        riga.querySelectorAll<HTMLElement>('button').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        LM.valutaArea(riga.getAttribute('data-area') || '', +(b.getAttribute('data-v') || 0));
      });
    });
  });
  perId('btn-salva-sera').addEventListener('click', function () {
    var xp = LM.salvaReviewSera({
      vittoria: presa(campoId('sera-vittoria')).value.trim(),
      blocco: presa(campoId('sera-blocco')).value.trim(),
      shutdown: true
    });
    scordaBozza('sera/' + t);
    toast('Fine giornata salvata', xp, 'moon');
    if (xp) { festa(); schermo.ritualiAperti = null; location.hash = '#/oggi'; }
    render();
  });
}

function ritualeSettimana(corpo: HTMLElement): void {
  var s = LM.load();
  var wk = LM.weekKey(LM.todayKey());
  var rev = s.reviewSettimana[wk];
  var giorni = LM.lastNDays(7);
  var xpSett = giorni.reduce(function (x, k) { return x + (s.xpPerGiorno[k] || 0); }, 0);
  var azioniSett = s.azioni.filter(function (a) { return giorni.indexOf(a.data) >= 0 && a.done; }).length;
  var attivi = giorni.filter(function (k) { return LM.giornoAttivo(k); }).length;

  corpo.innerHTML = '<div class="card">' +
    testaRituale('unaSettimana', 'Bilancio della settimana', 'Circa 10 minuti.') +
    '<div class="stat-periodo">Ultimi 7 giorni</div>' +
    '<div class="eroe-statistiche" style="justify-content:center;margin-bottom:16px">' +
    '<div class="stat"><span class="stat-val">' + xpSett + '</span><span class="stat-eti">punti ottenuti</span></div>' +
    '<div class="stat"><span class="stat-val">' + azioniSett + '</span><span class="stat-eti">attività fatte</span></div>' +
    '<div class="stat"><span class="stat-val">' + attivi + '/7</span><span class="stat-eti">giorni attivi</span></div>' +
    '</div>' +
    '<label class="campo" for="w-vittorie">Cosa ha funzionato questa settimana?</label><textarea id="w-vittorie">' + (rev ? esc(rev.vittorie || '') : '') + '</textarea>' +
    /* La review della settimana parla di quello che si è RIPETUTO: la riga
       che ne nasce lo dice, e vale più di un'osservazione di un giorno. */
    '<button class="btn btn-mini" id="w-vitt-lez" hidden>' + ICO('funziona', 15) + ' Salva in Scoperte</button>' +
    '<label class="campo" for="w-blocchi">Cosa ti ha ostacolato?</label><textarea id="w-blocchi">' + (rev ? esc(rev.blocchi || '') : '') + '</textarea>' +
    '<button class="btn btn-mini" id="w-blocchi-lez" hidden>' + ICO('nonFunziona', 15) + ' Salva in Scoperte</button>' +
    '<label class="campo" for="w-imparato">Cosa hai imparato?</label><textarea id="w-imparato">' + (rev ? esc(rev.imparato || '') : '') + '</textarea>' +
    '<label class="campo" for="w-prossima">Cosa cambi la prossima settimana?</label><textarea id="w-prossima">' + (rev ? esc(rev.prossima || '') : '') + '</textarea>' +
    '<div class="riga-flex mt"><button class="btn btn-primario btn-grande" id="btn-salva-sett">' + ICO('save', 15) + (rev ? ' Aggiorna' : ' Salva') + ' <small>+' + LM.XP_EVENTI.reviewSettimana + ' punti</small></button>' +
    '<button class="btn btn-ghost" data-vai="esperimenti">' + ICO('flask', 15) + ' Apri Scoperte</button></div>' +
    '</div>';

  collegaTenutaLezione(corpo, 'w-vittorie', 'w-vitt-lez', 'si', 'ripetuto');
  collegaTenutaLezione(corpo, 'w-blocchi', 'w-blocchi-lez', 'no', 'ripetuto');
  tieniBozza(corpo, 'settimana/' + wk, ['w-vittorie', 'w-blocchi', 'w-imparato', 'w-prossima']);

  presa(document.getElementById('btn-salva-sett')).addEventListener('click', function () {
    var xp = LM.salvaReviewSettimana({
      vittorie: presa(campoId('w-vittorie')).value.trim(),
      blocchi: presa(campoId('w-blocchi')).value.trim(),
      imparato: presa(campoId('w-imparato')).value.trim(),
      prossima: presa(campoId('w-prossima')).value.trim()
    });
    scordaBozza('settimana/' + wk);
    toast('Bilancio della settimana salvato', xp, 'calendar');
    if (xp) { festa(); schermo.ritualiAperti = null; location.hash = '#/oggi'; }
    render();
  });
  corpo.querySelectorAll<HTMLElement>('[data-vai]').forEach(function (b) {
    b.addEventListener('click', function () { location.hash = '#/' + b.getAttribute('data-vai'); });
  });
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaRituali(): void {
  document.addEventListener('lm:sheet-chiuso', function () { domandaAperta = ''; });
  document.addEventListener('lm:change', function (e) {
    const oggi = LM.azioniDiOggi();
    const fatte = oggi.filter(function (x) { return x.done; }).length;
    /* NIENTE FESTA PER LE COSE FATTE ALTROVE. Un cambio arrivato dal cloud (o
       da un'altra scheda) porta il dettaglio della sua origine: il conto si
       aggiorna, ma la festa è di chi ha appena chiuso la giornata, sul
       dispositivo dove l'ha chiusa. Prima i coriandoli partivano anche sul
       telefono in tasca, all'apertura, per una cosa fatta un'ora prima */
    const quiOra = !e.detail;
    if (quiOra && fatteVisteOggi >= 0 && fatte > fatteVisteOggi && oggi.length > 0 && fatte === oggi.length) festa();
    fatteVisteOggi = fatte;
  });
}
