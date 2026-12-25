/* IL DIARIO: gli eventi giorno per giorno, e «Annulla» da lì. */
import { LM } from '../../dati/dati';
import type { VoceDiario } from '../../dati/dati';
import { ICO } from '../../grafica/icone';
import { illoDiario, illoLente, vuoto } from '../../grafica/illustrazioni';
import { presa } from '../../tipi/presa';
import type { Giorno } from '../../tipi/stato';
import { render } from '../app';
import { avviso, toast } from '../messaggi';
import { esc } from '../nodi';
import { areaById, segnoArea } from '../righe';
import type { GiornoDiario } from '../stato';
import { etichettaGiorno, oraDi } from '../tempo';
import { disegnaSezione } from './andamento';
import { apriSessioni } from './timer';

export var diarioGiorni = 21;
export function mettiDiarioGiorni(v: typeof diarioGiorni): void { diarioGiorni = v; }
export var diarioTutto = false;
export function mettiDiarioTutto(v: typeof diarioTutto): void { diarioTutto = v; }


/* conto alla rovescia leggibile di una scadenza (ADHD: rende visibile il
   tempo che passa, senza allarmismi) */
/* quanti giorni mancano, come si dice, e la classe del colore. `d` c'era e
   non lo leggeva nessuno: quattro rami lo mettevano nell'oggetto e nessuno
   dei nove chiamanti lo guardava. */
/* `d` sono i giorni che mancano, negativi se è passata: il testo da solo
   non basta a chi lo legge — «ieri» va scritto «scaduta ieri» e «domani»
   «entro domani», e la differenza la dice il segno. */
export interface Scadenza { d: number; testo: string; cls: string }
export function scadInfo(scad: Giorno): Scadenza {
  const d = LM.daysBetween(LM.todayKey(), scad);
  if (d < 0) return { d: d, testo: d === -1 ? 'ieri' : (-d) + ' giorni fa', cls: 'scad-ritardo' };
  if (d === 0) return { d: 0, testo: 'oggi', cls: 'scad-oggi' };
  if (d === 1) return { d: 1, testo: 'domani', cls: 'scad-vicina' };
  return { d: d, testo: 'tra ' + d + ' giorni', cls: d <= 3 ? 'scad-vicina' : 'scad-lontana' };
}

/* una riga della timeline del Diario */
/* Chi porta il tasto «Annulla», fra due righe che raccontano lo stesso
   cambiamento (per esempio la nota annotata e la riga di registro che la
   racconta). Vince quella che ha un dato da togliere: disfare il dato
   tocca solo quella cosa, mentre il punto di ritorno riporta indietro
   anche tutto quello che è venuto dopo. A pari merito, la più recente. */
