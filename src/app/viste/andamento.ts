/* ANDAMENTO: riepilogo, costanza, aree, grafici. */
import { LM } from '../../dati/dati';
import { countUp } from '../../gesti/animazioni';
import { LMCharts } from '../../grafica/grafici';
import { ICO } from '../../grafica/icone';
import { illoBarre, vuoto } from '../../grafica/illustrazioni';
import { presa } from '../../tipi/presa';
import type { Giorno } from '../../tipi/stato';
import { render } from '../app';
import { animaIngresso } from '../fogli';
import { esc, perId } from '../nodi';
import { areaById, areeAttive, segnoArea } from '../righe';
import { schermo } from '../stato';
import { fmtOre } from '../tempo';
import { apriArchivioReview } from './attivita';
import { sezDiario } from './diario';
import { nota, rigaPorta } from './impostazioni';
import { apriSessioni } from './timer';

/* ============================================================
   VISTA: PLANCIA
   ============================================================ */

var sezMostrata = '';   // per animare solo al cambio di sezione
var periodoTrend = 14;


/* ============================================================
   LE SEZIONI DI PANORAMICA, fuori da vistaPlancia.

   Stessa ragione degli aiutanti di Attività: nessuna di loro chiude su
   quella chiamata, e da fuori le deve poter chiamare anche la versione
   React della schermata. Riscriverle di là vorrebbe dire due sorgenti per
   le stesse schede.
   ============================================================ */

export function disegnaSezione(): void {
  const c = document.getElementById('sez-corpo');
  if (!c) return;
  const cambio = schermo.sezPlancia !== sezMostrata;
  if (schermo.sezPlancia === 'riepilogo') sezRiepilogo(c);
  else if (schermo.sezPlancia === 'diario') sezDiario(c);
  else if (schermo.sezPlancia === 'aree') sezAree(c);
  else sezAndamento(c);
  sezMostrata = schermo.sezPlancia;
  if (cambio) animaIngresso(c);
}

