/* LA GIORNATA, ora per ora, e il passaggio fra giorno, settimana, mese e anno. */
import { LM } from '../../dati/dati';
import { abilitaTrascina } from '../../gesti/trascina';
import { ICO } from '../../grafica/icone';
import { presa } from '../../tipi/presa';
import { giorno as comeGiorno, ora as comeOra } from '../../tipi/stato';
import type { Giorno, Ora, Pasto } from '../../tipi/stato';
import { animaIngresso, apriSheet, chiudiSheet, titoloSheetModificabile } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { conAnnulla, feedbackSpunta, toast } from '../messaggi';
import { aggiornaNav } from '../navigazione';
import { campo, campoSe, esc } from '../nodi';
import { areaById, etichetta, rigaAggiunta, segnoArea, selectAree, wireRigaAggiunta } from '../righe';
import { schermo } from '../stato';
import type { Disposto, NodiDelGiorno, Nodo, OpzGriglia, Orizzonte } from '../stato';
import { etichettaGiorno, fmtMin, fmtOre } from '../tempo';
import { apriDettaglioAbitudine } from './abitudini';
import { mettiDiarioCerca, mettiDiarioDa, mettiDiarioGiorni, mettiDiarioTutto } from './diario';
import { montaAnno, montaMese, montaSettimana } from './settimana-mese-anno';

/* ============================================================
   LA GIORNATA — timeline (sonno, pasti, abitudini, azioni)
   Rende visibile come è divisa la giornata: utile a chi fatica a
   percepire il tempo (Barkley 1997) e scarica dalla mente il "quando"
   (Risko & Gilbert 2016). Un solo componente, mostrato dove preferisci.
   ============================================================ */

export function minOf(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const p = String(hhmm).split(':');
  return (+(p[0] || 0)) * 60 + (+(p[1] || 0));
}
/* L'ORA DI UN RITMO C'È SEMPRE. `RITMO_DEFAULT` la mette e `normalizza` la
   difende, quindi `minOf` su quella non torna mai niente. Questa funzione dice
   quel «sempre» una volta, invece di far controllare il niente a ogni conto
   della griglia — e se un giorno un ritmo arrivasse senza sveglia, la
   mezzanotte è la risposta meno sorprendente di un asse che collassa. */
function minDi(o: Ora): number { return minOf(o) ?? 0; }

/* scaletta di durate ampia: dai 5 minuti (una micro-azione per partire) alle
   8 ore (una giornata di lavoro), così nessuno deve arrotondare per forza */
export const DURATE: { v: number | ''; t: string }[] = [{ v: '', t: 'Nessuna' },
  { v: 5, t: '5 min' }, { v: 10, t: '10 min' }, { v: 15, t: '15 min' }, { v: 20, t: '20 min' },
  { v: 25, t: '25 min' }, { v: 30, t: '30 min' }, { v: 45, t: '45 min' }, { v: 60, t: '1 h' },
  { v: 90, t: '1 h 30' }, { v: 120, t: '2 h' }, { v: 150, t: '2 h 30' }, { v: 180, t: '3 h' },
  { v: 240, t: '4 h' }, { v: 300, t: '5 h' }, { v: 360, t: '6 h' }, { v: 480, t: '8 h' }];

/* orizzonte della pagina "Giornata" e giorno/settimana/mese di riferimento */
let giornataSonnoAperto = false;  /* pannello sonno/pasti in cima alla pagina Giornata */
/* dopo «rimanda», le riunioni da decidere di quel giorno (e quella di cui si
   sta scegliendo il giorno) */
let riunioniAperte: Giorno | null = null;
let riunioneSposta: string | null = null;
/* C'era anche un `giornataPopVista` ('vista' | 'modifica') per il pop-up su
   schermo stretto: dichiarato e mai letto, in tutta la vita del file. Il
   pop-up si apre già in modifica. */

/* eventi di un giorno qualsiasi (per giorno/settimana/mese) */
export function nodiGiorno(k: Giorno): NodiDelGiorno {
  k = k || LM.todayKey();
  var s = LM.load();
  var r = LM.ritmoDi(k);
  var isToday = k === LM.todayKey();
  const placed: Nodo[] = [], tray: Nodo[] = [];
  (r.pasti || []).forEach(function (p) {
    /* `fatto` arriva dal resoconto della sera: un pasto saltato non ha
       occupato tempo, quindi dalla giornata sparisce. Il dato resta nel
       registro, che è dove lo si legge e dove lo si può cambiare. */
    if (p.fatto === false) return;
    if (p.ora) placed.push({ tipo: 'pasto', min: minOf(p.ora), ora: p.ora, dur: p.durata || 30, nome: p.nome, pastoId: p.id, fatto: p.fatto ?? undefined, icona: /colaz|coffee|breakfast/i.test((p.id || '') + ' ' + p.nome) ? 'coffee' : 'utensils' });
  });
  s.abitudini.forEach(function (h) {
    if (!LM.abitudinePrevista(h, k)) return;
    const oraH = LM.oraAbitudine(h, k);
    const e: Nodo = { tipo: 'abitudine', min: minOf(oraH), ora: oraH, dur: h.durata || null, id: h.id, testo: h.testo, areaId: h.areaId, fatto: !!h.fatti[k], streak: isToday ? LM.streakAbitudine(h) : 0 };
    (e.min == null ? tray : placed).push(e);
  });
  LM.azioniDelGiorno(k).forEach(function (a) {
    const e: Nodo = { tipo: 'azione', min: minOf(a.ora), ora: a.ora, dur: a.durata || null, id: a.id, testo: a.testo, areaId: a.areaId, mit: a.mit, done: a.done, mancata: a.mancata || null, passoDi: a.passoDi, esterno: a.esterno ? a.esterno.prov : undefined };
    (e.min == null ? tray : placed).push(e);
  });
  /* qui dentro l'ora c'è per costruzione: chi non ce l'ha è finito nel
     vassoio due righe sopra */
  placed.sort(function (a, b) { return (a.min ?? 0) - (b.min ?? 0); });
  /* wake = risveglio di stamattina (inizio della veglia); sleep = fine della
     giornata sul grafico = ora di andare a letto della ROUTINE (stanotte è un
     piano, non un fatto). sonno/sveglia restano i valori registrati (il
     resoconto della notte passata) per il pannello e per "quanto ho dormito". */
  return { k: k, isToday: isToday, wake: minDi(r.sveglia), sleep: minDi(r.sonnoRoutine), sveglia: r.sveglia, sonno: r.sonno, sonnoRoutine: r.sonnoRoutine, pasti: r.pasti, dalRegistro: r.dalRegistro, placed: placed, tray: tray };
}
function nodiGiornata(): NodiDelGiorno { return nodiGiorno(LM.todayKey()); }

/* dispone i blocchi che si sovrappongono in colonne affiancate */
function disponiBlocchi(placed: Nodo[]): Disposto[] {
  /* qui arrivano solo i nodi PIAZZATI, cioè quelli che hanno un'ora:
     `nodiGiorno` manda gli altri nel vassoio. `?? 0` è quel confine. */
  const items: Disposto[] = placed.map(function (e) {
    const st = e.min ?? 0;
    return { e: e, start: st, end: st + (e.dur || 30) };
  });
  items.sort(function (a, b) { return a.start - b.start || a.end - b.end; });
  const gruppi: Disposto[][] = [];
  let cur: Disposto[] = [], curEnd = -1;
  items.forEach(function (it) {
    if (cur.length && it.start >= curEnd) { gruppi.push(cur); cur = []; curEnd = -1; }
    cur.push(it); curEnd = Math.max(curEnd, it.end);
  });
  if (cur.length) gruppi.push(cur);
  gruppi.forEach(function (g) {
    const cols: number[] = [];
    g.forEach(function (it) {
      let piazzato = false;
      for (let c = 0; c < cols.length; c++) {
        if (it.start >= (cols[c] ?? 0)) { cols[c] = it.end; it.col = c; piazzato = true; break; }
      }
      if (!piazzato) { it.col = cols.length; cols.push(it.end); }
    });
    g.forEach(function (it) { it.ncols = cols.length; });
  });
  return items;
}

