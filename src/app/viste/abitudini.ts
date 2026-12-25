/* LE ABITUDINI. */
import { LM } from '../../dati/dati';
import { ICO } from '../../grafica/icone';
import { illoSettimana, vuoto } from '../../grafica/illustrazioni';
import { presa } from '../../tipi/presa';
import { ora as comeOra } from '../../tipi/stato';
import type { Abitudine, Giorno, GiornoSettimana } from '../../tipi/stato';
import { apriFoglio } from '../iscrizioni';
import { feedbackSpunta, toast } from '../messaggi';
import { campo, esc } from '../nodi';
import { areaById, areaNuova, rigaAggiunta, segnoArea, selectAree, wireRigaAggiunta } from '../righe';
import { nienteQui } from './scoperte';

/* ---------- Attività → Abitudini ---------- */

/* I SETTE GIORNI, in ordine di settimana italiana (lunedì primo) e con la
   loro iniziale. `Date.getDay()` mette la domenica a zero: l'ordine qui è
   quello che si legge, non quello che dà il browser. */
export const GIORNI_ORD: readonly GiornoSettimana[] = [1, 2, 3, 4, 5, 6, 0];
export const GIORNI_LAB: Record<GiornoSettimana, string> = { 1: 'L', 2: 'M', 3: 'M', 4: 'G', 5: 'V', 6: 'S', 0: 'D' };

/* Le scelte di un'abitudine nuova, con lo stesso aspetto della sua scheda:
   un riquadro solo, i giorni in fila tonda, poi ora e area una per riga.
   L'ora si decide adesso, mentre l'intenzione è fresca. */
export function opzioniNuovaAbitudine(): string {
  return '<div class="gr agg-gr">' +
    '<div class="gr-riga"><span class="gr-eti">Giorni</span><span class="gr-fisso" id="agg-ab-quando">Ogni giorno</span></div>' +
    '<div class="gr-riga gr-giorni" id="agg-ab-giorni">' + chipsGiorni([1, 2, 3, 4, 5, 6, 0]) + '</div>' +
    '<label class="gr-riga" for="agg-ab-ora"><span class="gr-eti">Ora</span>' +
    '<span class="gr-data"><input type="time" class="gr-val" id="agg-ab-ora" required aria-label="A che ora (facoltativo)"><span class="gr-mai" aria-hidden="true">Nessuna</span></span></label>' +
    '<label class="gr-riga" for="agg-ab-area"><span class="gr-eti">Area</span>' + selectAree('agg-ab-area', areaNuova('salute'), 'Area', 'gr-val') + '</label>' +
    '</div>';
}
/* tocca una pastiglia dei giorni della riga nuova: accende e riscrive il riassunto */
export function toccaGiornoNuovo(opz: ParentNode, chip: HTMLElement): void {
  chip.classList.toggle('sel');
  const q = opz.querySelector<HTMLElement>('#agg-ab-quando');
  const g = opz.querySelector<HTMLElement>('#agg-ab-giorni');
  if (q && g) { const r = riepilogoGiorni(leggiGiorni(g)); q.textContent = r.charAt(0).toUpperCase() + r.slice(1); }
}
export function chipsGiorni(giorni: GiornoSettimana[]): string {
  return '<div class="giorni-chips">' + GIORNI_ORD.map(function (d) {
    return '<button type="button" class="giorno-chip' + (giorni.indexOf(d) >= 0 ? ' sel' : '') + '" data-giorno="' + d + '">' + GIORNI_LAB[d] + '</button>';
  }).join('') + '</div>';
}
export function leggiGiorni(root: ParentNode): GiornoSettimana[] {
  const g: GiornoSettimana[] = [];
  root.querySelectorAll<HTMLElement>('.giorno-chip.sel').forEach(function (b) {
    /* i sette valori li ha scritti `chipsGiorni` da `GIORNI_ORD`: quello che
       torna da `data-giorno` è uno di quelli */
    g.push(+(b.getAttribute('data-giorno') || 0) as GiornoSettimana);
  });
  return g;
}
export function riepilogoGiorni(giorni: GiornoSettimana[]): string {
  if (!giorni || !giorni.length) return 'ogni giorno';
  if (giorni.length === 7) return 'ogni giorno';
  const feriali: GiornoSettimana[] = [1, 2, 3, 4, 5];
  if (giorni.length === 5 && feriali.every(function (d) { return giorni.indexOf(d) >= 0; })) return 'lun–ven';
  return GIORNI_ORD.filter(function (d) { return giorni.indexOf(d) >= 0; }).map(function (d) { return GIORNI_LAB[d]; }).join(' ');
}

