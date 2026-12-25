/* SETTIMANA, MESE E ANNO. */
import { LM } from '../../dati/dati';
import { abilitaTrascina } from '../../gesti/trascina';
import { ICO } from '../../grafica/icone';
import { presa } from '../../tipi/presa';
import { giorno as comeGiorno, ora as comeOra } from '../../tipi/stato';
import type { Giorno } from '../../tipi/stato';
import { toast } from '../messaggi';
import { aggiornaNav } from '../navigazione';
import { esc } from '../nodi';
import { areaById, segnoArea } from '../righe';
import { schermo } from '../stato';
import { suona } from '../suoni';
import { etichettaGiorno, fmtMin } from '../tempo';
import { scadInfo } from '../tempo';
import { apriItemGiornata, disegnaOrizzonte, htmlTimeGrid, nodiGiorno, orizzNav, setOrizzonte, wireOrizzNav } from './giornata';

/* --- Settimana: 7 colonne con blocchi (scroll orizzontale su mobile) --- */
/* LA SETTIMANA, sul telefono: in alto i sette giorni (fermi mentre scorri,
   e sono anche i posti dove lasciare una cosa trascinata), sotto le cose di
   ogni giorno in fila, con l'ora davanti. Sette colonne larghe un dito
   tagliavano ogni nome a tre lettere. Sullo schermo largo resta la griglia. */
let settSposta: string | null = null;
export function montaSettimana(container: HTMLElement): void {
  if (window.innerWidth >= 861) { montaSettimanaGriglia(container); return; }
  const lunedi = LM.weekKey(schermo.giornataAncora);
  const giorni: Giorno[] = []; for (let i = 0; i < 7; i++) giorni.push(LM.addDays(lunedi, i));
  const oggi = LM.todayKey();
  const NOMI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const spostata = settSposta ? LM.snapshot().azioni.find(function (a) { return a.id === settSposta; }) : null;
  let fatteSett = 0, totSett = 0;
  const striscia = giorni.map(function (k) {
    const d = nodiGiorno(k);
    const voci = d.placed.concat(d.tray).filter(function (e) { return e.tipo !== 'pasto'; });
    const fatte = voci.filter(function (e) { return e.tipo === 'azione' ? e.done : e.fatto; }).length;
    fatteSett += fatte; totSett += voci.length;
    const dt = new Date(k + 'T12:00:00');
    return '<button class="se-g' + (k === oggi ? ' oggi' : '') + (spostata ? ' bersaglio' : '') + '" data-se-g="' + k + '" data-drop-giorno="' + k + '">' +
      '<small>' + (NOMI[dt.getDay()] || '').charAt(0) + '</small>' +
      anelloGiorno(k > oggi || !voci.length ? 0 : fatte / voci.length, dt.getDate(), k === oggi ? 'oggi' : (k > oggi ? 'futuro' : '')) +
      '</button>';
  }).join('');
  const giorniHtml = giorni.map(function (k) {
    const d = nodiGiorno(k);
    const voci = d.placed.filter(function (e) { return e.tipo !== 'pasto'; }).concat(d.tray);
    const dt = new Date(k + 'T12:00:00');
    const righe = voci.map(function (e) {
      const ar = areaById(e.areaId), fatto = e.tipo === 'azione' ? e.done : e.fatto;
      const az = e.tipo === 'azione';
      return '<div class="se-riga' + (fatto ? ' fatta' : '') + (az ? '' : ' abit') + '" style="--c-area:' + LM.coloreArea(ar) + '"' +
        (az ? ' data-drag-az="' + e.id + '" data-dur="' + (e.dur || 30) + '"' : '') + '>' +
        '<span class="se-ora">' + (e.ora ? esc(e.ora) : '') + '</span>' +
        '<button class="se-apri" data-se-' + (az ? 'az' : 'ab') + '="' + e.id + '" data-se-k="' + k + '">' +
        (az ? '<span class="se-segno"></span>' : '<span class="se-segno-ab">' + ICO('refresh', 13) + '</span>') + '<span class="se-nome">' + esc(e.testo) + '</span></button>' +
        (az && !fatto ? '<button class="sp-link se-sposta" data-se-sposta="' + e.id + '">Sposta</button>' : '') +
        '</div>';
    }).join('');
    return '<section class="se-giorno' + (k === oggi ? ' oggi' : '') + (k < oggi ? ' passato' : '') + '" id="se-' + k + '">' +
      '<button class="se-testa" data-se-apri="' + k + '"><b>' + (NOMI[dt.getDay()] || '') + ' ' + dt.getDate() + '</b>' +
      (k === oggi ? '<span class="se-oggi">Oggi</span>' : '') + ICO('chevronGiu', 13) + '</button>' +
      (righe ? '<div class="se-lista">' + righe + '</div>' : '<div class="se-vuoto">Libero</div>') + '</section>';
  }).join('');
  container.innerHTML = orizzNav('settimana', presa(giorni[0]), presa(giorni[6])) +
    '<div class="se-striscia">' +
    (spostata
      ? '<div class="me-modo">' + ICO('calendar', 15) + '<span>Scegli il giorno in cui spostare <b>' + esc(spostata.testo) + '</b></span><button class="sp-link" id="se-annulla">Annulla</button></div>'
      : '<div class="se-somma"><b>' + fatteSett + '</b> di ' + totSett + ' fatte questa settimana</div>') +
    '<div class="se-giorni">' + striscia + '</div></div>' +
    '<div class="se-agenda">' + giorniHtml + '</div>';
  wireOrizzNav(container, 'settimana');
  function ridisegna(): void { montaSettimana(container); aggiornaNav(); }
  container.querySelectorAll<HTMLElement>('[data-se-g]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = comeGiorno(b.getAttribute('data-se-g') || '');
      if (settSposta) {
        const id = settSposta; settSposta = null;
        if (LM.spostaAzione(id, k)) { toast('Attività spostata a ' + etichettaGiorno(k).toLowerCase(), 0, 'calendar'); suona('leggero'); }
        ridisegna(); return;
      }
      const sez = document.getElementById('se-' + k);
      if (sez) window.scrollTo({ top: sez.getBoundingClientRect().top + window.scrollY - 200, behavior: 'smooth' });
    });
  });
  container.querySelectorAll<HTMLElement>('[data-se-sposta]').forEach(function (b) {
    b.addEventListener('click', function () { settSposta = b.getAttribute('data-se-sposta'); ridisegna(); });
  });
  const ann = container.querySelector<HTMLElement>('#se-annulla');
  if (ann) ann.addEventListener('click', function () { settSposta = null; ridisegna(); });
  container.querySelectorAll<HTMLElement>('[data-se-apri]').forEach(function (b) {
    b.addEventListener('click', function () { setOrizzonte('giorno', comeGiorno(b.getAttribute('data-se-apri') || '')); });
  });
  container.querySelectorAll<HTMLElement>('[data-se-az], [data-se-ab]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = comeGiorno(b.getAttribute('data-se-k') || '');
      const az = b.getAttribute('data-se-az');
      apriItemGiornata(k, az || b.getAttribute('data-se-ab') || '', az ? 'azione' : 'abitudine', ridisegna, k <= oggi);
    });
  });
  abilitaTrascina(container, spostaSuGiorno);
}