/* griglia oraria con blocchi che occupano il tempo (durata) */
export function htmlTimeGrid(d: NodiDelGiorno, opzioni?: OpzGriglia): string {
  const opts: OpzGriglia = opzioni || {};
  const pxh = opts.pxh || 56;
  /* Finestra di veglia. sonno = ora di andare a letto, sveglia = risveglio.
     Se si va a letto dopo mezzanotte (bed <= wake) la notte scavalla le 24h,
     così l'asse resta monotòno invece di collassare/andare in negativo. */
  const wake = d.wake;
  let bed = d.sleep;
  if (bed <= wake) bed += 1440;
  /* minuto "effettivo" sull'asse: i blocchi alle prime ore, quando si è
     svegli oltre mezzanotte, vanno nella coda notturna (+24h). */
  function em(min: number | null): number | null { return (min != null && bed > 1440 && min < wake) ? min + 1440 : min; }
  /* La finestra deve contenere il sonno E ogni blocco piazzato: così nessun
     elemento finisce fuori dalla griglia a coprire il resto della pagina. */
  let lo = wake, hi = bed;
  d.placed.forEach(function (b) {
    const st = em(b.min); if (st == null) return;
    const en = st + (b.dur || 30);
    if (st < lo) lo = st;
    if (en > hi) hi = en;
  });
  const gs = Math.floor(lo / 60) * 60;
  let ge = Math.ceil(hi / 60) * 60;
  if (ge <= gs) ge = gs + 60;
  const H = (ge - gs) / 60 * pxh;
  function y(m: number): number { return (m - gs) / 60 * pxh; }
  let lines = '';
  for (let h = gs; h <= ge; h += 60) lines += '<div class="tl-hr" style="top:' + y(h) + 'px">' + (opts.rail === false ? '' : '<span class="tl-hr-eti">' + fmtMin(h) + '</span>') + '</div>';
  let shade = '';
  /* Nella pagina la riga in cima alla scheda dice già «23:30→07:30 · 8h»:
     ripeterlo dentro la fascia tratteggiata era lo stesso dato due volte a
     quaranta pixel di distanza. Nel pop-up quella riga non c'è, e qui serve. */
  const sonnoLbl = (opts.mini || opts.senzaEtichettaSonno) ? '' : '<span class="tl-sleep-lbl">' + ICO('bed', 11) + ' ' + fmtOre(LM.minutiSonno(d.k)) + '</span>';
  if (wake > gs) shade += '<div class="tl-sleep" style="top:0;height:' + y(wake) + 'px">' + sonnoLbl + '</div>';
  if (bed < ge) shade += '<div class="tl-sleep" style="top:' + y(bed) + 'px;height:' + (H - y(bed)) + 'px">' + (wake > gs ? '' : sonnoLbl) + '</div>';
  const blocks = disponiBlocchi(d.placed).map(function (it) {
    const e = it.e, dur = e.dur || 30;
    const top = y(em(e.min) ?? 0), hgt = Math.max(opts.mini ? 15 : 24, dur / 60 * pxh - 2);
    const quante = it.ncols || 1;
    const w = 100 / quante, left = (it.col || 0) * w;
    var pos = 'top:' + top + 'px;height:' + hgt + 'px;left:calc(' + left + '% + 1px);width:calc(' + w + '% - 3px)';
    /* QUANTE RIGHE CI STANNO DAVVERO. Nella settimana il titolo va a capo, e
       il numero di righe permesse era tre per tutti — ma il blocco e' alto
       quanto DURA l'impegno, e mezz'ora puo' valere trenta pixel. Tre righe
       in trenta pixel non ci stanno: la seconda restava tagliata a meta'
       altezza, e con il contenuto centrato usciva anche da sopra.
       Il conto lo puo' fare solo chi l'altezza ce l'ha in mano:
         · 11px di corpo per 1.12 di interlinea = 12.32px a riga;
         · 6px se ne vanno in cornice — 1+1 di bordo e 2+2 di imbottitura
           (nella colonna della settimana l'imbottitura resta anche sui
           blocchi bassi: `.wk-col .tl-blk` batte `.tl-blk-corto`).
       Se non ne sta dentro nemmeno una, il titolo non si scrive affatto:
       nove pixel di lettere tagliate sotto la linea di base si leggono
       peggio di una barra colorata, e il nome resta comunque nel
       suggerimento e toccando il giorno. `prove/design/disegno.js` tiene fermi
       questi numeri: se cambia il corpo o l'interlinea, va rosso. */
    var righe = opts.mini ? Math.floor((hgt - 6) / 12.32) : -1;
    if (righe >= 1) pos += ';--righe:' + righe;
    if (e.tipo === 'pasto') {
      return '<div class="tl-blk tl-blk-pasto' + (e.fatto === false ? ' saltato' : '') + '" style="' + pos + '"' +
        (e.fatto === false ? ' title="' + esc(e.nome) + ': saltato"' : '') + '>' +
        ICO(e.icona || 'utensils', 13) + (opts.mini ? '' : '<span class="tl-blk-t">' + esc(e.nome) + '</span>') + '</div>';
    }
    var ar = areaById(e.areaId), col = LM.coloreArea(ar);
    var fatto = e.tipo === 'azione' ? e.done : e.fatto;
    var attr = e.tipo === 'azione' ? 'data-tl-az="' + e.id + '"' : 'data-tl-ab="' + e.id + '"';
    /* un blocco più basso di un dito non può ospitare una spunta: si
       segna come «basso» e col tocco la spunta sparisce (si apre la
       scheda del blocco, dove «Fatto» è grande quanto serve) */
    var basso = hgt < 46;
    /* QUANTO CI STA DENTRO UN BLOCCO. Il titolo vuole quattordici pixel, la
       riga dell'orario tredici, e sopra e sotto ce ne sono tre di
       imbottitura: trentaquattro in tutto. Il blocco però è alto quanto
       DURA, e su una giornata intera in mezzo schermo un'ora sta in
       diciotto pixel — un impegno di un'ora e mezza ne vale ventisette, e
       là dentro le due righe non ci stanno. Il contenuto è centrato, quindi
       quello che avanza esce da sopra E da sotto e il ritaglio lo taglia a
       metà altezza: il titolo appariva mozzato per il lungo, con solo la
       metà bassa delle lettere. Sembrava un difetto del bordo, ed era una
       riga di troppo.
       Sotto i trentotto pixel l'orario se ne va (sta già scritto a
       sinistra, sul righello delle ore); sotto i ventiquattro anche
       l'imbottitura, perché una lettera intera vale più di due pixel di
       aria. */
    var corto = hgt < 38;
    var check = (opts.spuntabile && !opts.mini) ? '<button class="tl-blk-check" ' + attr + ' aria-label="Fatto">' + ICO('check', 11) + '</button>' : '';
    /* nella pagina Giornata il blocco si tocca per modificarlo (orario,
       durata, area) in un pannellino: niente più lista doppia sotto. */
    var clic = opts.mini ? ' data-tl-giorno="' + d.k + '"'
      : (opts.interactive ? ' data-blk-' + (e.tipo === 'azione' ? 'az' : 'ab') + '="' + e.id + '"' : '');
    /* le azioni si trascinano: su un'altra ora (stesso giorno) o su un altro
       giorno nella vista settimana */
    /* Nella settimana i blocchi sono minuscoli: non c'è posto per un manico
       separato, quindi il blocco stesso fa da manico (data-manico su di sé).
       Così col dito si prende subito, senza che il browser rubi il gesto
       per selezionare il testo. */
    /* si trascinano anche le abitudini: cambia l'ora di QUEL giorno */
    clic += ' data-dur="' + (e.dur || 30) + '"';
    if (e.tipo === 'azione') clic += ' data-drag-az="' + e.id + '"' + (opts.mini ? ' data-manico' : '');
    else clic += ' data-drag-ab="' + e.id + '" data-drag-k="' + d.k + '"' + (opts.mini ? ' data-manico' : '');
    return '<div class="tl-blk tl-blk-att' + (e.tipo === 'abitudine' ? ' tl-blk-abit' : '') + (fatto ? ' fatta' : '') + (e.mancata ? ' mancata' : '') + (basso ? ' tl-blk-basso' : '') + (corto ? ' tl-blk-corto' : '') + (opts.interactive && !opts.mini ? ' tl-blk-clic' : '') + '"' + clic + ' style="' + pos + ';--c-area:' + col + '" title="' + esc(e.testo) + '">' +
      check + (!opts.mini && opts.interactive ? '<span class="manico" data-manico aria-hidden="true">' + ICO('presa', 13) + '</span>' : '') +
      (righe === 0 ? '' : '<span class="tl-blk-t">' + (e.mit ? ICO('star', 11) + ' ' : '') + (e.tipo === 'abitudine' && !opts.mini ? ICO('refresh', 11) + ' ' : '') + (e.esterno && !opts.mini ? ICO('calendarioCollegato', 11) + ' ' : '') + esc(e.testo) + '</span>') +
      (!corto && !opts.mini ? '<span class="tl-blk-ora">' + e.ora + '–' + fmtMin((e.min ?? 0) + dur) + '</span>' : '') + '</div>';
  }).join('');
  let now = '';
  if (opts.nowMin != null) {
    const nm = em(opts.nowMin) ?? 0;
    if (nm >= gs && nm <= ge) now = '<div class="tl-now-line" style="top:' + y(nm) + 'px"><span>' + fmtMin(opts.nowMin) + '</span></div>';
  }
  /* geometria salvata sull'elemento: permette di muovere la linea "adesso"
     in tempo reale senza ridisegnare tutta la griglia. data-adesso marca
     SOLO le griglie che rappresentano oggi (le altre non devono averla). */
  return '<div class="tl-grid' + (opts.mini ? ' tl-grid-mini' : '') + (opts.rail === false ? ' tl-grid-norail' : '') + '" style="height:' + H + 'px"' +
    (opts.nowMin != null ? ' data-adesso="1"' : '') +
    ' data-gs="' + gs + '" data-ge="' + ge + '" data-pxh="' + pxh + '" data-wake="' + wake + '" data-bed="' + bed + '">' +
    '<div class="tl-lines">' + lines + '</div>' +
    '<div class="tl-blocks">' + shade + blocks + now + '</div></div>';
}
/* muove la linea "adesso" in tutte le griglie di oggi (giorno e colonna di
   oggi nella settimana), senza ridisegnarle. */