/* --- Riepilogo: azioni di oggi + costanza --- */
function sezRiepilogo(c: HTMLElement): void {
  /* i conti che prima le arrivavano da `vistaPlancia`: uscendo se li fa da
     sé. Sono le stesse chiamate, quindi gli stessi numeri. */
  const bil = LM.bilancio(30);
  /* una colonna: la costanza è larga per natura (una settimana, una colonna), e
     in mezza riga riempiva un terzo della sua scheda */
  c.innerHTML = '<div class="griglia">' +
    /* le azioni di oggi stanno in Oggi: qui si guarda indietro */
    '<div class="card" style="--i:1"><h2>' + ICO('trendUp', 15) + ' Costanza</h2>' +
    '<div class="tempo-nav" id="costanza-nav"></div>' +
    '<div id="heatmap"></div></div>' +
    /* LE REVIEW DI PRIMA, in Panoramica. Si scrivono in Rituali, ma
       rileggerle è un'altra cosa dallo scriverle: è guardare indietro, e
       guardare indietro si fa qui, accanto alla costanza e alle aree.
       In Rituali sarebbero state una porta verso il passato in mezzo alle
       cose da fare adesso. */
    /* ============================================================
       DOVE TI RIESCE E DOVE NO

       È la scheda che dice cosa fare, e le altre due no. «Ti riesce il
       64%» è una diagnosi senza indirizzo; «in Salute ne metti sei a
       settimana e ne fai una» è un indirizzo.
       Ordinate dalla PEGGIORE, che è l'ordine che serve: le aree che
       vanno bene non chiedono niente, e metterle in cima vuol dire far
       scorrere per arrivare all'unica riga che conta.
       E sotto, le cose che non sono riuscite davvero, con il motivo più
       frequente. Stavano in fondo all'elenco delle Attività, che è il
       posto dove si decide cosa fare adesso: lì erano un promemoria dei
       fallimenti in mezzo al lavoro. Qui sono quello che sono, cioè dati
       per rispondere a «cosa non funziona per me» — la stessa domanda di
       Scoperte e degli Esperimenti.
       ============================================================ */
    /* senza un giorno chiuso la scheda in cima l'ha già detto: qui sarebbe la
       stessa frase una seconda volta */
    '<div class="card" style="--i:2"' + (bil.aree.length || LM.mancate(90).length ? '' : ' hidden') + '><h2>' + ICO('aree', 15) + ' Per area</h2>' +
    (bil.aree.length
      ? '<div class="bil-aree">' + bil.aree.map(function (a) {
          var ar = areaById(a.areaId);
          return '<div class="bil-riga">' +
            '<span class="bil-nome">' + segnoArea(ar, 13, 'tit-area') + esc(ar.nome) + '</span>' +
            '<span class="bil-barra"><i style="width:' + Math.round(a.tasso * 100) + '%;--c-area:' + LM.coloreArea(ar) + '"></i></span>' +
            '<span class="bil-num"><b>' + Math.round(a.tasso * 100) + '%</b> <span>' + a.fatte + '/' + a.messe + '</span></span>' +
            '</div>';
        }).join('') + '</div>'
      : nota('Nessun giorno concluso da mostrare.')) +
    (function () {
      const perse = LM.mancate(0), motivi = LM.motiviMancate(0);
      if (!perse.length) return '';
      const primo = motivi[0], secondo = motivi[1];
      return '<div class="lista-eti mt">Non completata <span>' + perse.length + '</span></div>' +
        (primo ? '<p class="lista-nota bil-motivo">' + (secondo ? 'Motivi più frequenti' : 'Motivo più frequente') + ': <b>' + esc(primo.eti.toLowerCase()) + '</b>' +
          (secondo ? ', ' + esc(secondo.eti.toLowerCase()) : '') + '.</p>' : '') +
        '<div class="lista">' + perse.slice(0, mancateTutte ? perse.length : 8).map(function (a) {
          const ar = areaById(a.areaId);
          /* `mancate()` torna solo cose che ce l'hanno: è il suo filtro */
          const g = LM.QUANTO_FATTO.find(function (x) { return x.id === (a.mancata ? a.mancata.quanto : ''); });
          return '<div class="lista-riga mancata-riga">' +
            '<span class="lista-azione mancata-segno">' + ICO('annulla', 15) + '</span>' +
            '<span class="lista-corpo"><span class="lista-tit">' + segnoArea(ar, 13, 'tit-area') + esc(a.testo) + '</span>' +
            '<span class="lista-sub">' + esc(g ? g.eti.toLowerCase() : 'non completata') + '</span></span></div>';
        }).join('') + '</div>' +
        (perse.length > 8 ? '<button class="lista-altre" id="mancate-tutte">' + (mancateTutte ? 'Mostra solo le ultime' : 'Mostra tutte (' + perse.length + ')') + '</button>' : '');
    })() +
    '</div>' +
    '</div>';

  /* le porte in fondo, in un riquadro solo: prima «Le review di prima» era
     un riquadro con dentro un altro riquadro con dentro una riga */
  c.insertAdjacentHTML('beforeend', '<div class="lista mt">' +
    rigaPorta('riep-review', 'archivio', 'Riflessioni passate',
      (function () { var q = LM.quanteReview(); return q ? String(q) : ''; })()) +
    rigaPorta('riep-tempo', 'durata', 'Sessioni del timer', (function () {
      var m = LM.sessioniDi(LM.todayKey()).reduce(function (n, x) { return n + (x.minuti || 0); }, 0);
      return m ? fmtOre(m) + ' oggi' : '';
    })()) +
    rigaPorta('riep-aree', 'aree', 'Aree') + rigaPorta('riep-grafici', 'trendUp', 'Grafici') + '</div>');
  [['riep-aree', 'aree'], ['riep-grafici', 'andamento']].forEach(function (x) {
    const b = document.getElementById(x[0] || '');
    if (b) b.addEventListener('click', function () { schermo.sezPlancia = x[1] || 'riepilogo'; render(); window.scrollTo(0, 0); });
  });
  /* i due contenitori li ha scritti l'HTML qui sopra */
  const dove = presa(document.getElementById('heatmap'));
  /* mezzo anno dove ci sta, tre mesi sul telefono; e settimane intere, da
     lunedì, così le colonne sono sempre quelle */
  const sett = dove.clientWidth >= 520 ? 26 : 12;
  const oggiSett = (new Date().getDay() + 6) % 7 + 1, primoG = LM.primoGiorno();
  (function costanza(indietro: number): void {
    /* di qui oggi, di là periodi interi: si sfoglia fino al primo giorno */
    const fine = indietro ? LM.addDays(LM.todayKey(), -oggiSett - (indietro - 1) * sett * 7) : LM.todayKey();
    const giorni = LM.heatmapConsistenza(sett, fine).slice(indietro ? 0 : -((sett - 1) * 7 + oggiSett));
    LMCharts.heatmap(dove, giorni);
    const da = giorni[0] ? giorni[0].data : fine;
    sfogliaTempo(perId('costanza-nav'), da, fine, da > primoG, indietro > 0, function (v) { costanza(indietro + v); });
  })(0);

  const bMan = document.getElementById('mancate-tutte');
  if (bMan) bMan.addEventListener('click', function () { mancateTutte = !mancateTutte; disegnaSezione(); });
  const bTempo = document.getElementById('riep-tempo');
  if (bTempo) bTempo.addEventListener('click', apriSessioni);
  const bRev = document.getElementById('riep-review');
  if (bRev) bRev.addEventListener('click', apriArchivioReview);
}