function montaSettimanaGriglia(container: HTMLElement): void {
  var lunedi = LM.weekKey(schermo.giornataAncora);
  var giorni = []; for (var i = 0; i < 7; i++) giorni.push(LM.addDays(lunedi, i));
  var oggi = LM.todayKey();
  var nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  var d0 = nodiGiorno(oggi);
  var pxh = 42;
  var bed0 = d0.sleep <= d0.wake ? d0.sleep + 1440 : d0.sleep; // a letto dopo mezzanotte
  var gs = Math.floor(d0.wake / 60) * 60, ge = Math.ceil(bed0 / 60) * 60; if (ge <= gs) ge = gs + 60;
  var railLines = '';
  for (var hh = gs; hh <= ge; hh += 60) railLines += '<div class="wk-rail-h" style="top:' + ((hh - gs) / 60 * pxh) + 'px">' + fmtMin(hh) + '</div>';
  var Hs = (ge - gs) / 60 * pxh;

  var cols = giorni.map(function (k) {
    var dk = nodiGiorno(k);
    var scad = LM.snapshot().backlog.filter(function (b) { return b.scadenza === k; });
    var untimed = dk.tray.length ? '<span class="wk-untimed" title="' + dk.tray.length + ' senza orario">' + dk.tray.length + ' senza ora</span>' : '';
    var scadHtml = scad.length ? '<div class="wk-scad" title="scadenze">' + ICO('scadenza', 11) + ' ' + scad.length + '</div>' : '';
    var grid = htmlTimeGrid(dk, { pxh: pxh, rail: false, mini: true, nowMin: k === oggi ? nowMin : null });
    var lab = LM.weekdayShort(k); lab = lab.charAt(0).toUpperCase() + lab.slice(1);
    return '<div class="wk-col' + (k === oggi ? ' oggi' : '') + '" data-tl-giorno="' + k + '">' +
      '<div class="wk-col-head"><b>' + lab + '</b><span>' + LM.fmtShort(k) + '</span>' + untimed + scadHtml + '</div>' +
      grid + '</div>';
  }).join('');

  container.innerHTML = orizzNav('settimana', presa(giorni[0]), presa(giorni[6])) +
    '<div class="card"><div class="wk-wrap"><div class="wk-rail" style="height:' + Hs + 'px">' + railLines + '</div>' +
    '<div class="wk-cols">' + cols + '</div></div>' +
    '</div>';
  /* LE ORE STANNO SULLA LORO RIGA. Il margine della colonna delle ore era un
     numero fisso (44px) e le testate sono cresciute a tre righe: ogni ora
     finiva otto pixel sopra la sua linea, undici minuti. E un giorno con una
     scadenza abbassava solo la sua colonna. Adesso le testate sono alte tutte
     come la più alta, e le ore partono da dove parte la griglia. */
  const teste = Array.from(container.querySelectorAll<HTMLElement>('.wk-col-head'));
  const alta = Math.max.apply(null, teste.map(function (t) { return t.offsetHeight; }));
  teste.forEach(function (t) { t.style.height = alta + 'px'; });
  const ore = container.querySelector<HTMLElement>('.wk-rail'), prima = container.querySelector<HTMLElement>('.wk-col .tl-grid');
  if (ore && prima) ore.style.marginTop = (prima.getBoundingClientRect().top - (ore.parentElement || ore).getBoundingClientRect().top) + 'px';
  wireOrizzNav(container, 'settimana');
  celleGiorno(container);
  /* trascinare una cosa da un giorno all'altro: ripianificare la settimana
     muovendo i blocchi, senza aprire niente */
  abilitaTrascina(container, spostaSuGiorno);
}

