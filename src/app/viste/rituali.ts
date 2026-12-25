/* I RITUALI: quali sono, a che punto sono, e quando l'app chiede da sé. Le
   schermate stanno in schermi/rituali/. */
import type { NomeSegno } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import { $sheet, chiudiSheet } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { perId } from '../nodi';
import type { StatoRit } from '../stato';
import { festa } from '../suoni';
import { benvenutoAperto } from './benvenuto';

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
export interface Rituale { id: string; ico: NomeSegno; nome: string; quando: 'giorno' | 'ogni tanto' }
export const RITUALI: Rituale[] = [
  { id: 'mattina',   ico: 'sun',      nome: 'Piano del giorno',      quando: 'giorno' },
  { id: 'registro',  ico: 'ritmo',    nome: 'Sonno e pasti', quando: 'giorno' },
  { id: 'checkin',   ico: 'polso',    nome: 'Check-in',               quando: 'giorno' },
  { id: 'sera',      ico: 'moon',     nome: 'Fine giornata',          quando: 'giorno' },
  { id: 'settimana', ico: 'calendar', nome: 'Bilancio della settimana', quando: 'ogni tanto' }
];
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

/* Le tre domande, e le parole di ogni punto della scala: descrivere ogni livello
   riduce la tendenza a rifugiarsi nel 3. */
export type Voto = 'energia' | 'focus' | 'umore';
export const FACCE = ['😫', '😕', '😐', '🙂', '🤩'];
export const DOMANDE: { id: Voto; eti: string; ico: NomeSegno; domanda: string; ancore: string[] }[] = [
  { id: 'energia', eti: 'Energia', ico: 'batteria', domanda: 'Quanta energia hai?', ancore: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'] },
  { id: 'focus', eti: 'Concentrazione', ico: 'mirino', domanda: 'Quanto riesci a concentrarti?', ancore: ['molto bassa', 'bassa', 'normale', 'alta', 'molto alta'] },
  { id: 'umore', eti: 'Umore', ico: 'smile', domanda: 'Come ti senti?', ancore: ['molto basso', 'basso', 'normale', 'buono', 'molto buono'] }
];

/* I PANNELLI CHE CHIEDONO DA SÉ. Chiuderli vale «non adesso»: senza, chi li
   scaccia se li ritrova davanti al prossimo ricaricamento. La domanda non
   sparisce: resta nei Rituali, e torna da sé domani. */
function chiedi(quale: 'notte' | 'giorno', apri: () => void): void {
  const t = LM.todayKey();
  document.addEventListener('lm:sheet-chiuso', () => { if (!LM.giaChiesto(t, quale)) LM.segnaChiesto(t, quale); }, { once: true });
  apri();
}
function apriChiestaNotte(): void {
  chiedi('notte', () => apriFoglio('Il sonno di stanotte', 'sonno', {}, false, { nome: 'Il sonno di stanotte', apri: apriChiestaNotte }));
}
function apriChiestaGiornata(): void {
  chiedi('giorno', () => apriFoglio('Pasti e attività fatte', 'pasti', {}, false, { nome: 'Pasti e attività fatte', apri: apriChiestaGiornata }));
}
export function apriCheckinVeloce(): void { apriFoglio('Check-in', 'checkin', {}); }

/* QUANDO CHIEDERE. Una volta per apertura, e mai a sproposito: le regole
   stanno tutte qui perché sono la parte che si sbaglia. */
export var vistoPrima = 0;
export function mettiVistoPrima(v: typeof vistoPrima): void { vistoPrima = v; }
function forseChiedere() {
  var s = LM.load();
  if (!s.onboarded) return;
  /* niente domande sopra qualcosa che è già aperto */
  if (!perId('sheet-overlay').hidden) return;
  if (benvenutoAperto()) return;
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
  if (q.giorno.on && min >= LM.minutiDaOra(q.giorno.da) && !LM.giaChiesto(t, 'giorno')) { apriChiestaGiornata(); domandaAperta = 'giorno'; domandaNelRegistro('giorno'); return; }
  /* il check-in si fa comunque: appena apri, una volta al giorno, te lo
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