let annullaPadroni: Set<VoceDiario> | null = null;
function padroniAnnulla(giorni: GiornoDiario[]): Set<VoceDiario> {
  const perPunto: Record<string, VoceDiario> = {};
  giorni.forEach(function (g) {
    g.eventi.forEach(function (ev) {
      const pt = LM.puntoDiRitorno(ev.ts);
      if (!pt) return;
      const att = perPunto[pt.id];
      if (!att || (ev.chiave && !att.chiave)) perPunto[pt.id] = ev;
    });
  });
  const set = new Set<VoceDiario>();
  Object.keys(perPunto).forEach(function (k) { const v = perPunto[k]; if (v) set.add(v); });
  return set;
}
function eventoDiarioHtml(ev: VoceDiario): string {
  let ico: string, testo: string, cls = '';
  if (ev.tipo === 'azione') {
    ico = '<span class="diario-ico ok">' + ICO('check', 15) + '</span>';
    testo = 'Completata · <b>' + esc(ev.testo) + '</b>' +
      (ev.mit ? ' <span class="tag-mit">' + ICO('star', 11) + 'Priorità</span>' : '');
  } else if (ev.tipo === 'checkin') {
    /* il check-in ha il suo segno (il battito): il fulmine è la cattura
       rapida, e qui era rimasto da prima che li separassi */
    ico = '<span class="diario-ico">' + ICO('polso', 15) + '</span>';
    testo = 'Check-in · energia <b>' + ev.energia + '</b> · concentrazione <b>' + ev.focus + '</b> · umore <b>' + ev.umore + '</b>';
  } else if (ev.tipo === 'mattina') {
    ico = '<span class="diario-ico">' + ICO('sun', 15) + '</span>';
    testo = 'Piano del giorno' + (ev.intenzione ? ' · <span class="diario-sec">' + esc(ev.intenzione) + '</span>' : '');
  } else if (ev.tipo === 'sera') {
    ico = '<span class="diario-ico">' + ICO('moon', 15) + '</span>';
    testo = 'Fine giornata' +
      (ev.vittoria ? ' · <span class="diario-sec">andata bene: ' + esc(ev.vittoria) + '</span>' : '') +
      (ev.blocco ? ' · <span class="diario-sec">ostacolo: ' + esc(ev.blocco) + '</span>' : '');
  } else if (ev.tipo === 'settimana') {
    ico = '<span class="diario-ico">' + ICO('calendar', 15) + '</span>';
    testo = 'Bilancio della settimana' + (ev.imparato ? ' · <span class="diario-sec">' + esc(ev.imparato) + '</span>' : '');
  } else if (ev.tipo === 'registro') {
    /* Nel diario ogni riga porta il segno della cosa di cui parla, e sono gli
       stessi segni del resto dell'app: così il registro si legge a colpo
       d'occhio invece che riga per riga. Prima «area» usava le stelline (che
       vogliono dire «extra») e «focus» il quadrante come «giornata» — due
       categorie diverse con la stessa figura. */
    const icoCat: Record<string, string> = { azione: 'target', abitudine: 'refresh', backlog: 'lista', inbox: 'inbox',
      area: 'aree', giornata: 'giornata', focus: 'mirino', impostazioni: 'ingranaggio', dati: 'dati',
      /* due categorie e non una: nel diario si deve vedere da lontano se
         quella riga racconta una cosa che funziona o una che no */
      'lezione-si': 'funziona', 'lezione-no': 'nonFunziona' };
    ico = '<span class="diario-ico' + (ev.imp ? '' : ' minore') + '">' + ICO(icoCat[ev.cat || ''] || 'lista', 13) + '</span>';
    testo = '<span class="diario-log">' + esc(ev.testo) + '</span>';
    cls = ev.imp ? '' : ' minore';
  } else if (ev.tipo === 'cosa') {
    ico = '<span class="diario-ico' + (ev.imp ? '' : ' minore') + '">' + ICO(ev.ico || 'lista', ev.imp ? 15 : 13) + '</span>';
    testo = esc(ev.titolo) + ' · ' + (ev.imp ? '<b>' + esc(ev.testo) + '</b>' : esc(ev.testo)) + (ev.sec ? ' · <span class="diario-sec">' + esc(ev.sec) + '</span>' : '');
    cls = ev.imp ? '' : ' minore';
  } else { /* cattura */
    ico = '<span class="diario-ico">' + ICO('inbox', 15) + '</span>';
    testo = 'Annotato · <b>' + esc(ev.testo) + '</b>';
  }
  /* per le azioni si può riassegnare l'area anche a distanza di giorni */
  /* il diario racconta, non si modifica da qui: l'area si legge e basta
     (era un menu a tendina in ogni riga, letto come «Priorità: <area>») */
  if ((ev.tipo === 'azione' && ev.id && ev.areaId) || (ev.tipo === 'cosa' && ev.areaId)) {
    /* il segno e il nome insieme, su una riga sola: prima il segno stava dopo
       il titolo e il nome in fondo, e andando a capo restava «· Lavoro» */
    testo += ' <span class="diario-area">' + segnoArea(areaById(ev.areaId), 13) + ' ' + esc((LM.areaDiAllora(ev.areaId) || areaById(ev.areaId)).nome) + '</span>';
  }
  /* Qui si annulla. Il diario è la lista di quello che hai fatto, quindi è
     il posto dove disfarlo: prima si poteva solo nei sette secondi del
     messaggino, e su due cose in croce.
     Due strade, e si prende la più precisa che c'è:
       · la riga È un dato salvato (una spunta, un check-in, una review, una
         nota, l'abitudine di ieri) → si toglie quel dato. Vale a qualunque
         distanza di tempo, ed è questo che rende l'annulla buono anche per
         quello che c'era già nel diario prima.
       · la riga racconta un cambiamento senza esserlo → il punto di ritorno,
         se c'è ancora (le ultime dodici cose).
     Un tasto per cambiamento, non per riga: una cosa sola può comparire su
     due righe (la nota annotata e la riga di registro che la racconta), e
     due tasti identici a due righe di distanza sono un doppione. Quale delle
     due lo porta lo decide padroniAnnulla, sopra. */
  const punto = LM.puntoDiRitorno(ev.ts);
  let annulla = '';
  if (ev.arc) annulla = '<button class="btn btn-mini btn-ghost diario-rimetti" data-rimetti="' + esc(ev.arc) + '">Ripristina</button>';
  const mostra = ev.arc ? false : punto ? (!annullaPadroni || annullaPadroni.has(ev)) : !!ev.chiave;
  if (mostra) {
    annulla = '<button class="diario-annulla" data-annulla="' + ev.ts + '"' +
      (ev.chiave ? ' data-tipo="' + (ev.tipoDisfa || ev.tipo) + '" data-chiave="' + esc(String(ev.chiave)) + '"' : '') +
      ' aria-label="Annulla" title="' + (ev.chiave ? 'Annulla questa modifica' : 'Annulla questa modifica') + '">' +
      ICO('annulla', 13) + '<span class="da-eti">Annulla</span></button>';
  }
  return '<div class="diario-evento' + cls + '">' + ico + '<div class="diario-testo">' + testo + '</div>' +
    annulla + '<span class="diario-ora">' + oraDi(ev.ts) + '</span></div>';
}