/* LE CELLE DEI GIORNI, in settimana e in mese: si toccano per aprire quel
   giorno e si possono usare come bersaglio del trascinamento. Erano due
   blocchi identici a settanta righe di distanza. */
function celleGiorno(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('[data-tl-giorno]').forEach(function (el) {
    const k = el.getAttribute('data-tl-giorno');
    if (!k) return;
    el.addEventListener('click', function () { setOrizzonte('giorno', comeGiorno(k)); });
    el.setAttribute('data-drop-giorno', k);
  });
}
/* e cosa fare quando si lascia: idem, era scritto due volte */
function spostaSuGiorno(id: string, bersaglio: HTMLElement, _x?: number, y?: number): void {
  const quale = bersaglio.getAttribute('data-drop-giorno');
  if (!quale) return;
  if (id.indexOf('ab:') === 0) {
    const parti = id.split(':'), hid = parti[1] || '', da = parti[2] || '';
    const gr = bersaglio.querySelector<HTMLElement>('[data-pxh]') || bersaglio.closest<HTMLElement>('[data-pxh]');
    if (quale !== da || !gr || y == null) { toast('Di un’abitudine puoi cambiare solo l’ora, non il giorno.', 0, 'calendar'); return; }
    const gs0 = +(gr.getAttribute('data-gs') || ''), px0 = +(gr.getAttribute('data-pxh') || '');
    const rr = gr.getBoundingClientRect();
    if (isNaN(gs0) || !px0) return;
    const m0 = Math.max(0, Math.round((gs0 + (y - rr.top) / px0 * 60) / 15) * 15) % 1440;
    LM.spostaAbitudineIlGiorno(hid, comeGiorno(quale), comeOra(fmtMin(m0)));
    toast(etichettaGiorno(comeGiorno(quale)) + ', ' + fmtMin(m0), 0, 'clock');
    disegnaOrizzonte(); aggiornaNav();
    return;
  }
  const g = comeGiorno(quale);
  /* nella settimana il giorno ha la sua griglia delle ore: lasciando la
     cosa a un'altezza le si dà anche l'orario, come nel giorno */
  const griglia = bersaglio.querySelector<HTMLElement>('[data-pxh]') || bersaglio.closest<HTMLElement>('[data-pxh]');
  let ora = '';
  if (griglia && y != null) {
    const gs = +(griglia.getAttribute('data-gs') || ''), pxh = +(griglia.getAttribute('data-pxh') || '');
    const r = griglia.getBoundingClientRect();
    if (!isNaN(gs) && pxh && y >= r.top && y <= r.bottom) {
      ora = fmtMin((Math.max(0, Math.round((gs + (y - r.top) / pxh * 60) / 15) * 15)) % 1440);
      LM.setOraAzione(id, comeOra(ora));
    }
  }
  if (!LM.spostaAzione(id, g) && !ora) return;
  toast('Attività spostata a ' + etichettaGiorno(g).toLowerCase() + (ora ? ', ' + ora : ''), 0, 'calendar');
  disegnaOrizzonte(); aggiornaNav();
}