export function aggiornaLineaGriglia(): void {
  /* la geometria è scritta sull'elemento da `htmlTimeGrid`: `+null` fa zero e
     `isNaN` due righe sotto ferma il giro, che è quello che faceva prima */
  const num = function (e: HTMLElement, nome: string) { return +(e.getAttribute(nome) || ''); };
  document.querySelectorAll<HTMLElement>('.tl-grid[data-adesso]').forEach(function (grid) {
    const gs = num(grid, 'data-gs'), ge = num(grid, 'data-ge'), pxh = num(grid, 'data-pxh');
    const wake = num(grid, 'data-wake'), bed = num(grid, 'data-bed');
    if (isNaN(gs) || isNaN(pxh)) return;
    const nn = new Date(); const now = nn.getHours() * 60 + nn.getMinutes();
    const nm = (bed > 1440 && now < wake) ? now + 1440 : now;
    let line = grid.querySelector<HTMLElement>('.tl-now-line');
    if (nm < gs || nm > ge) { if (line) line.remove(); return; }
    const top = (nm - gs) / 60 * pxh;
    if (!line) {
      line = document.createElement('div'); line.className = 'tl-now-line';
      line.innerHTML = '<span></span>'; presa(grid.querySelector<HTMLElement>('.tl-blocks')).appendChild(line);
    }
    line.style.top = top + 'px';
    presa(line.querySelector<HTMLElement>('span')).textContent = fmtMin(now);
  });
}

/* Pannellino per modificare UNA cosa della giornata (azione o abitudine):
   spuntala, dàlle un orario, una durata, un'area. Sostituisce la vecchia
   lista "Orari e durate" che raddoppiava tutto quello che era già nel grafico.
   onCambio() ridisegna la giornata dietro al pannello. */
/* il nome che si legge accanto al segno: Google, o Outlook per tutto quello
   che arriva da Microsoft (è il nome che la gente conosce) */
function nomeProvenienza(p: 'google' | 'microsoft'): string { return p === 'google' ? 'Google' : 'Outlook'; }