/* le frecce per tornare indietro nel tempo, uguali per ogni grafico */
function sfogliaTempo(c: HTMLElement, da: Giorno, a: Giorno, prima: boolean, dopo: boolean, vai: (verso: 1 | -1) => void): void {
  const mese = function (k: string) { return new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1).toLocaleDateString('it-IT', { month: 'short' }); };
  c.innerHTML = '<button class="icona-btn" data-t="1" aria-label="Periodo precedente"' + (prima ? '' : ' disabled') + '>' + ICO('chevronGiu', 15) + '</button>' +
    '<span>' + mese(da) + (da.slice(0, 4) !== a.slice(0, 4) ? ' ' + da.slice(0, 4) : '') + (da.slice(0, 7) !== a.slice(0, 7) ? ' – ' + mese(a) : '') + ' ' + a.slice(0, 4) + '</span>' +
    '<button class="icona-btn" data-t="-1" aria-label="Periodo successivo"' + (dopo ? '' : ' disabled') + '>' + ICO('chevronGiu', 15) + '</button>';
  c.querySelectorAll<HTMLElement>('[data-t]').forEach(function (b) { b.addEventListener('click', function () { vai(b.getAttribute('data-t') === '1' ? 1 : -1); }); });
}

/* --- Aree: griglia delle aree di vita --- */
function sezAree(c: HTMLElement): void {
  c.innerHTML = '<div class="griglia griglia-aree" id="griglia-aree"></div>';
  const ga = presa(document.getElementById('griglia-aree'));
  ga.innerHTML = areeAttive().map(function (a, i) {
    const media = LM.mediaValutazioneArea(a.id, 7);
    const min7 = LM.serieMinuti(a.id, 7).reduce(function (x, p) { return x + p.valore; }, 0);
    return '<div class="card card-area card-hover" style="--i:' + i + ';--c-area:' + LM.coloreArea(a) + '">' +
      '<div class="testata"><span class="icona-area">' + ICO(a.icona, 15) + '</span>' + esc(a.nome) + '</div>' +
      '<div id="spark-' + a.id + '"></div>' +
      '<div class="area-metriche"><div><b>' + (media ? LMCharts.fmtNum(media) : '—') + '</b><span>voto medio</span></div>' +
      '<div><b>' + min7 + '</b><span>minuti</span></div></div><p class="area-periodo">Ultimi 7 giorni</p>' +
      '<div class="sistema-nota">' + esc(a.sistema) + '</div></div>';
  }).join('');
  areeAttive().forEach(function (a) {
    LMCharts.sparkline(perId('spark-' + a.id), LM.serieValutazioni(a.id, 14),
      { min: 1, max: 5, colore: LM.coloreArea(a), label: 'Voti di ' + a.nome + ' negli ultimi 14 giorni', unita: '/5' });
  });
}