/* --- Mese: calendario con indicatori di attività e scadenze --- */
/* IL MESE: un cerchio per giorno che si riempie con quello che hai fatto,
   e sotto le cose del giorno che tocchi. Per spostare una cosa si preme
   «Sposta» e poi si tocca il giorno d'arrivo: niente da trascinare sotto il
   dito, e si vede sempre cosa si sta spostando. */
let meseSel: Giorno | null = null;
let meseSposta: string | null = null;
function anelloGiorno(quota: number, num: number, cls: string): string {
  const r = 15, c = 2 * Math.PI * r, q = Math.max(0, Math.min(1, quota));
  return '<svg class="me-anello ' + cls + '" viewBox="0 0 36 36" aria-hidden="true">' +
    '<circle cx="18" cy="18" r="' + r + '" class="me-anello-fondo"/>' +
    (q > 0 ? '<circle cx="18" cy="18" r="' + r + '" class="me-anello-pieno" stroke-dasharray="' + (c * q).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 18 18)"/>' : '') +
    '<text x="18" y="18" dy=".35em" text-anchor="middle">' + num + '</text></svg>';
}
export function montaMese(container: HTMLElement): void {
  const p = schermo.giornataAncora.split('-');
  const anno = +(p[0] || 0), mese = +(p[1] || 1) - 1;
  const primo = new Date(anno, mese, 1);
  const inizio = new Date(anno, mese, 1 - ((primo.getDay() + 6) % 7));
  const oggi = LM.todayKey();
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const s = LM.snapshot();
  const prefisso = anno + '-' + ('0' + (mese + 1)).slice(-2);
  if (!meseSel || meseSel.slice(0, 7) !== prefisso) meseSel = oggi.slice(0, 7) === prefisso ? oggi : comeGiorno(prefisso + '-01');
  const sel: Giorno = meseSel;
  let attivi = 0, fatteMese = 0;
  let celle = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(inizio.getFullYear(), inizio.getMonth(), inizio.getDate() + i);
    if (i >= 35 && d.getMonth() !== mese) break;
    const k = LM.dayKey(d);
    const fuori = d.getMonth() !== mese;
    const az = LM.azioniDelGiorno(k);
    const ab = s.abitudini.filter(function (h) { return LM.abitudinePrevista(h, k); });
    const tot = az.length + ab.length;
    const fatte = az.filter(function (a) { return a.done; }).length + ab.filter(function (h) { return h.fatti[k]; }).length;
    if (!fuori) { fatteMese += az.filter(function (a) { return a.done; }).length; if (LM.giornoAttivo(k)) attivi++; }
    const daFare = az.filter(function (a) { return !a.done; });
    const punti = daFare.slice(0, 3).map(function (a) { return '<i style="background:' + LM.coloreArea(areaById(a.areaId)) + '"></i>'; }).join('');
    const scad = s.backlog.some(function (b) { return b.scadenza === k; });
    const cls = (k === oggi ? 'oggi' : '') + (k > oggi ? ' futuro' : '');
    celle += '<button class="me-g' + (fuori ? ' fuori' : '') + (k === sel ? ' sel' : '') + (meseSposta ? ' bersaglio' : '') + '" data-me-g="' + k + '"' +
      ' aria-label="' + LM.weekdayShort(k) + ' ' + LM.fmtShort(k) + (tot ? ', ' + fatte + ' di ' + tot + ' fatte' : '') + '">' +
      anelloGiorno(k > oggi || !tot ? 0 : fatte / tot, d.getDate(), cls) +
      '<span class="me-punti">' + punti + (scad ? '<b></b>' : '') + '</span></button>';
  }
  const dowh = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(function (x) { return '<span>' + x + '</span>'; }).join('');

  /* le cose del giorno scelto */
  const azSel = LM.azioniDelGiorno(sel);
  const abSel = s.abitudini.filter(function (h) { return LM.abitudinePrevista(h, sel); });
  const spostata = meseSposta ? s.azioni.find(function (a) { return a.id === meseSposta; }) : null;
  const righe = abSel.map(function (h) {
    const ar = areaById(h.areaId), o = LM.oraAbitudine(h, sel);
    return { ora: o || '', html: '<div class="lista-riga me-riga' + (h.fatti[sel] ? ' fatta' : '') + '">' +
      '<button class="lista-apri" data-me-ab="' + h.id + '"><span class="me-pallino abit" style="--c-area:' + LM.coloreArea(ar) + '"></span>' +
      '<span class="lista-corpo"><span class="lista-tit">' + esc(h.testo) + '</span><span class="lista-sub">' + ICO('refresh', 11) + ' Abitudine' + (o ? ' · ' + o : '') + '</span></span></button></div>' };
  }).concat(azSel.map(function (a) {
    const ar = areaById(a.areaId);
    return { ora: a.ora || '', html: '<div class="lista-riga me-riga' + (a.done ? ' fatta' : '') + '">' +
      '<button class="lista-apri" data-me-az="' + a.id + '"><span class="me-pallino" style="--c-area:' + LM.coloreArea(ar) + '"></span>' +
      '<span class="lista-corpo"><span class="lista-tit">' + esc(a.testo) + '</span><span class="lista-sub">' + esc(ar.nome) + (a.ora ? ' · ' + a.ora : '') + '</span></span></button>' +
      (a.done ? '' : '<button class="sp-link me-sposta" data-me-sposta="' + a.id + '">Sposta</button>') + '</div>' };
  })).sort(function (x, y) { return (x.ora || '99') < (y.ora || '99') ? -1 : (x.ora || '99') > (y.ora || '99') ? 1 : 0; })
    .map(function (x) { return x.html; }).join('');

  container.innerHTML = orizzNav('mese', schermo.giornataAncora, null, (MESI[mese] || '') + ' ' + anno) +
    (spostata
      ? '<div class="me-modo">' + ICO('calendar', 15) + '<span>Scegli il giorno in cui spostare <b>' + esc(spostata.testo) + '</b></span><button class="sp-link" id="me-annulla">Annulla</button></div>'
      : '<div class="me-somma"><span><b>' + attivi + '</b> giorni attivi</span><span><b>' + fatteMese + '</b> attività fatte</span></div>') +
    '<div class="card me-carta"><div class="me-dow">' + dowh + '</div><div class="me-griglia">' + celle + '</div></div>' +
    '<div class="me-giorno"><div class="me-giorno-testa"><h2>' + esc(etichettaGiorno(sel)) + '</h2>' +
    '<button class="sp-link" id="me-apri">Apri il giorno ' + ICO('chevronGiu', 13) + '</button></div>' +
    (righe ? '<div class="lista">' + righe + '</div>' : '<div class="me-vuoto">Nessuna attività in programma.</div>') + '</div>';
  wireOrizzNav(container, 'mese');
  function ridisegna(): void { montaMese(container); aggiornaNav(); }
  container.querySelectorAll<HTMLElement>('[data-me-g]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = comeGiorno(b.getAttribute('data-me-g') || '');
      /* UN GIORNO GRIGIO PORTA AL SUO MESE. Le caselle del mese prima e di
         quello dopo sono toccabili, ma la scelta si rimetteva al primo del
         mese che si stava guardando (vedi sopra: un giorno scelto fuori dal
         mese mostrato non vale): toccavi il primo di ottobre guardando
         settembre e ti trovavi il primo di settembre, senza un perché.
         Adesso il mese si sposta su quel giorno, e il giorno resta quello. */
      if (k.slice(0, 7) !== prefisso) schermo.giornataAncora = k;
      if (meseSposta) {
        const id = meseSposta; meseSposta = null;
        if (LM.spostaAzione(id, k)) { toast('Attività spostata a ' + etichettaGiorno(k).toLowerCase(), 0, 'calendar'); suona('leggero'); }
        meseSel = k; ridisegna(); return;
      }
      meseSel = k; ridisegna();
    });
  });
  container.querySelectorAll<HTMLElement>('[data-me-sposta]').forEach(function (b) {
    b.addEventListener('click', function () { meseSposta = b.getAttribute('data-me-sposta'); ridisegna(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });
  const ann = container.querySelector<HTMLElement>('#me-annulla');
  if (ann) ann.addEventListener('click', function () { meseSposta = null; ridisegna(); });
  const apri = container.querySelector<HTMLElement>('#me-apri');
  if (apri) apri.addEventListener('click', function () { setOrizzonte('giorno', sel); });
  container.querySelectorAll<HTMLElement>('[data-me-az]').forEach(function (b) {
    b.addEventListener('click', function () { apriItemGiornata(sel, b.getAttribute('data-me-az') || '', 'azione', ridisegna, sel <= oggi); });
  });
  container.querySelectorAll<HTMLElement>('[data-me-ab]').forEach(function (b) {
    b.addEventListener('click', function () { apriItemGiornata(sel, b.getAttribute('data-me-ab') || '', 'abitudine', ridisegna, sel <= oggi); });
  });
}

/* L'ANNO: dodici mesi piccoli, come il calendario del telefono. Ogni giorno
   è un quadratino che si accende con quanto hai fatto; toccando un mese
   ci si entra. */
export function montaAnno(container: HTMLElement): void {
  const anno = +(schermo.giornataAncora.split('-')[0] || 0);
  const s = LM.snapshot();
  const oggi = LM.todayKey();
  const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
  let attivi = 0, maxXp = 1, xpAnno = 0;
  for (let k = comeGiorno(anno + '-01-01'); +(k.split('-')[0] || 0) === anno; k = LM.addDays(k, 1)) {
    const v = s.xpPerGiorno[k] || 0; xpAnno += v; if (v > maxXp) maxXp = v; if (LM.giornoAttivo(k)) attivi++;
  }
  const azFatte = s.azioni.filter(function (a) { return a.done && a.data.slice(0, 4) === '' + anno; }).length;
  let mesiHtml = '';
  for (let m = 0; m < 12; m++) {
    const primo = new Date(anno, m, 1), giorniMese = new Date(anno, m + 1, 0).getDate();
    let celle = '';
    for (let v = 0; v < (primo.getDay() + 6) % 7; v++) celle += '<i class="vuota"></i>';
    let attiviMese = 0;
    for (let g = 1; g <= giorniMese; g++) {
      const k = comeGiorno(anno + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + g).slice(-2));
      const xp = s.xpPerGiorno[k] || 0;
      const liv = xp <= 0 ? 0 : Math.min(4, Math.ceil(xp / maxXp * 4));
      if (LM.giornoAttivo(k)) attiviMese++;
      celle += '<i class="l' + liv + (k === oggi ? ' oggi' : '') + (k > oggi ? ' poi' : '') + '"></i>';
    }
    const ora = oggi.slice(0, 7) === anno + '-' + ('0' + (m + 1)).slice(-2);
    mesiHtml += '<button class="an-mese' + (ora ? ' ora' : '') + '" data-an-mese="' + m + '">' +
      '<span class="an-mese-testa"><b>' + MESI[m] + '</b>' + (attiviMese ? '<small>' + attiviMese + '</small>' : '') + '</span>' +
      '<span class="an-mese-griglia">' + celle + '</span></button>';
  }
  const scad = s.backlog.filter(function (b) { return b.scadenza && b.scadenza.slice(0, 4) === '' + anno; })
    .sort(function (a, b) { return (a.scadenza || '') < (b.scadenza || '') ? -1 : 1; });
  const scadHtml = scad.map(function (b) {
    const ar = areaById(b.areaId);
    const si = scadInfo(presa(b.scadenza));
    return '<div class="an-scad"><span class="scad-badge ' + si.cls + '">' + LM.fmtShort(presa(b.scadenza)) + '</span>' +
      '<span class="scad-testo">' + esc(b.testo) + '</span>' + segnoArea(ar, 13, 'tl-tag') + '</div>';
  }).join('');

  container.innerHTML = orizzNav('anno', schermo.giornataAncora, null, '' + anno) +
    '<div class="an-numeri"><span><b>' + attivi + '</b>giorni attivi</span><span><b>' + azFatte + '</b>attività fatte</span><span><b>' + xpAnno + '</b>punti</span></div>' +
    '<div class="an-mesi">' + mesiHtml + '</div>' +
    (scad.length ? '<div class="card mt"><h2>' + ICO('scadenza', 15) + ' Scadenze</h2><div class="an-scad-lista mt-s">' + scadHtml + '</div></div>' : '');
  wireOrizzNav(container, 'anno');
  container.querySelectorAll<HTMLElement>('[data-an-mese]').forEach(function (b) {
    b.addEventListener('click', function () {
      const m = +(b.getAttribute('data-an-mese') || 0);
      setOrizzonte('mese', comeGiorno(anno + '-' + ('0' + (m + 1)).slice(-2) + '-01'));
    });
  });
}