export function apriItemGiornata(k: Giorno, id: string, tipo: 'azione' | 'abitudine', onCambio?: () => void, spuntabileOpz?: boolean): void {
  const isAz = tipo === 'azione';
  const spuntabile = spuntabileOpz === undefined ? true : spuntabileOpz;
  const dd = nodiGiorno(k);
  const e = dd.placed.concat(dd.tray).find(function (x) { return x.id === id; });
  if (!e) return;
  /* il pannello ridisegna la giornata dietro di sé quando qualcosa cambia:
     senza `onCambio` non c'è niente da ridisegnare, e chiamarlo comunque
     voleva dire una funzione che non c'è */
  const ricarica = function () { if (onCambio) onCambio(); };
  void LM.coloreArea(areaById(e.areaId));
  const fatto = isAz ? e.done : e.fatto;
  const durOpt = DURATE.map(function (o) { return '<option value="' + o.v + '"' + ((e.dur || '') === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('');

  const html = '<div class="ig-ed">' +
    '<div class="abd-chi"><span>' + (isAz ? 'Attività' : ICO('refresh', 11) + ' Abitudine') + ' · ' + esc(etichettaGiorno(k)) + '</span>' +
      /* DA DOVE VIENE, detto con la parola e non solo col segno: qui si
         decide se spostarla, e spostarla qui la sposta anche nel calendario */
      (e.esterno ? '<span>' + ICO('calendarioCollegato', 11) + ' ' + nomeProvenienza(e.esterno) + '</span>' : '') +
      (fatto ? '<span class="abd-fatta">' + ICO('check', 13) + ' Fatta</span>' : '') + '</div>' +
    (spuntabile
      ? '<button class="btn btn-grande ' + (fatto ? 'btn-ghost' : 'btn-ok') + ' ig-fatto"><span class="ig-fatto-ico">' + ICO(fatto ? 'annulla' : 'check', 15) + '</span>' + (fatto ? 'Segna come da fare' : 'Fatto') + '</button>'
      : '') +
    '<div class="gr">' +
    '<label class="gr-riga" for="ig-ora"><span class="gr-eti">Ora</span><span class="gr-valori">' +
      /* la «x» sta DENTRO la pillola del valore, come il tasto che svuota
         un campo di ricerca: c'è solo quando c'è qualcosa da togliere */
      '<span class="gr-pillola' + (e.ora ? ' piena' : '') + '"><input type="time" class="gr-val" id="ig-ora" value="' + (e.ora || '') + '">' +
      (e.ora ? '<button class="gr-svuota ig-noora" aria-label="Rimuovi orario">' + ICO('x', 11) + '</button>' : '') + '</span></span></label>' +
    '<label class="gr-riga" for="ig-dur"><span class="gr-eti">Durata</span>' +
      '<span class="gr-pillola' + (e.dur ? ' piena' : '') + '"><select class="gr-val" id="ig-dur">' + durOpt + '</select>' +
      (e.dur ? '<button class="gr-svuota ig-nodur" aria-label="Rimuovi durata">' + ICO('x', 11) + '</button>' : '') + '</span></label>' +
    '<label class="gr-riga" for="ig-area"><span class="gr-eti">Area</span>' + selectAree('ig-area', e.areaId, 'Area', 'gr-val') + '</label>' +
    '</div>' +
    '<div class="gr ig-azioni">' +
    (isAz
      ? '<button class="gr-riga gr-agg ig-indietro">' + ICO('lista', 15) + (e.passoDi ? ' Rimuovi dal giorno' : ' Sposta in Da fare') + '</button>' +
        '<button class="gr-riga gr-agg gr-rosso ig-rimuovi">' + ICO('trash', 15) + ' Elimina</button>'
      : '<button class="gr-riga gr-agg ig-salta">' + ICO('x', 15) + ' Salta ' + esc(etichettaGiorno(k).toLowerCase()) + '</button>' +
        '<button class="gr-riga gr-agg gr-rosso ig-finequi">' + ICO('fineperiodo', 15) + ' Termina abitudine</button>' +
        '<button class="gr-riga gr-agg ig-vairituali">' + ICO('arrowRight', 15) + ' Apri abitudine</button>') +
    '</div>' +

    '</div>';
  apriSheet(esc(e.testo), html, function (root) {
    /* il nome si cambia toccandolo: è il titolo del foglio */
    titoloSheetModificabile(e.testo || '', function (v) {
      if (isAz) LM.modificaAzione(id, v); else LM.modificaAbitudine(id, { testo: v });
      e.testo = v;
      ricarica();
    });
    const bFatto = root.querySelector<HTMLElement>('.ig-fatto');
    if (bFatto) bFatto.addEventListener('click', function (ev) {
      if (isAz) feedbackSpunta(ev, LM.completaAzione(id), 'Attività completata.', 'check');
      else feedbackSpunta(ev, LM.completaAbitudine(id, k), 'Abitudine completata.', 'flame');
      chiudiSheet(); ricarica();
    });
    const ora = campo(root, '#ig-ora');
    ora.addEventListener('change', function () {
      const q = ora.value ? comeOra(ora.value) : null;
      if (isAz) LM.setOraAzione(id, q); else LM.modificaAbitudine(id, { ora: q });
      ricarica();
    });
    const dur = campo(root, '#ig-dur');
    dur.addEventListener('change', function () {
      const v = dur.value ? +dur.value : null;
      if (isAz) LM.setDurataAzione(id, v); else LM.modificaAbitudine(id, { durata: v });
      ricarica();
    });
    const area = campo(root, '#ig-area');
    area.addEventListener('change', function () {
      if (isAz) LM.cambiaAreaAzione(id, area.value); else LM.modificaAbitudine(id, { areaId: area.value });
      ricarica();
    });
    const noora = root.querySelector<HTMLElement>('.ig-noora');
    if (noora) noora.addEventListener('click', function () {
      const prima = e.ora;
      if (isAz) LM.setOraAzione(id, null); else LM.spostaAbitudineIlGiorno(id, k, '-');
      chiudiSheet(); ricarica();
      toast(isAz ? 'Orario rimosso.' : 'Orario rimosso. L’attività resta in Oggi.', 0, 'clock', { eti: 'Annulla', fai: function () {
        if (isAz) LM.setOraAzione(id, prima || null); else LM.spostaAbitudineIlGiorno(id, k, null);
        ricarica();
      } });
    });
    const nodur = root.querySelector<HTMLElement>('.ig-nodur');
    if (nodur) nodur.addEventListener('click', function () {
      const prima = e.dur;
      if (isAz) LM.setDurataAzione(id, null); else LM.modificaAbitudine(id, { durata: null });
      chiudiSheet(); ricarica();
      toast('Durata rimossa.', 0, 'durata', { eti: 'Annulla', fai: function () {
        if (isAz) LM.setDurataAzione(id, prima || null); else LM.modificaAbitudine(id, { durata: prima || null });
        ricarica();
      } });
    });
    const ind = root.querySelector<HTMLElement>('.ig-indietro');
    if (ind) ind.addEventListener('click', function () {
      LM.azioneInBacklog(id);
      toast(e.passoDi ? 'Passo rimosso dal giorno. Resta nel progetto.' : 'Attività spostata in «Da fare».', 0, 'lista');
      chiudiSheet(); ricarica();
    });
    const rim = root.querySelector<HTMLElement>('.ig-rimuovi');
    if (rim) rim.addEventListener('click', function () {
      conAnnulla('Attività rimossa da oggi.', 'trash', function () { LM.rimuoviAzione(id); });
      chiudiSheet(); ricarica();
    });
    const salta = root.querySelector<HTMLElement>('.ig-salta');
    if (salta) salta.addEventListener('click', function () {
      LM.saltaGiornoAbitudine(id, k);
      toast('Attività rimossa da questo giorno.', 0, 'x');
      chiudiSheet(); ricarica();
    });
    const fq = root.querySelector<HTMLElement>('.ig-finequi');
    if (fq) fq.addEventListener('click', function () {
      const hh = LM.load().abitudini.find(function (x) { return x.id === id; });
      LM.impostaPeriodoAbitudine(id, hh ? hh.da : null, k);
      toast('Abitudine terminata. I giorni completati restano nel Diario.', 0, 'fineperiodo');
      chiudiSheet(); ricarica();
    });
    const vai = root.querySelector<HTMLElement>('.ig-vairituali');
    if (vai) vai.addEventListener('click', function () { apriDettaglioAbitudine(id, ricarica); });
  });
}

function montaGiornata(container: HTMLElement, opzioni?: OpzGriglia): void {
  const opts: OpzGriglia = opzioni || {};
  const compact = !!opts.compact;
  const k = opts.giorno || LM.todayKey();
  const d = nodiGiorno(k);
  /* Tre modi: il passato si guarda, oggi si fa, il futuro si PIANIFICA.
     Nel futuro si può aggiungere/modificare/spostare, ma non spuntare:
     una cosa di domani non si può aver già fatta (falserebbe XP e serie). */
  const isFuturo = k > LM.todayKey();
  const interactive = true;                  /* si può sempre sistemare */
  const spuntabile = !isFuturo;              /* anche a posteriori, mai nel futuro */
  const now = new Date();
  const nowMin = d.isToday ? now.getHours() * 60 + now.getMinutes() : null;

  const vuota = !d.placed.length && !d.tray.length;

  /* Le cose SENZA orario non stanno sul grafico: le mostriamo sotto, come
     righe che si toccano per dargli un orario (o si spuntano al volo).
     Le cose CON orario si modificano toccando il loro blocco nel grafico. */
  var senzaOra = '';
  if (!compact && interactive && d.tray.length) {
    /* l'etichetta di gruppo di tutta l'app, col suo numero. Prima era
       un'etichetta sua più la frase «— toccale per dargli un posto nella
       giornata», che ogni riga qui sotto dice già da sé con «dai un orario». */
    senzaOra = '<div class="gio-so">' + etichetta('Senza orario', 'clock', d.tray.length) +
      d.tray.map(function (e) {
        var ar = areaById(e.areaId), col = LM.coloreArea(ar);
        var fatto = e.tipo === 'azione' ? e.done : e.fatto;
        var attr = e.tipo === 'azione' ? 'data-tl-az="' + e.id + '"' : 'data-tl-ab="' + e.id + '"';
        var bAttr = 'data-blk-' + (e.tipo === 'azione' ? 'az' : 'ab') + '="' + e.id + '"';
        return '<div class="gio-so-riga' + (fatto ? ' fatta' : '') + '" style="--c-area:' + col + '"' +
          (e.tipo === 'azione' ? ' data-drag-az="' + e.id + '"' : ' data-drag-ab="' + e.id + '" data-drag-k="' + k + '"') + ' data-dur="' + (e.dur || 30) + '">' +
          (spuntabile ? '<button class="tl-check" ' + attr + ' aria-label="Fatto">' + ICO('check', 13) + '</button>' : '') +
          '<span class="manico" data-manico aria-hidden="true">' + ICO('presa', 13) + '</span>' +
          '<button class="gio-so-corpo" ' + bAttr + '>' +
          segnoArea(ar, 13, 'tl-tag') +
          '<span class="gio-so-testo">' + esc(e.testo) + (e.mit ? ' ' + ICO('star', 11) : '') + '</span>' +
          /* l'orologio apre DIRETTAMENTE la ruota dell'ora: toccare la riga apre
           la scheda, toccare l'orologio mette l'orario e basta */
        '</button><label class="gio-so-ora" data-apri-campo="1" aria-label="Aggiungi orario a ' + esc(e.testo) + '">' + ICO('clock', 15) +
        '<input type="time" class="campo-velato gio-so-ora-campo" data-so-ora="' + e.id + '" data-so-tipo="' + e.tipo + '" aria-label="Orario di ' + esc(e.testo) + '"></label></div>';
      }).join('') + '</div>';
  }
  /* Aggiunta rapida: solo il testo e l'area. L'orario si dà dopo, toccando
     la cosa (meno campi da riempire = meno attrito per buttarla giù). */
  var quickAdd = '';
  if (!compact && interactive) {
    /* IL SEGNAPOSTO DEVE STARCI, e «Aggiungi qualcosa a oggi…» non ci stava:
       accanto c'è il tasto «Aggiungi», che su un telefono lascia al campo
       centosessanta pixel. Il verbo lo dice già il tasto; al campo resta da
       dire PER QUANDO, che è l'unica cosa che cambia da un giorno all'altro. */
    // (il giorno lo dice già l'intestazione)
    /* l'ultima riga d'aggiunta rimasta col vecchio schema: campo, tendina
       dell'area sempre aperta e tasto pieno, tutti in fila. Adesso è quella
       di tutte le altre — cinque schermate, una riga sola. */
    quickAdd = '<div class="tl-add">' +
      rigaAggiunta('agg-gio', 'Nuova attività',
        '<label class="agg-area"><span class="agg-eti">in</span>' + selectAree('agg-gio-area') + '</label>') +
      '</div>';
  }

  /* sonno e pasti del giorno: UN solo posto, in cima alla pagina, con un
     riassunto sempre visibile e un pannello che si apre per modificarli. */
  var sonnoTop = '';
  if (!compact && interactive) {
    var aperto = giornataSonnoAperto;
    /* i segni dei pasti dicono già quanti sono: la parola «3 pasti» accanto
       era la stessa cosa detta due volte, e con quattro fatti su una riga la
       mandava a capo. Il gruppo di segni però deve avere un nome, o con la
       voce i pasti non esistono. */
    var nPasti = (d.pasti || []).length;
    var pastiIco = (d.pasti || []).slice(0, 5).map(function (p) { return ICO(/colaz|coffee/i.test((p.id || '') + p.nome) ? 'coffee' : 'utensils', 13); }).join(' ');
    var pastiBlocco = nPasti
      ? '<span role="img" aria-label="' + nPasti + (nPasti === 1 ? ' pasto' : ' pasti') + '">' + pastiIco + '</span>'
      : '<span>nessun pasto</span>';
    /* «dormi» era la parola di troppo che a 320px mandava la riga a capo: con
       il letto davanti e due orari, «8h» è già la durata del sonno */
    var riass = ICO('bed', 13) + ' <b>' + d.sonno + '</b>→<b>' + d.sveglia + '</b> · ' + fmtOre(LM.minutiSonno(k)) + ' · ' + pastiBlocco;
    const durOpt = function (v: number | null | undefined) { return DURATE.map(function (o) { return '<option value="' + o.v + '"' + ((v || '') === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join(''); };
    var pastiRows = (d.pasti || []).map(function (p, i) {
      return '<div class="sp-riga" data-pi="' + i + '">' +
        '<span class="sp-ico">' + ICO(/colaz|coffee/i.test((p.id || '') + p.nome) ? 'coffee' : 'utensils', 15) + '</span>' +
        '<input type="text" class="sp-nome" data-sp-nome="' + i + '" value="' + esc(p.nome) + '" aria-label="Nome del pasto">' +
        '<input type="time" class="tl-time" data-sp-ora="' + i + '" value="' + (p.ora || '') + '" aria-label="Orario">' +
        '<select class="tl-dur" data-sp-dur="' + i + '" aria-label="Durata">' + durOpt(p.durata) + '</select>' +
        '<button class="icona-btn" data-sp-del="' + i + '" title="Rimuovi" aria-label="Rimuovi">' + ICO('trash', 13) + '</button></div>';
    }).join('');
    sonnoTop = '<div class="gio-sonno">' +
      '<button class="gio-sonno-testa" id="gio-sonno-toggle" aria-expanded="' + aperto + '"><span class="gs-riass">' + riass + '</span>' +
      '<span class="bk-chevron' + (aperto ? ' aperta' : '') + '">' + ICO('chevronGiu', 15) + '</span></button>' +
      /* il corpo c'è sempre (nascosto se chiuso): aprirlo non ricostruisce
         la pagina, così il grafico sopra non si muove */
      ('<div class="gio-sonno-corpo"' + (aperto ? '' : ' hidden') + '>' +
        '<div class="sp-sonno">' +
        '<label class="sp-lab" for="sp-aletto">' + ICO('bed', 13) + ' A letto</label><input type="time" class="tl-time" id="sp-aletto" value="' + d.sonno + '">' +
        '<label class="sp-lab" for="sp-sveglia">' + ICO('sun', 13) + ' Sveglia</label><input type="time" class="tl-time" id="sp-sveglia" value="' + d.sveglia + '">' +
        '<span class="sp-dorm">' + ICO('durata', 13) + ' dormi <b id="sp-dorm">' + fmtOre(LM.minutiSonno(k)) + '</b></span>' +
        '</div>' +
        '<div class="sp-pasti" id="sp-pasti">' + pastiRows + '</div>' +
        '<div class="sp-piede"><button class="sp-link" id="sp-add">' + ICO('plus', 13) + ' Pasto</button>' +
        (d.dalRegistro ? '<button class="sp-link" id="sp-reset">Annulla modifiche</button>' : '') +
        '<button class="sp-link" id="sp-base">Usa orari abituali</button></div>' +
        '</div>') + '</div>';
  }

  var trayRo = '';
  if (!interactive && d.tray.length) {
    trayRo = '<div class="tl-tray"><div class="tl-tray-eti">Senza orario</div>' +
      d.tray.map(function (e) {
        var ar = areaById(e.areaId), col = LM.coloreArea(ar);
        return '<div class="tl-ed-riga" style="--c-area:' + col + '">' + segnoArea(ar, 13, 'tl-tag') + '<span class="tl-ed-testo">' + esc(e.testo) + '</span></div>';
      }).join('') + '</div>';
  }

  var footer = '';
  /* Ripianificare in blocco: la sera (o un giorno passato rimasto a metà) si
     porta al giorno dopo quello che non è stato fatto, senza riscrivere. */
  if (!compact) {
    var nonFatte = d.placed.concat(d.tray).filter(function (e) { return e.tipo === 'azione' && !e.done; });
    if (nonFatte.length && !isFuturo) {
      var doveVa = etichettaGiorno(LM.addDays(k, 1)).toLowerCase();
      /* la rassicurazione sta DENTRO il tasto, come «+10 XP» sta dentro
         «Fatto»: era una riga a sé sotto un tasto, due elementi per una cosa */
      footer = '<div class="tl-piede"><button class="btn btn-mini" id="tl-rimanda">' + ICO('rimanda', 15) +
        (nonFatte.length === 1 ? ' Rimanda a ' + doveVa + ' l’attività rimasta' : ' Rimanda a ' + doveVa + ' le ' + nonFatte.length + ' attività rimaste') + '</button></div>';
    }
  }
  /* LE RIUNIONI CHE «RIMANDA» NON SPOSTA DA SOLO. Dopo il tocco restano qui
     sotto, una per una, con il perché e tre risposte: com'è andata davvero
     (fatta, saltata) o dove va (sposta…). */
  if (!compact && riunioniAperte === k) {
    var riu = LM.riunioniDaDecidere(k);
    if (riu.length) {
      footer += '<div class="tl-riunioni" id="tl-riunioni"><div class="tl-riunioni-eti">' +
        (riu.length === 1 ? 'Questa attività non si sposta in automatico' : 'Queste attività non si spostano in automatico') + '</div>' +
        riu.map(function (x) {
          return '<div class="tl-riu" data-riu="' + x.id + '"><div class="tl-riu-testo"><b>' + esc(x.testo) + '</b>' +
            (x.ora ? ' <span class="tl-riu-ora">' + esc(x.ora) + '</span>' : '') + '<span class="tl-riu-perche">' + esc(x.perche) + '</span></div>' +
            '<div class="tl-riu-tasti"><button class="btn btn-mini" data-riu-fatta="' + x.id + '">Fatta</button>' +
            '<button class="btn btn-mini" data-riu-saltata="' + x.id + '">Saltata</button>' +
            '<button class="btn btn-mini" data-riu-sposta="' + x.id + '">Sposta</button></div>' +
            (riunioneSposta === x.id ? '<div class="tl-riu-dove"><label class="tl-riu-eti" for="tl-riu-data">Al giorno</label>' +
              '<input type="date" id="tl-riu-data" value="' + LM.addDays(k, 1) + '" min="' + LM.todayKey() + '">' +
              '<button class="btn btn-mini btn-primario" data-riu-ok="' + x.id + '" data-riu-stacca="' + (x.stacca ? '1' : '') + '">Sposta</button></div>' : '') +
            '</div>';
        }).join('') + '</div>';
    } else { riunioniAperte = null; riunioneSposta = null; }
  }
  if (compact && opts.controls !== false) {
    footer = '<div class="tl-piede"><button class="btn btn-primario btn-mini" id="tl-apri-pagina">' + ICO('calendar', 15) + ' Gestisci la giornata ' + ICO('arrowRight', 13) + '</button></div>';
  }

  /* pop-up: la griglia si adatta all'altezza disponibile, così NON si scrolla */
  var narrow = compact && window.innerWidth < 720;
  var pxh = 56;
  if (compact) {
    var bedH = d.sleep <= d.wake ? d.sleep + 1440 : d.sleep; // a letto dopo mezzanotte
    var ore = Math.max(1, Math.ceil(bedH / 60) - Math.floor(d.wake / 60));
    /* altezza-obiettivo della griglia = altezza del pannello meno il "chrome"
       (testa sheet, intestazione, nota, footer, padding), così NON si scrolla */
    var avail = window.innerHeight * (narrow ? 0.9 : 0.86) - 300;
    pxh = Math.max(18, Math.min(narrow ? 42 : 48, avail / ore));
  }
  var sommario = '';
  if (compact && nowMin != null) {
    const pross = d.placed.filter(function (e) { return (e.min ?? 0) + (e.dur || 30) > nowMin && !(e.tipo === 'azione' ? e.done : (e.tipo === 'abitudine' ? e.fatto : false)); })[0];
    sommario = 'Adesso <b>' + fmtMin(nowMin) + '</b>' + (pross ? ' · poi ' + esc(pross.nome || pross.testo) + ' alle ' + pross.ora : ' · nessun’altra attività in programma');
  }
  /* Nella pagina il titolo diceva «La giornata» per la terza volta in
     trecento pixel — dopo il titolo della pagina e dopo la linguetta — e
     sotto c'era il manuale dei gesti («tocca, trascina, spunta»), trentotto
     pixel di lezione mostrati per sempre. Il titolo se ne va, e la riga
     sotto resta SOLO quando dice qualcosa che non puoi indovinare: che il
     giorno è futuro (lo stai preparando) o passato (lo puoi ancora
     sistemare). Per oggi non serve: i gesti si scoprono facendoli, e il
     sottotitolo della pagina spiega già le frecce. */
  var sottoHead = compact
    ? (sommario || 'Segna le attività completate. Per cambiare gli orari, apri La giornata.')
    : (isFuturo ? 'Giorno futuro. Potrai segnare le attività quel giorno.'
       : d.isToday ? ''
       : 'Giorno passato. Puoi ancora segnare le attività. <button class="sp-link" data-nel-diario="' + d.k + '">Apri nel Diario</button>');
  /* nel pop-up il titolo è già nell'intestazione del pannello: ripeterlo
     "La giornata / La giornata" era solo rumore */
  var head = (opts.header === false || (!compact && !sottoHead)) ? '' :
    '<div class="tl-head"><div>' +
    (compact ? '' : '') +
    '<div class="sotto">' + sottoHead + '</div></div></div>';
  var gridHtml = vuota
    ? '<div class="vuoto"><b>Nessuna attività in questo giorno.</b></div>'
    : htmlTimeGrid(d, { interactive: interactive, spuntabile: spuntabile, nowMin: nowMin, pxh: pxh,
        senzaEtichettaSonno: !compact && interactive });

  if (compact) {
    var popNota = d.tray.length ? '<div class="tl-pop-note">' + ICO('clock', 13) + ' ' + d.tray.length + ' attività senza orario' + '.</div>' : '';
    container.innerHTML = '<div class="card giornata giornata-pop">' + head + '<div id="tl-grid-host">' + gridHtml + '</div>' + popNota + footer + '</div>';
  } else {
    /* Il navigatore del giorno era una riga fuori dalla scheda, e la scheda
       aveva una sua intestazione: due teste una sopra l'altra. Adesso è la
       prima riga della scheda — è quello che dice DI CHE GIORNO stai
       guardando le ore, quindi è la sua intestazione. */
  var navGiorno = orizzNav('giorno', k);
    container.innerHTML = '<div class="card giornata">' + navGiorno + head + sonnoTop + '<div id="tl-grid-host">' + gridHtml + '</div>' + senzaOra + quickAdd + trayRo + footer + '</div>';
    wireOrizzNav(container, 'giorno');
  }

  wireRigaAggiunta(container, 'agg-gio', function (testo, opz) {
    const sel = opz.querySelector<HTMLSelectElement>('select');
    LM.aggiungiAzione(testo, sel ? sel.value : 'altro', { data: k, mit: LM.serveMit(k) });
    montaGiornata(container, opts); aggiornaNav();
  });

  if (interactive) {
    /* completare un elemento (spunta) ricostruisce tutto: non c'è un campo
       attivo da preservare. */
    function onCambio() { montaGiornata(container, opts); aggiornaNav(); }
    function wireGriglia(scope: ParentNode): void {
      scope.querySelectorAll<HTMLElement>('.tl-check[data-tl-az], .tl-blk-check[data-tl-az]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          const id = b.getAttribute('data-tl-az');
          if (!id) return;
          feedbackSpunta(ev, LM.completaAzione(id), 'Attività completata.', 'check');
          onCambio();
        });
      });
      scope.querySelectorAll<HTMLElement>('.tl-check[data-tl-ab], .tl-blk-check[data-tl-ab]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          const id = b.getAttribute('data-tl-ab');
          if (!id) return;
          feedbackSpunta(ev, LM.completaAbitudine(id, k), 'Abitudine completata.', 'flame');
          montaGiornata(container, opts);
        });
      });
      /* toccare un blocco (o una riga «senza orario») apre il pannellino di
         modifica di QUELLA cosa: orario, durata, area, spunta. */
      scope.querySelectorAll<HTMLElement>('[data-blk-az]').forEach(function (b) {
        b.addEventListener('click', function () { const id = b.getAttribute('data-blk-az'); if (id) apriItemGiornata(k, id, 'azione', onCambio, spuntabile); });
      });
      scope.querySelectorAll<HTMLElement>('[data-blk-ab]').forEach(function (b) {
        b.addEventListener('click', function () { const id = b.getAttribute('data-blk-ab'); if (id) apriItemGiornata(k, id, 'abitudine', onCambio, spuntabile); });
      });
    }
    /* refresh SOLO della griglia visiva (usato dai cambi di sonno/pasti):
       non tocca eventuali campi con il fuoco altrove nella pagina. */
    function refreshGriglia() {
      var host = container.querySelector<HTMLElement>('#tl-grid-host');
      if (!host) { montaGiornata(container, opts); return; }
      host.innerHTML = htmlTimeGrid(nodiGiorno(k), { interactive: true, spuntabile: spuntabile, nowMin: nowMin, pxh: pxh });
      wireGriglia(host);
    }
    wireGriglia(container);
    /* trascinare: sulla griglia dà l'ora del punto in cui lasci (a 15
       minuti), sulla zona "senza orario" toglie l'orario */
    var grigliaEl = container.querySelector<HTMLElement>('.tl-grid');
    if (grigliaEl) grigliaEl.setAttribute('data-drop-ora', '1');
    var zonaSo = container.querySelector<HTMLElement>('.gio-so');
    if (zonaSo) zonaSo.setAttribute('data-drop-senzaora', '1');
    /* togliere l'orario si può sempre, anche quando la lista «Senza orario»
       non c'è o è fuori schermo: mentre trascini compare in basso una zona
       dove lasciarla */
    if (!container.querySelector('.gio-so-drop')) {
      const zona = document.createElement('div');
      zona.className = 'gio-so-drop';
      zona.setAttribute('data-drop-senzaora', '1');
      zona.innerHTML = ICO('clock', 15) + '<span>Rimuovi orario</span>';
      container.appendChild(zona);
    }
    container.querySelectorAll<HTMLInputElement>('.gio-so-ora-campo').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!inp.value) return;
        const id = inp.getAttribute('data-so-ora') || '', o = comeOra(inp.value);
        if (inp.getAttribute('data-so-tipo') === 'abitudine') LM.spostaAbitudineIlGiorno(id, k, o);
        else { LM.setOraAzione(id, o); LM.spostaAzione(id, k); }
        toast('Alle ' + o + '.', 0, 'clock');
        montaGiornata(container, opts); aggiornaNav();
      });
    });
    abilitaTrascina(container, function (id, bersaglio, _x, y) {
      if (id.indexOf('ab:') === 0) {
        const hid = id.split(':')[1] || '';
        if (bersaglio.hasAttribute('data-drop-senzaora')) {
          LM.spostaAbitudineIlGiorno(hid, k, '-');
          toast('Orario rimosso. L’attività resta in Oggi.', 0, 'clock');
          montaGiornata(container, opts); aggiornaNav();
          return;
        }
        if (!bersaglio.hasAttribute('data-drop-ora')) { toast('Di un’abitudine puoi cambiare solo l’ora, non il giorno.', 0, 'clock'); return; }
        const gs = +(bersaglio.getAttribute('data-gs') || ''), pxh = +(bersaglio.getAttribute('data-pxh') || '');
        if (isNaN(gs) || !pxh) return;
        const r = bersaglio.getBoundingClientRect();
        const min = Math.max(0, Math.round((gs + (y - r.top) / pxh * 60) / 15) * 15) % 1440;
        LM.spostaAbitudineIlGiorno(hid, k, comeOra(fmtMin(min)));
        toast('Oggi alle ' + fmtMin(min), 0, 'clock');
        montaGiornata(container, opts); aggiornaNav();
        return;
      }
      if (bersaglio.hasAttribute('data-drop-senzaora')) {
        LM.setOraAzione(id, null);
        toast('Orario rimosso.', 0, 'clock');
      } else if (bersaglio.hasAttribute('data-drop-ora')) {
        const gs = +(bersaglio.getAttribute('data-gs') || ''), pxh = +(bersaglio.getAttribute('data-pxh') || '');
        if (isNaN(gs) || !pxh) return;
        const r = bersaglio.getBoundingClientRect();
        const grezzo = gs + (y - r.top) / pxh * 60;
        const min = Math.max(0, Math.round(grezzo / 15) * 15) % 1440;
        LM.setOraAzione(id, comeOra(fmtMin(min)));
        LM.spostaAzione(id, k);
        toast('Attività spostata alle ' + fmtMin(min) + '.', 0, 'clock');
      } else if (bersaglio.hasAttribute('data-drop-giorno')) {
        const g = bersaglio.getAttribute('data-drop-giorno');
        if (!g || !LM.spostaAzione(id, comeGiorno(g))) return;
        toast('Attività spostata a ' + etichettaGiorno(comeGiorno(g)).toLowerCase() + '.', 0, 'calendar');
      }
      montaGiornata(container, opts); aggiornaNav();
    });

    /* --- sonno e pasti del giorno (registro), modifica uno per uno --- */
    function aggiornaDorm() { const el = container.querySelector<HTMLElement>('#sp-dorm'); if (el) el.textContent = fmtOre(LM.minutiSonno(k)); }
    function leggiPasti(): Pasto[] { return JSON.parse(JSON.stringify(nodiGiorno(k).pasti || [])) as Pasto[]; }
    const spA = campoSe(container, '#sp-aletto');
    if (spA) spA.addEventListener('change', function () { LM.setRitmoGiorno(k, { sonno: spA.value ? comeOra(spA.value) : d.sonno }); aggiornaDorm(); refreshGriglia(); });
    const spS = campoSe(container, '#sp-sveglia');
    if (spS) spS.addEventListener('change', function () { LM.setRitmoGiorno(k, { sveglia: spS.value ? comeOra(spS.value) : d.sveglia }); aggiornaDorm(); refreshGriglia(); });
    container.querySelectorAll<HTMLInputElement>('[data-sp-nome]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const arr = leggiPasti(); const p = arr[+(inp.getAttribute('data-sp-nome') || '')];
        if (p) { p.nome = inp.value.trim() || 'Pasto'; LM.setRitmoGiorno(k, { pasti: arr }); }
      });
    });
    container.querySelectorAll<HTMLInputElement>('[data-sp-ora]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const arr = leggiPasti(); const p = arr[+(inp.getAttribute('data-sp-ora') || '')];
        if (p) { p.ora = comeOra(inp.value); LM.setRitmoGiorno(k, { pasti: arr }); refreshGriglia(); }
      });
    });
    container.querySelectorAll<HTMLSelectElement>('[data-sp-dur]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const arr = leggiPasti(); const p = arr[+(sel.getAttribute('data-sp-dur') || '')];
        if (p) { p.durata = sel.value ? +sel.value : 30; LM.setRitmoGiorno(k, { pasti: arr }); refreshGriglia(); }
      });
    });
    container.querySelectorAll<HTMLElement>('[data-sp-del]').forEach(function (b) {
      b.addEventListener('click', function () { const arr = leggiPasti(); arr.splice(+(b.getAttribute('data-sp-del') || ''), 1); LM.setRitmoGiorno(k, { pasti: arr }); montaGiornata(container, opts); });
    });
    const spAdd = container.querySelector<HTMLElement>('#sp-add');
    if (spAdd) spAdd.addEventListener('click', function () { const arr = leggiPasti(); arr.push({ id: 'p' + Date.now().toString(36), nome: 'Pasto', ora: comeOra(''), durata: 30 }); LM.setRitmoGiorno(k, { pasti: arr }); montaGiornata(container, opts); });
    const spReset = container.querySelector<HTMLElement>('#sp-reset');
    if (spReset) spReset.addEventListener('click', function () { LM.azzeraRitmoGiorno(k); toast('Orari ripristinati.', 0, 'annulla'); montaGiornata(container, opts); });
    const spBase = container.querySelector<HTMLElement>('#sp-base');
    if (spBase) spBase.addEventListener('click', apriRitmo);
    const gsT = container.querySelector<HTMLElement>('#gio-sonno-toggle');
    if (gsT) gsT.addEventListener('click', function () {
      giornataSonnoAperto = !giornataSonnoAperto;
      const corpo = container.querySelector<HTMLElement>('.gio-sonno-corpo');
      if (corpo) corpo.hidden = !giornataSonnoAperto;
      gsT.setAttribute('aria-expanded', String(giornataSonnoAperto));
      const ch = gsT.querySelector<HTMLElement>('.bk-chevron');
      if (ch) ch.classList.toggle('aperta', giornataSonnoAperto);
    });
  }
  var rim = container.querySelector<HTMLElement>('#tl-rimanda');
  if (rim) rim.addEventListener('click', function () {
    var n = LM.rimandaNonFatte(k, LM.addDays(k, 1));
    var restano = LM.riunioniDaDecidere(k).length;
    riunioniAperte = restano ? k : null; riunioneSposta = null;
    toast((n === 1 ? 'Attività spostata al giorno dopo.' : n ? n + ' attività spostate al giorno dopo.' : 'Nessuna attività spostata.') +
      (restano ? (restano === 1 ? ' Per una riunione devi scegliere tu.' : ' ' + restano + ' riunioni da decidere.') : ''), 0, 'rimanda');
    montaGiornata(container, opts); aggiornaNav();
  });
  function dopoRiunione(): void { montaGiornata(container, opts); aggiornaNav(); }
  container.querySelectorAll<HTMLElement>('[data-riu-fatta]').forEach(function (b) {
    b.addEventListener('click', function () { LM.completaAzione(b.getAttribute('data-riu-fatta') || ''); riunioneSposta = null; dopoRiunione(); });
  });
  container.querySelectorAll<HTMLElement>('[data-riu-saltata]').forEach(function (b) {
    b.addEventListener('click', function () { LM.segnaMancata(b.getAttribute('data-riu-saltata') || '', 'altro', '', 'niente'); riunioneSposta = null; dopoRiunione(); });
  });
  container.querySelectorAll<HTMLElement>('[data-riu-sposta]').forEach(function (b) {
    b.addEventListener('click', function () { const id = b.getAttribute('data-riu-sposta'); riunioneSposta = riunioneSposta === id ? null : id; dopoRiunione(); });
  });
  container.querySelectorAll<HTMLElement>('[data-riu-ok]').forEach(function (b) {
    b.addEventListener('click', function () {
      const campo = container.querySelector<HTMLInputElement>('#tl-riu-data');
      const g = campo && campo.value ? comeGiorno(campo.value) : LM.addDays(k, 1);
      const id = b.getAttribute('data-riu-ok') || '';
      if (b.getAttribute('data-riu-stacca')) LM.spostaStaccata(id, g); else LM.spostaAzione(id, g);
      toast('Attività spostata a ' + etichettaGiorno(g).toLowerCase() + '.', 0, 'calendar');
      riunioneSposta = null; dopoRiunione();
    });
  });
  var ap = container.querySelector<HTMLElement>('#tl-apri-pagina');
  if (ap) ap.addEventListener('click', function () { chiudiSheet(); location.hash = '#/giornata'; });
}