/* ============================================================
   ABITUDINI
   Il lavoro di ogni giorno è spuntare tre righe; il lavoro di una volta
   è decidere quali sono e quando. Prima stavano nella stessa schermata,
   con lo stesso peso: ogni abitudine compariva DUE volte — una nella
   lista di oggi e una nell'elenco per modificarla — e l'elenco delle
   modifiche si prendeva il 70% dell'altezza (713 px su 1039 con tre
   abitudini, 1770 su 2256 con otto). Il gesto quotidiano finiva
   schiacciato in una striscia dentro un pannello di impostazioni.
   Adesso c'è una lista sola, in stile elenco di iOS: la riga si spunta,
   e toccandola si apre la sua scheda con tutto il resto (nome, giorni,
   area, periodo, la catena degli ultimi 28 giorni, salta oggi,
   elimina). Le cose che non tocchi quasi mai non occupano più lo
   schermo di quelle che tocchi tutti i giorni.
   ============================================================ */

/* La catena: gli ultimi n giorni, per vedere a colpo d'occhio come sta
   andando. Le caselle passate si toccano — capita di ricordarsi la sera
   di una cosa fatta il giorno prima, e i dati lo permettevano già senza
   che ci fosse un modo per dirlo. */
/* UNA CASELLA DELLA CATENA. `fatto`/`saltato` e non `fatta`/`saltata`: il
   nome che il codice usa da sempre, e la forma che leggono la scheda
   dell'abitudine e la sua griglia. */
export interface CasellaCatena {
  k: Giorno;
  fatto: boolean;
  saltato: boolean;
  prevista: boolean;
  futuro: boolean;
  oggi: boolean;
}
export function giorniAbitudine(h: Abitudine, settimane: number): CasellaCatena[] {
  /* incolonnati per giorno della settimana, come un calendario: se le
     caselle scorrono via una dietro l'altra non si vede più che «il
     martedì salta sempre», che è l'unica cosa che una griglia sa dire e
     una lista no. Si parte dal lunedì di N settimane fa e si arriva a
     fine settimana: gli ultimi giorni possono essere nel futuro. */
  const oggi = LM.todayKey();
  const inizio = LM.addDays(LM.weekKey(oggi), -7 * (settimane - 1));
  const out: CasellaCatena[] = [];
  for (let i = 0; i < settimane * 7; i++) {
    const k = LM.addDays(inizio, i);
    out.push({
      k: k,
      fatto: !!(h.fatti && h.fatti[k]),
      saltato: !!(h.salti && h.salti[k]),
      prevista: LM.abitudinePrevista(h, k),
      futuro: k > oggi,
      oggi: k === oggi
    });
  }
  return out;
}

export function statoAbitudineOggi(h: Abitudine): { fatta: boolean; saltata: boolean } {
  const k = LM.todayKey();
  return { fatta: !!(h.fatti && h.fatti[k]), saltata: !!(h.salti && h.salti[k]) };
}

/* Cosa dice la riga sotto al nome: la serie se c'è, altrimenti il motivo
   per cui oggi non è in lista. */
/* «torna martedì» invece di «L M V»: il giorno in cui tocca è
   un'informazione, l'elenco delle iniziali va tradotto ogni volta. */
function quandoTorna(h: Abitudine): string | null {
  const k = LM.prossimaAbitudine(h);
  if (!k) return null;
  if (k === LM.addDays(LM.todayKey(), 1)) return 'torna domani';
  const g = LM.weekdayShort(k);
  const nomi: Record<string, string> = { lun: 'lunedì', mar: 'martedì', mer: 'mercoledì', gio: 'giovedì', ven: 'venerdì', sab: 'sabato', dom: 'domenica' };
  if (LM.daysBetween(LM.todayKey(), k) <= 7) return 'torna ' + (nomi[g] || g);
  return 'torna il ' + LM.fmtShort(k);
}