/* --- Diario: cronologia di ciò che hai fatto e scritto --- */
/* da che giorno si guarda ('' = da oggi) e che cosa si cerca */
export let diarioDa = '', diarioCerca = '';
export function mettiDiarioDa(v: typeof diarioDa): void { diarioDa = v; }
export function mettiDiarioCerca(v: typeof diarioCerca): void { diarioCerca = v; }
export function sezDiario(c: HTMLElement): void {
  const tutti = LM.diario(0, diarioTutto, diarioCerca);
  /* la data scelta può essere un giorno vuoto: si parte dal primo prima di lei */
  let inizio = diarioDa ? tutti.findIndex(function (g) { return g.data <= diarioDa; }) : 0;
  if (inizio < 0) inizio = Math.max(0, tutti.length - 1);
  const giorni = tutti.slice(inizio, inizio + diarioGiorni), primo = tutti[tutti.length - 1];
  annullaPadroni = padroniAnnulla(giorni);
  let html = '<div class="card diario"><div class="card-testa diario-testa">' +
    '<div class="segmenti mini-seg" id="diario-filtro">' +
    '<button data-tutto="0" class="' + (!diarioTutto ? 'attivo' : '') + '">Cose importanti</button>' +
    '<button data-tutto="1" class="' + (diarioTutto ? 'attivo' : '') + '">Tutto</button></div>' +
    '<label class="diario-cerca">' + ICO('lente', 15) + '<input type="search" id="diario-q" placeholder="Cerca nel diario" aria-label="Cerca nel diario" value="' + esc(diarioCerca) + '"></label>' +
    '<div class="diario-salti"><input type="date" id="diario-vai" aria-label="Vai al giorno" max="' + LM.todayKey() + '"' + (primo && !diarioCerca ? ' min="' + primo.data + '"' : '') + ' value="' + esc(diarioDa) + '">' +
    (primo && diarioDa !== primo.data ? '<button class="btn btn-mini" id="diario-primo">Primo giorno</button>' : '') +
    (inizio > 0 || diarioDa ? '<button class="btn btn-mini" id="diario-oggi">Oggi</button>' : '') + '</div></div>';
  if (!giorni.length) {
    html += diarioCerca ? vuoto(illoLente(), 'Nessun risultato.', 'Nessuna voce del Diario contiene «' + esc(diarioCerca) + '».') : vuoto(illoDiario(), 'Il Diario è vuoto.', 'Qui trovi quello che fai, giorno per giorno.');
  } else {
    if (inizio > 0) html += '<button class="lista-altre" id="diario-dopo">Giorni più recenti</button>';
    giorni.forEach(function (g) {
      html += '<div class="diario-giorno">' +
        '<div class="diario-data">' + etichettaGiorno(g.data) + (g.data.slice(0, 4) !== LM.todayKey().slice(0, 4) ? ' ' + g.data.slice(0, 4) : '') + '</div>' +
        '<div class="diario-eventi">' + g.eventi.map(eventoDiarioHtml).join('') + '</div></div>';
    });
    const restano = tutti.length - inizio - giorni.length;
    html += restano > 0
      ? '<button class="lista-altre" id="diario-altro">Mostra altri giorni (' + restano + ')</button>'
      : '<p class="lista-nota diario-fine">' + (diarioCerca ? 'Fine dei risultati.' : 'Inizio del Diario.') + '</p>';
  }
  html += '</div><button class="btn mt" id="diario-cerca">' + ICO('archivio', 15) + ' Cerca nei backup</button>';
  c.innerHTML = html;
  const lega = function (id: string, fai: () => void): void { const x = document.getElementById(id); if (x) x.addEventListener('click', fai); };
  const vai = function (k: string): void { diarioDa = k; diarioGiorni = 21; disegnaSezione(); window.scrollTo({ top: 0 }); };
  const campoQ = document.getElementById('diario-q') as HTMLInputElement | null;
  let attesa: ReturnType<typeof setTimeout> | null = null;
  if (campoQ) campoQ.addEventListener('input', function () {
    if (attesa) clearTimeout(attesa);
    attesa = setTimeout(function () {
      diarioCerca = campoQ.value; diarioDa = ''; diarioGiorni = 21; disegnaSezione();
      const n = document.getElementById('diario-q') as HTMLInputElement | null;
      if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
    }, 250);
  });
  const campoV = document.getElementById('diario-vai') as HTMLInputElement | null;
  if (campoV) campoV.addEventListener('change', function () { vai(campoV.value); });
  lega('diario-primo', function () { if (primo) vai(primo.data); });
  lega('diario-oggi', function () { vai(''); });
  lega('diario-dopo', function () { const k = tutti[Math.max(0, inizio - 21)]; vai(k && inizio > 21 ? k.data : ''); });
  lega('diario-altro', function () { diarioGiorni += 30; disegnaSezione(); });
  c.querySelectorAll<HTMLElement>('[data-rimetti]').forEach(function (x) {
    x.addEventListener('click', function () {
      const fatto = LM.ripristinaArchivio(x.getAttribute('data-rimetti') || '');
      render(); toast(fatto ? 'Voce ripristinata.' : 'Questa voce è già presente.', 0, fatto ? 'check' : 'aiuto');
    });
  });
  /* quello che i vecchi tagli e le eliminazioni avevano portato via: le copie
     ne hanno ancora. Si aggiunge soltanto. */
  const cerca = document.getElementById('diario-cerca') as HTMLButtonElement | null;
  if (cerca) cerca.addEventListener('click', function () {
    cerca.disabled = true; cerca.textContent = 'Ricerca nei backup in corso…';
    const nube = window.LMCloud;
    const dalCloud = nube && nube.available && nube.statiDelleCopie ? nube.statiDelleCopie() : Promise.resolve([]);
    void dalCloud.catch(function () { return []; }).then(function (st) {
      const n = LM.recuperaDiario(st) + LM.recuperaArchivio(st), ses = LM.sessioniNelleCopie(st).length;
      if (n) diarioTutto = true;
      disegnaSezione();
      toast(n || ses ? [n ? n + (n === 1 ? ' voce ripristinata' : ' voci ripristinate') : '', ses ? ses + (ses === 1 ? ' sessione del timer' : ' sessioni del timer') : ''].filter(Boolean).join(' e ') + '.' : 'Nessun altro dato nei backup.', 0, 'archivio',
        ses ? { eti: 'Vedi', fai: function () { apriSessioni(); } } : undefined);
    });
  });
  presa(document.getElementById('diario-filtro')).querySelectorAll<HTMLElement>('[data-tutto]').forEach(function (bt) {
    bt.addEventListener('click', function () { diarioTutto = bt.getAttribute('data-tutto') === '1'; disegnaSezione(); });
  });
  c.querySelectorAll<HTMLElement>('[data-annulla]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      /* l'etichetta è il testo della riga stessa: è quello che l'utente
         sta guardando, e finisce nella riga «Annullato: …» */
      var riga = bt.closest('.diario-evento');
      var eti = riga ? (riga.querySelector<HTMLElement>('.diario-testo') || {}).textContent : '';
      annullaDalDiario(+(bt.getAttribute('data-annulla') || 0), (eti || '').replace(/\s+/g, ' ').trim().slice(0, 60),
        bt.getAttribute('data-tipo') || undefined, bt.getAttribute('data-chiave') || undefined);
    });
  });
}