export function orizzNav(orizz: Orizzonte, k1: Giorno, k2?: Giorno | null, etichetta?: string): string {
  /* «17–23 ago», non «17 Ago – 23 Ago»: il mese una volta sola, in minuscolo */
  const intervallo = function (a: Giorno, b: Giorno): string {
    const fa = LM.fmtShort(a).split(' '), fb = LM.fmtShort(b).split(' ');
    return fa[1] === fb[1] ? fa[0] + '–' + fb[0] + ' ' + (fb[1] || '') : LM.fmtShort(a) + ' – ' + LM.fmtShort(b);
  };
  const grezzo = etichetta || (k2 ? intervallo(k1, k2) : etichettaGiorno(k1));
  const testo = /^\d/.test(grezzo) ? grezzo : grezzo.charAt(0).toUpperCase() + grezzo.slice(1);
  /* Quanto siamo lontani da oggi: senza questo, spostandosi di un giorno
     cambiava solo una scritta piccola e sembrava che le frecce non
     facessero niente (i pasti e le abitudini sono uguali ogni giorno). */
  const oggi = LM.todayKey();
  /* `null` vuol dire «non si sa»: negli orizzonti larghi la distanza in
     giorni non è un numero che significhi qualcosa, e infatti non si scrive */
  const dist: number | null = orizz === 'giorno' ? LM.daysBetween(oggi, k1) : (k2 ? (k1 <= oggi && oggi <= k2 ? 0 : null) : null);
  const lontano = orizz === 'giorno' ? dist !== 0 : (schermo.giornataAncora !== oggi && dist !== 0);
  let quanto = '';
  if (orizz === 'giorno' && dist !== null && dist !== 0) {
    quanto = '<span class="orizz-dist' + (dist > 0 ? ' futuro' : ' passato') + '">' +
      (dist === 1 ? 'domani' : dist === -1 ? 'ieri' : dist > 0 ? 'tra ' + dist + ' giorni' : dist + ' giorni fa').replace('-', '') + '</span>';
  }
  return '<div class="orizz-barra' + (lontano ? ' via-da-oggi' : '') + '">' +
    '<button class="icona-btn" data-nav="prev" aria-label="' + (orizz === 'giorno' ? 'Giorno precedente' : 'Periodo precedente') + '">' + ICO('chevronGiu', 15) + '</button>' +
    '<span class="orizz-eti">' + testo + quanto + '</span>' +
    '<button class="icona-btn" data-nav="next" aria-label="' + (orizz === 'giorno' ? 'Giorno successivo' : 'Periodo successivo') + '">' + ICO('chevronGiu', 15) + '</button>' +
    /* "Oggi" compare solo se serve: se ci sei già non fa nulla e confondeva
       stando attaccato alla freccia "successivo" */
    (lontano ? '<button class="btn btn-mini btn-primario" data-nav="oggi">' + ICO('target', 13) + ' Oggi</button>' : '') +
    '</div>';
}
function shiftKey(k: Giorno, orizz: Orizzonte, n: number): Giorno {
  const p = k.split('-');
  const anno = +(p[0] || 0), mese = +(p[1] || 1) - 1;
  let d: Date;
  if (orizz === 'giorno') return LM.addDays(k, n);
  if (orizz === 'settimana') return LM.addDays(k, n * 7);
  if (orizz === 'mese') { d = new Date(anno, mese + n, 1); }
  else { d = new Date(anno + n, mese, 1); }
  return comeGiorno(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2));
}
export function wireOrizzNav(container: HTMLElement, orizz: Orizzonte): void {
  container.querySelectorAll<HTMLElement>('[data-nel-diario]').forEach(function (b) {
    b.addEventListener('click', function () {
      mettiDiarioDa(b.getAttribute('data-nel-diario') || ''); mettiDiarioCerca(''); mettiDiarioTutto(true); mettiDiarioGiorni(21);
      schermo.sezPlancia = 'diario'; location.hash = '#/plancia'; window.scrollTo(0, 0);
    });
  });
  container.querySelectorAll<HTMLElement>('[data-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      const a = b.getAttribute('data-nav');
      if (a === 'oggi') schermo.giornataAncora = LM.todayKey();
      else schermo.giornataAncora = shiftKey(schermo.giornataAncora, orizz, a === 'next' ? 1 : -1);
      disegnaOrizzonte();
    });
  });
}