/* la riga sotto al nome: la serie se c'è, altrimenti il motivo per cui oggi
   non è in lista. `ico` ce l'ha solo la serie (la fiamma). */
interface SottoRiga { testo: string; cls: string; ico?: string }
function sottoAbitudine(h: Abitudine, previstaOggi: boolean): SottoRiga | null {
  const st = statoAbitudineOggi(h);
  if (st.saltata) return { testo: 'saltata oggi', cls: 'saltata' };
  if (!previstaOggi) {
    const oggi = LM.todayKey();
    if (h.da && oggi < h.da) return { testo: 'comincia il ' + LM.fmtShort(h.da), cls: '' };
    if (h.a && oggi > h.a) return { testo: 'finita il ' + LM.fmtShort(h.a), cls: '' };
    return { testo: quandoTorna(h) || riepilogoGiorni(h.giorni), cls: '' };
  }
  /* Per le abitudini di oggi la seconda riga la merita solo la serie:
     ripetere «ogni giorno» sotto ogni riga di una lista intitolata
     «Oggi» è una parola che si legge sei volte e non dice niente. */
  const serie = LM.streakAbitudine(h);
  if (serie > 1) return { testo: serie + ' giorni di fila', cls: 'serie', ico: 'flame' };
  if (serie === 1) return { testo: 'cominciata oggi', cls: 'serie', ico: 'flame' };
  return null;
}

export function rigaAbitudine(h: Abitudine, previstaOggi: boolean): string {
  const st = statoAbitudineOggi(h);
  const sotto = sottoAbitudine(h, previstaOggi);
  const ar = areaById(h.areaId);
  return '<div class="lista-riga ab-riga' + (st.fatta ? ' fatta' : '') + (st.saltata ? ' saltata' : '') +
    '" data-abid="' + h.id + '" style="--c-area:' + LM.coloreArea(ar) + '">' +
    (st.saltata
      ? '<span class="lista-vuoto" aria-hidden="true">' + ICO('salta', 15) + '</span>'
      : '<button class="lista-azione spunta" data-toggle-ab="' + h.id + '" aria-pressed="' + (st.fatta ? 'true' : 'false') +
        '" aria-label="' + esc(h.testo) + (st.fatta ? ', fatta oggi' : ', segna come fatta') + '">' + ICO('check', 13) + '</button>') +
    '<button class="lista-apri" data-abdett="' + h.id + '" aria-label="Apri ' + esc(h.testo) + '">' +
    '<span class="lista-corpo"><span class="lista-tit">' + esc(h.testo) + '</span>' +
    (sotto ? '<span class="lista-sub' + (sotto.cls ? ' ' + sotto.cls : '') + '">' +
      (sotto.ico ? ICO(sotto.ico, 11, 'fiamma') + ' ' : '') + esc(sotto.testo) + '</span>' : '') + '</span>' +
    (h.ora ? '<span class="lista-val">' + esc(h.ora) + '</span>' : '') +
    segnoArea(ar, 13, 'tit-area') +
    '<span class="lista-chev">' + ICO('chevronGiu', 15) + '</span></button>' +
    '</div>';
}