let mancateTutte = false;
/* --- Andamento: check-in nel tempo + minuti per area --- */
let trendIndietro = 0;
function sezAndamento(c: HTMLElement): void {
  c.innerHTML = '<div class="card" style="--i:0"><div class="card-testa"><h2>' + ICO('polso', 15) + ' Energia, concentrazione e umore</h2>' +
    '<div class="segmenti mini-seg" id="seg-periodo">' +
    [[14, '14 giorni'], [30, '30 giorni'], [90, '3 mesi'], [365, 'Anno']].map(function (x) {
      return '<button data-g="' + x[0] + '" class="' + (periodoTrend === x[0] ? 'attivo' : '') + '">' + x[1] + '</button>';
    }).join('') + '</div></div>' +
    '<div class="tempo-nav" id="trend-nav"></div>' +
    '<div id="trend-checkin"></div></div>' +
    '<div class="card mt" style="--i:1"><h2>' + ICO('tempospeso', 15) + ' Tempo per area</h2>' +
    '<div id="hbar-minuti"></div></div>';

  const fineT = LM.addDays(LM.todayKey(), -trendIndietro * periodoTrend), daT = LM.addDays(fineT, 1 - periodoTrend);
  sfogliaTempo(perId('trend-nav'), daT, fineT, daT > LM.primoGiorno(), trendIndietro > 0, function (v) { trendIndietro += v; disegnaSezione(); });
  /* i colori delle tre linee sono i dati del sistema (token.css, `--dato-*`):
     oro, blu e inchiostro, che si distinguono anche per luminosità. Prima
     erano scritti qui per tema, e Focus era il blu dell'area Studio */
  LMCharts.trend(perId('trend-checkin'), [
    { nome: 'Energia', colore: 'var(--dato-1)', punti: LM.serieCheckin('energia', periodoTrend, fineT) },
    { nome: 'Concentrazione', colore: 'var(--dato-2)', punti: LM.serieCheckin('focus', periodoTrend, fineT) },
    { nome: 'Umore',   colore: 'var(--dato-3)', punti: LM.serieCheckin('umore', periodoTrend, fineT) }
  ], { min: 1, max: 5, label: 'Andamento di energia, concentrazione e umore' });

  LMCharts.hbar(perId('hbar-minuti'),
    LM.minutiSettimanaPerArea(periodoTrend, fineT).sort(function (a, b) { return b.minuti - a.minuti; })
      .map(function (r) { return { label: r.area.nome, icona: ICO(r.area.icona, 15), value: r.minuti, colore: LM.coloreArea(r.area) }; }),
    { unita: 'min' });

  perId('seg-periodo').querySelectorAll<HTMLElement>('[data-g]').forEach(function (b) {
    b.addEventListener('click', function () { periodoTrend = +(b.getAttribute('data-g') || 14); trendIndietro = 0; disegnaSezione(); });
  });
}

/* ============================================================
   L'EROE DI PANORAMICA — la scheda che risponde a una domanda sola.

   Stava scritto dentro a `vistaPlancia`. È uscito per la stessa ragione
   degli aiutanti di Attività: da fuori lo può chiamare anche la versione
   React della schermata, e dev'essere LA STESSA scheda, non una copia che
   le somiglia. `wireEroePlancia()` fa quello che va fatto dopo, quando gli
   elementi sono in pagina: il numero che sale e la linea dell'andamento.
   ============================================================ */
/* l'ultima serie disegnata in ogni linea d'andamento: vedi sotto */
const firmeSpark = new WeakMap<Element, string>();