export function setOrizzonte(o: Orizzonte, ancora?: Giorno): void {
  schermo.giornataOrizzonte = o;
  if (ancora) schermo.giornataAncora = ancora;
  const nav = document.getElementById('orizz-nav');
  if (nav) nav.querySelectorAll<HTMLElement>('[data-orizz]').forEach(function (b) { b.classList.toggle('attivo', b.getAttribute('data-orizz') === o); });
  disegnaOrizzonte();
  /* un'altra vista comincia dall'alto, con le sue intestazioni in vista:
     restava lo scorrimento della vista di prima */
  if (o !== 'giorno') window.scrollTo(0, 0);
}
/* anima solo quando cambi orizzonte o giorno, non a ogni spunta */
let orizzMostrato = '';
export function disegnaOrizzonte(): void {
  const c = document.getElementById('orizz-corpo');
  if (!c) return;
  const chiave = schermo.giornataOrizzonte + '|' + schermo.giornataAncora;
  const cambio = chiave !== orizzMostrato;
  if (schermo.giornataOrizzonte === 'giorno') montaGiornata(c, { giorno: schermo.giornataAncora });
  else if (schermo.giornataOrizzonte === 'settimana') montaSettimana(c);
  else if (schermo.giornataOrizzonte === 'mese') montaMese(c);
  else montaAnno(c);
  orizzMostrato = chiave;
  if (cambio) animaIngresso(c);
}