export function sezioneAbitudini(corpo: HTMLElement): void {
  var s = LM.load();
  /* con un orario la lista prende la forma della giornata: prima quelle
     che hanno un'ora, in ordine, poi quelle che si fanno quando capita */
  var oggi = LM.abitudiniDiOggi().slice().sort(function (a, b) {
    if (a.ora && b.ora) return a.ora < b.ora ? -1 : (a.ora > b.ora ? 1 : 0);
    if (a.ora) return -1;
    if (b.ora) return 1;
    return 0;
  });
  const idOggi: Record<string, true> = {};
  oggi.forEach(function (h) { idOggi[h.id] = true; });
  var altre = s.abitudini.filter(function (h) { return !idOggi[h.id]; });
  var fatte = oggi.filter(function (h) { return !!h.fatti[LM.todayKey()]; }).length;

  /* Il conto di oggi, in cima e in una riga: è la sola cosa che si
     guarda arrivando, e quando è pieno vale come premio. */
  var prog = '';
  if (oggi.length) {
    var tutte = fatte === oggi.length;
    prog = '<div class="ab-prog' + (tutte ? ' piena' : '') + '">' +
      '<div class="ab-prog-testo">' +
      (tutte ? ICO('check', 15) + ' <b>Tutte completate</b> per oggi.'
             : '<b>' + fatte + '</b> di ' + oggi.length + ' per oggi') + '</div>' +
      '<div class="ab-prog-barra"><span style="width:' + Math.round(fatte / oggi.length * 100) + '%"></span></div>' +
      '</div>';
  }

  /* Ordine identico a «Da fare», che adesso è la linguetta accanto: il
     conto di oggi, il campo per aggiungerne una, poi la lista. Due
     elenchi nella stessa pagina con il campo in posti diversi sono due
     posti da imparare invece di uno. */
  corpo.innerHTML =
    prog +
    '<div class="ab-nuova">' +
    rigaAggiunta('agg-ab', 'Nuova abitudine',
      opzioniNuovaAbitudine()) +
    '</div>' +
    (oggi.length
      ? '<div class="lista-eti">Oggi</div><div class="lista">' +
        oggi.map(function (h) { return rigaAbitudine(h, true); }).join('') + '</div>'
      : (s.abitudini.length
        ? nienteQui('Per oggi non è prevista nessuna abitudine.')
        : vuoto(illoSettimana(), 'Nessuna abitudine.', 'Aggiungi un’abitudine semplice. Compare nei giorni che scegli.'))) +
    (altre.length
      ? '<div class="lista-eti">Le altre</div><div class="lista">' +
        altre.map(function (h) { return rigaAbitudine(h, false); }).join('') + '</div>'
      : '') +
    '';

  corpo.querySelectorAll<HTMLElement>('[data-toggle-ab]').forEach(function (b) {
    b.addEventListener('click', function (ev) {
      feedbackSpunta(ev, LM.completaAbitudine(b.getAttribute('data-toggle-ab') || ''), 'Abitudine completata', 'flame');
      sezioneAbitudini(corpo);
    });
  });
  corpo.querySelectorAll<HTMLElement>('[data-abdett]').forEach(function (b) {
    b.addEventListener('click', function () {
      apriDettaglioAbitudine(b.getAttribute('data-abdett') || '', function () { sezioneAbitudini(corpo); });
    });
  });
  var nuovaG = presa(corpo.querySelector<HTMLElement>('#agg-ab-giorni'));
  nuovaG.querySelectorAll<HTMLElement>('.giorno-chip').forEach(function (chip) {
    chip.addEventListener('click', function () { toccaGiornoNuovo(corpo, chip); });
  });
  wireRigaAggiunta(corpo, 'agg-ab', function (testo, opz) {
    var giorni = leggiGiorni(presa(opz.querySelector<HTMLElement>('#agg-ab-giorni')));
    var ora = campo(opz, '#agg-ab-ora').value ? comeOra(campo(opz, '#agg-ab-ora').value) : null;
    LM.aggiungiAbitudine(testo, campo(opz, '#agg-ab-area').value, giorni, { ora: ora });
    toast('«' + testo + '» ' + riepilogoGiorni(giorni) + (ora ? ' alle ' + ora : '') + ', da oggi.', 0, 'refresh');
    sezioneAbitudini(corpo);
    /* i giorni tornano vuoti e il fuoco resta nel campo: la scelta valeva
       per quell'abitudine, non per la prossima */
    var i = corpo.querySelector<HTMLElement>('#agg-ab .agg-testo');
    if (i) i.focus({ preventScroll: true });
  });
}

/* La scheda di un'abitudine: quello che prima stava sempre in vista per
   tutte, qui sta per una sola e solo quando serve. In cima c'è oggi
   (fatta / salta), poi la catena, poi le impostazioni. */
export function apriDettaglioAbitudine(id: string, dopo?: () => void): void {
  var h0 = LM.load().abitudini.find(function (x) { return x.id === id; });
  if (!h0) return;
  apriFoglio(h0.testo, 'abitudine', { id: id, dopo: dopo });
}