/* quello che va fatto DOPO, quando gli elementi sono in pagina */
export function wireEroePlancia() {
  var pct = Math.round(LM.bilancio(30).tasso * 100);
  var serie = LM.serieRiuscita(12);
  var elPct = document.getElementById('som-pct');
  /* IL NUMERO RIPARTE DA ZERO SOLO SE È DAVVERO A ZERO.
     Questa funzione la chiama un effetto di React a ogni disegno, e deve
     essere così: quando la percentuale cambia, il nodo dell'eroe viene
     riscritto e il valore animato sparisce — se non si ripassasse resterebbe
     lo `0` del markup per sempre.
     La domanda giusta non è «React ha ridisegnato?» ma «il numero ci è già
     arrivato?», e la risposta sta scritta nel nodo stesso: se c'è già il
     valore giusto l'animazione è finita e non si rifà, se c'è lo zero del
     markup il nodo è nuovo e si parte. */
  if (elPct && elPct.textContent !== String(pct)) countUp(elPct, pct);
  var elSpark = document.getElementById('som-spark');
  /* sotto i tre punti una linea non è un andamento, è un segmento: mostrarla
     vorrebbe dire far leggere una tendenza a chi non ne ha ancora una */
  /* e non si ridisegna se dice le stesse cose: `sparkline` butta via l'SVG e
     ne fa uno nuovo, cioè una ventina di nodi, e questa funzione gira a ogni
     disegno della Panoramica. La firma è la serie stessa, e sta in una mappa
     debole e non in un attributo: un attributo si vedrebbe in pagina. */
  var firma = serie.map(function (x) { return x.valore; }).join(',');
  if (elSpark && firmeSpark.get(elSpark) === firma) elSpark = null;
  if (elSpark && serie.length >= 3) {
    firmeSpark.set(elSpark, firma);
    LMCharts.sparkline(elSpark, serie, { h: 40, min: 0, max: 100,
      colore: 'var(--accento)',
      label: 'Attività completate nelle ultime ' + serie.length + ' settimane: dal ' +
        Math.min.apply(null, serie.map(function (x) { return x.valore; })) + '% a ' +
        Math.max.apply(null, serie.map(function (x) { return x.valore; })) + '%' });
  }
}

/* Restituisce il DENTRO e le classi, non un blocco già avvolto: chi lo usa
   disegna il contenitore. Serve a React, che se avvolge un pezzo di HTML
   già completo si ritrova un elemento in più nell'albero — ed è l'errore
   che prove/gemelle.js ha trovato quattro volte di fila. */
export function eroePlancia() {
  var html = '';
  var classi = '';
  /* i tre numeri di contorno: stavano fra i conti di `vistaPlancia`, e
     uscendo la scheda se li porta dietro */
  var st = LM.streak();
  var bil = LM.bilancio(30);
  var quante = LM.quanteFatte();
  var pct = Math.round(bil.tasso * 100);

  if (!bil.messe) {
    /* ANCORA PRESTO. Un «—» al posto di un numero fa sembrare l'app rotta,
       e uno zero è peggio: dice che hai fallito tutto quando non hai
       ancora avuto un giorno chiuso. Si dice quello che c'è, e quanto
       manca perché ci sia un conto. */
    classi = 'card som som-vuota';
    html +=
      vuoto(illoBarre(), 'Dati non ancora sufficienti.',
      (quante ? 'Hai completato ' + quante + ' attività. La percentuale compare dopo il primo giorno concluso.'
              : 'Aggiungi un’attività a un giorno. Da domani qui vedi i risultati.'));
  } else {
    classi = 'card som';
    const sett = LM.heatmapConsistenza(1);
    const INIZ = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
    const oggiK = LM.todayKey();
    html +=
      '<div class="som-testa">' +
      '<span class="som-fiamma" role="img" aria-label="' + st.corrente + ' giorni di fila">' + ICO('flame', 26, 'fiamma') + '<b>' + st.corrente + '</b><small>' + (st.corrente === 1 ? 'giorno di fila' : 'giorni di fila') + '</small></span>' +
      '<span class="som-quota"><b><span id="som-pct">' + pct + '</span>%</b><small>' + bil.fatte + ' fatte su ' + bil.messe + ' in 30 giorni</small></span>' +
      '</div>' +
      '<div class="som-sett">' + sett.map(function (g) {
        const d = new Date(g.data + 'T12:00:00');
        return '<span class="som-g' + (LM.giornoAttivo(g.data) ? ' fatto' : '') + (g.data === oggiK ? ' oggi' : '') + '">' +
          '<i>' + (LM.giornoAttivo(g.data) ? ICO('check', 15) : '') + '</i><small>' + (INIZ[d.getDay()] || '') + '</small></span>';
      }).join('') + '</div>' +
      /* la serie regge un giorno vuoto: se nella striscia c'è un buco, si dice
         perché il numero non si è azzerato */
      (st.corrente > 1 && sett.some(function (g) { return g.data !== oggiK && !LM.giornoAttivo(g.data); })
        ? '<div class="som-nota">La serie si interrompe dopo due giorni vuoti di fila.</div>' : '');
  }
  return { classi: classi, dentro: html };
}