function htmlGiornataStrip(): string {
  const d = nodiGiornata();
  const wake = d.wake;
  let bed = d.sleep;
  if (bed <= wake) bed += 1440; // a letto dopo mezzanotte
  function em(m: number | null): number | null { return (m != null && bed > 1440 && m < wake) ? m + 1440 : m; }
  const span = Math.max(60, bed - wake);
  function pct(m: number | null): number { return Math.max(0, Math.min(100, ((em(m) ?? 0) - wake) / span * 100)); }
  /* la barra distingue i tipi: blocchi con DURATA precisa come segmenti che
     occupano il tempo, le cose a un solo orario come punti, i pasti come
     tacche; le abitudini hanno il contorno, le azioni sono piene. */
  let conDur = 0, soloOra = 0, pasti = 0;
  const marks = d.placed.map(function (e) {
    const left = pct(e.min);
    if (e.tipo === 'pasto') {
      pasti++;
      return '<span class="strip-pasto" style="left:' + left.toFixed(1) + '%" title="' + esc(e.ora + ' · ' + e.nome) + '"></span>';
    }
    var col = LM.coloreArea(areaById(e.areaId));
    var fatto = e.tipo === 'azione' ? e.done : e.fatto;
    var cls = (e.tipo === 'abitudine' ? ' abit' : '') + (fatto ? ' fatta' : '');
    var tit = esc(e.ora + ' · ' + e.testo + (e.dur ? ' (' + e.dur + ' min)' : ''));
    if (e.dur) {
      conDur++;
      var w = Math.max(2, Math.min(100 - left, e.dur / span * 100));
      return '<span class="strip-seg' + cls + '" style="left:' + left.toFixed(1) + '%;width:' + w.toFixed(1) + '%;--c:' + col + '" title="' + tit + '"></span>';
    }
    soloOra++;
    return '<span class="strip-mark' + cls + '" style="left:' + left.toFixed(1) + '%;--c:' + col + '" title="' + tit + '"></span>';
  }).join('');
  var now = new Date();
  var nm = now.getHours() * 60 + now.getMinutes();
  /* `em` torna null solo se gli si passa null: qui gli si passa l'ora di
     adesso, che c'è sempre. */
  const nmEff = em(nm) ?? nm;
  var nowEl = (nmEff >= wake && nmEff <= bed) ? '<span class="strip-now" style="left:' + pct(nm).toFixed(1) + '%"></span>' : '';
  /* in `placed` finiscono solo i nodi con un orario (vedi `nodiGiorno`): il
     controllo su `min` è per il tipo, non per il caso. */
  var pross = d.placed.filter(function (e) { return e.min != null && e.min >= nm && !(e.tipo === 'azione' ? e.done : e.fatto); })[0];
  /* Prima ora, poi il nome: «alle 15:00 Confrontare piani telefonici» è un
     appuntamento, «poi Confrontare piani telefonici · 15:00» è la prossima
     cosa da fare. E la prossima cosa da fare la dice già la schermata sotto,
     che quando quella suggerita non ha un orario ne nomina UN'ALTRA: due
     risposte diverse alla stessa domanda, a cento pixel di distanza. Questa
     riga risponde a «dove sono nella giornata», non a «cosa faccio». */
  var sotto = pross ? 'Alle ' + pross.ora + ' ' + esc(pross.nome || pross.testo)
    : (d.placed.length ? 'Nessun’altra attività in programma oggi' : 'Nessun orario per oggi. Tocca per aggiungerlo');
  /* In cima a «Oggi» questa è la cosa MENO importante della schermata: dice
     dove sei nella giornata, non cosa fare. Prima aveva un titolo suo, una
     freccia e tre statistiche («4 con durata · 3 pasti · 1 senza orario»),
     pesava 131px e spingeva l'azione al quarto posto, a trecento pixel dal
     bordo. Il conto dei blocchi sta nella pagina «Giornata», a un tocco da
     qui. Qui resta quello che si guarda in mezzo secondo: quanto è passato,
     e cosa viene dopo. Da 131px a settanta. */
  return '<button class="giornata-strip" id="giornata-strip-btn" aria-label="Apri la giornata">' +
    /* il segno dell'ORA ADESSO sta FUORI dalla barra: sporge di tre pixel
       sopra e sotto, e la barra adesso è ritagliata a supercerchio — dentro
       gli si taglierebbero via le punte e il pallino. */
    '<div class="strip-pista"><div class="strip-barra">' + marks + '</div>' + nowEl + '</div>' +
    '<div class="strip-estremi"><span>' + d.sveglia + '</span>' +
    /* IL TESTO STA DENTRO UN SUO `span`, e non è un dettaglio di scrittura.
       `.strip-sotto` ha `overflow: hidden` ed è CENTRATA, e una scritta più
       lunga dello spazio in una scatola centrata non si taglia a destra: si
       taglia da tutte e due le parti. «alle 14:30 fare per 1 ora l'OFA sul
       sito» diventava «lle 14:30 fare per 1 ora l'ofa sul sito ·» — la «a»
       di «alle» mangiata a sinistra e la fine mangiata a destra, senza
       nemmeno i puntini a dire che continua.
       La regola con i puntini c'era già ed era scritta per il figlio
       (`.strip-sotto span`): mancava il figlio. Il nome della cosa da fare
       lo scrive l'utente, quindi una lunghezza non ce l'ha, quindi questo
       non è un caso limite: è il caso normale. */
    '<span class="strip-sotto"><span>' + sotto + '</span> ' + ICO('arrowRight', 11) + '</span>' +
    '<span>' + d.sonnoRoutine + '</span></div>' +
    '</button>';
}
export function montaGiornataStrip(container: HTMLElement): void {
  container.innerHTML = htmlGiornataStrip();
  var b = container.querySelector<HTMLElement>('#giornata-strip-btn');
  if (b) b.addEventListener('click', function () {
    apriSheet('La giornata', '<div id="sheet-giornata"></div>', function (root) {
      montaGiornata(presa(root.querySelector<HTMLElement>('#sheet-giornata')), { compact: true });
    }, true);
  });
}

/* editor del RITMO DI BASE: sonno, sveglia, pasti (con durata). Vale per i
   giorni che non hanno un registro proprio. */
export function apriRitmo() {
  apriFoglio('Sonno e pasti', 'ritmo', {});
}