/* Annullare dal diario, per qualunque riga e a qualunque distanza di tempo.
   Se la riga ha un dato dietro si toglie quel dato: è un'operazione esatta,
   non tocca nient'altro e si fa subito, col «Rimetti» nel messaggio.
   Solo per le righe di registro serve il punto di ritorno, che riporta
   indietro anche tutto quello che è venuto dopo: per l'ultima cosa fatta le
   due cose coincidono, per una più vecchia si dice quante altre rientrano e
   si chiede conferma — una sorpresa qui costa più di un tocco in più. */
function annullaDalDiario(ts: number, etichetta: string, tipo?: string, chiave?: string): void {
  /* «Rimetti»: lo stato di adesso, messo da parte prima di toccarlo */
  /* torna `false` quando non c'è più niente da disfare: `LM.annullaRecord` e
     `LM.tornaAlPunto` rispondono così, e il messaggio qui sotto ci conta */
  /* anche «Rimetti» disfa solo quello che l'annulla ha cambiato (V4-01) */
  function conRimetti(fai: () => boolean) {
    var foto = LM.fotografa();
    if (!fai()) { toast(LM.motivoRifiuto() || 'Questa modifica non si può più annullare.', 0, 'aiuto'); return; }
    var cambio = LM.cambioDa(foto);
    render();
    toast('Annullato.', 0, 'annulla', { eti: 'Ripeti', fai: function () {
      if (!LM.disfa(cambio, 'Ripetuta la modifica: «' + etichetta + '»')) {
        toast(LM.motivoRifiuto() || 'Questa modifica non si può più ripetere.', 0, 'aiuto'); return;
      }
      render();
      toast('Ripristinato.', 0, 'check');
    } });
  }

  if (tipo && chiave) {
    conRimetti(function () { return LM.annullaRecord(tipo, chiave); });
    return;
  }
  var punto = LM.puntoDiRitorno(ts);
  if (!punto) { toast('Questa modifica non si può più annullare.', 0, 'aiuto'); return; }
  function fallo() { conRimetti(function () { return LM.tornaAlPunto(ts, etichetta); }); }
  /* l'ultima cosa fatta si annulla senza chiedere: annullarla non tocca
     nient'altro, e c'è il «Rimetti» nel messaggio */
  if (!punto.dopo) { fallo(); return; }
  avviso({
    titolo: 'Annullare anche le modifiche successive?',
    testo: 'Per annullare questa modifica ' + (punto.dopo === 1 ? 'si annulla anche quella successiva' : 'si annullano anche le ' + punto.dopo + ' successive') + '. Subito dopo puoi ripeterle.',
    azione: 'Annulla modifiche', annulla: 'Mantieni'
  }, fallo);
}
