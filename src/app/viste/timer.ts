/* IL TIMER e lo schermo della concentrazione. */
import { LM } from '../../dati/dati';
import { ICO } from '../../grafica/icone';
import { LM_PROMEMORIA as P } from '../../promemoria/promemoria';
import { presa } from '../../tipi/presa';
import type { ImpostazioniTimer, Timer as TimerVivo } from '../../tipi/stato';
import { render } from '../app';
import { isolaSfondo, pilaModali } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { avviso, toast } from '../messaggi';
import { $vista, esc } from '../nodi';
import { festeggia } from '../suoni';

/* ============================================================
   VISTA: FOCUS
   ============================================================ */

/* ============================================================
   IL TIMER

   Quattro tipi, e non sono quattro durate: sono quattro modi diversi di
   stare davanti a una cosa.

     · avvio        cinque minuti. Non serve a fare la cosa, serve a
                    COMINCIARLA. Quando il problema è che non si parte, la
                    durata giusta è la più piccola che si riesca ad
                    accettare — e una cosa cominciata tira a tornarci
                    (Zeigarnik). Sul compito che si sta evitando è l'unica
                    offerta sensata.
     · blocco       la durata che la cosa ha già addosso, o venticinque.
                    Un pezzo di tempo dichiarato, con una fine.
     · pomodoro     blocchi con la pausa dentro. La pausa non è un premio,
                    è il pezzo che rende ripetibile il blocco: senza, il
                    secondo blocco non parte mai.
     · libero       conta in avanti, senza traguardo. Per quando dire
                    quanto durerà è già una decisione di troppo — che è
                    esattamente il momento in cui un conto alla rovescia
                    diventa un motivo per non cominciare.

   Tutto quello che serve per sapere a che punto siamo sta nei DATI, in
   istanti assoluti (`fine`, non «restano N minuti»). Quindi: chiudi il
   telefono e va avanti, ricarichi la pagina e c'è ancora, apri un altro
   dispositivo e trova lo stesso numero, senza che nessuno debba raccontare
   niente a nessuno. Il conto alla rovescia non si salva mai, perché un
   conto alla rovescia salvato invecchia appena lo scrivi.
   ============================================================ */
/* I QUATTRO MODI DI CONTARE IL TEMPO. `poi` e `pausa` esistono per uno solo
   ciascuno, e prima erano due campi che comparivano in una riga su quattro. */
export interface TipoTimer {
  nome: string;
  min: number;
  ico: string;
  dice: string;
  eti?: string;
  /* «Solo per partire»: cinque minuti, e poi va avanti da sé di questi */
  poi?: number;
  /* il pomodoro, e nessun altro */
  pausa?: number;
}
export type NomeTimer = 'avvio' | 'blocco' | 'pomodoro' | 'libero';

export const TIPI_TIMER: Record<NomeTimer, TipoTimer> = {
  avvio:    { nome: 'Avvio rapido', min: 5,  eti: '5 min',  ico: 'play', poi: 25,
              dice: '5 minuti, poi altri 25 in automatico.' },
  blocco:   { nome: 'Sessione',        min: 25, eti: '25 min', ico: 'clock',
              dice: 'Un tempo di lavoro con una durata fissa.' },
  pomodoro: { nome: 'Pomodoro',         min: 25, pausa: 5, ico: 'refresh',
              dice: '25 minuti di lavoro e 5 di pausa, a ripetizione.' },
  libero:   { nome: 'Cronometro',       min: 0,  ico: 'durata',
              dice: 'Conta il tempo finché non lo fermi.' }
};

let battitoTimer2: ReturnType<typeof setInterval> | null = null;

/* I TIPI COME LI HAI REGOLATI TU. `TIPI_TIMER` sono i valori di partenza;
   le durate vere stanno nelle impostazioni (Impostazioni → Timer). */
export function tipiTimer(): Record<NomeTimer, TipoTimer> {
  const r = (LM.load().profilo.timer || {}) as ImpostazioniTimer;
  const n = function (v: number | undefined, d: number): number { return typeof v === 'number' && v > 0 ? v : d; };
  const avvio = n(r.avvio, 5), poi = n(r.poi, 25), blocco = n(r.blocco, 25), pom = n(r.pomodoro, 25), pausa = n(r.pausa, 5);
  return {
    avvio: Object.assign({}, TIPI_TIMER.avvio, { min: avvio, poi: poi, eti: avvio + ' min',
      dice: avvio + ' minuti, poi altri ' + poi + '.' }),
    blocco: Object.assign({}, TIPI_TIMER.blocco, { min: blocco, eti: blocco + ' min' }),
    pomodoro: Object.assign({}, TIPI_TIMER.pomodoro, { min: pom, pausa: pausa,
      dice: pom + ' minuti di lavoro e ' + pausa + ' di pausa, a ripetizione.' }),
    libero: TIPI_TIMER.libero
  };
}
/* la pausa dopo il blocco numero `ciclo`: ogni quattro, quella lunga */
function pausaDopo(ciclo: number): number {
  const r = (LM.load().profilo.timer || {}) as ImpostazioniTimer;
  const corta = r.pausa && r.pausa > 0 ? r.pausa : 5;
  const lunga = r.pausaLunga && r.pausaLunga > 0 ? r.pausaLunga : 0;
  return lunga && ciclo % 4 === 0 ? lunga : corta;
}

/* QUESTO DISPOSITIVO. Il timer sa chi lo fa andare: con due telefoni aperti
   sullo stesso account tutti e due vedono lo stesso timer, ma i minuti li
   scrive uno solo. Se quello sparisce (chiuso, spento) un altro, passati due
   minuti dalla scadenza, prende il suo posto. */
const QUESTO: string = (function () {
  try {
    let v = localStorage.getItem('lm-dispositivo');
    if (!v) { v = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('lm-dispositivo', v); }
    return v;
  } catch (_e) { return 'd-senza-memoria'; }
})();
function mioTimer(t: TimerVivo): boolean { return !t.dispositivo || t.dispositivo === QUESTO; }

export function timerOra(): TimerVivo | null { return LM.timerVivo(); }
export function timerDiQuesta(id: string): TimerVivo | null { const t = timerOra(); return t && t.azioneId === id ? t : null; }

/* quanti millisecondi mancano (o sono passati, per il libero) */
export function timerResta(t: TimerVivo | null): number {
  if (!t) return 0;
  if (t.inPausa) return Math.max(0, (t.pausaFine || 0) - Date.now());
  const ora = t.fermoDa || Date.now();
  if (t.tipo === 'libero') return ora - t.inizio;
  return Math.max(0, t.fine - ora);
}
/* PAUSA A MANO: il tempo si ferma; alla ripresa inizio e fine slittano di
   quanto è durata la pausa, così i minuti registrati restano solo quelli veri */
function sospendiTimer(): void {
  const t = timerOra();
  if (!t || t.inPausa || t.fermoDa) return;
  LM.aggiornaTimerDati({ fermoDa: Date.now() });
  if (concentrazioneAperta()) disegnaConcentrazione();
  passoTimer();
}
function riprendiDaPausa(): void {
  const t = timerOra();
  if (!t || !t.fermoDa) return;
  const d = Date.now() - t.fermoDa;
  LM.aggiornaTimerDati({ fermoDa: 0, inizio: t.inizio + d, fine: t.fine ? t.fine + d : t.fine });
  if (concentrazioneAperta()) disegnaConcentrazione();
  passoTimer();
}
export function fmtCrono(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60), ss = ('0' + (sec % 60)).slice(-2);
  if (m < 60) return m + ':' + ss;
  return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2) + ':' + ss;
}

/* la musica di quell'area, o quella di sempre */
export function musicaPer(areaId: string | null | undefined): string {
  const m = LM.load().profilo.musica || {};
  return (areaId && m.aree && m.aree[areaId]) || m.predefinita || '';
}
export function apriMusica(url: string): void {
  if (!url) return;
  /* si apre nell'app di Spotify o di YouTube Music: è lei che continua a
     suonare a schermo spento. Il timer va avanti per conto suo, perché
     conta dall'orologio e non dai secondi passati sulla pagina. */
  try { window.open(url, '_blank', 'noopener'); } catch (_e) { location.href = url; }
}

export function avviaTimer(azioneId: string | null, minuti: number | null, areaId?: string | null, tipo?: NomeTimer, testo?: string, giaChiesto?: boolean): void {
  /* UN TIMER STA GIÀ ANDANDO SU UN ALTRO DISPOSITIVO: non lo si butta via
     senza dirlo. Lo si guarda qui, oppure lo si sostituisce. */
  const altro = timerOra();
  if (altro && !mioTimer(altro) && !giaChiesto) {
    const az0 = LM.load().azioni.find(function (x) { return x.id === altro.azioneId; });
    avviso({
      titolo: 'Timer già attivo su un altro dispositivo',
      testo: '«' + ((az0 && az0.testo) || altro.testo || 'Concentrazione') + '», ' +
        (altro.tipo === 'libero' ? 'da ' : 'ancora ') + fmtCrono(timerResta(altro)) + '.',
      azione: 'Sostituisci', annulla: 'Mostra il timer attivo'
    }, function () {
      fermaTimer(true);
      avviaTimer(azioneId, minuti, areaId, tipo, testo, true);
    }, function () { battitoTimerAvvia(); apriConcentrazione(); });
    return;
  }
  if (altro && mioTimer(altro)) fermaTimer(true);
  const quale: NomeTimer = tipo || 'blocco';
  const T = tipiTimer()[quale];
  const min = minuti != null ? minuti : T.min;
  const ora = Date.now();
  const az = azioneId ? LM.load().azioni.find(function (x) { return x.id === azioneId; }) : null;
  LM.avviaTimerDati({
    azioneId: azioneId, areaId: areaId || null, tipo: quale,
    testo: testo || '', inizio: ora, durata: min,
    fine: min > 0 ? ora + min * 60000 : 0,
    ciclo: 1, inPausa: false, pausaFine: 0,
    fermatoA: 0,
    /* SE ERI DENTRO, CI TORNI: si segna dov'eri, e si torna lì */
    concentrato: true,
    dispositivo: QUESTO
  });
  battitoTimerAvvia();
  apriConcentrazione();
  render();
  const mus = LM.load().profilo.musica;
  if (mus && mus.conTimer) apriMusica(musicaPer(areaId || (az ? az.areaId : null)));
}

/* i minuti che il timer ha davvero macinato, per il conto delle aree */
function minutiFatti(t: TimerVivo | null): number {
  if (!t) return 0;
  if (t.inPausa) return 0;
  const ora = t.fermoDa || Date.now();
  if (t.tipo === 'libero') return Math.round((ora - t.inizio) / 60000);
  return Math.round((t.durata * 60000 - Math.max(0, t.fine - ora)) / 60000);
}
/* il blocco che si chiude diventa una riga: l'id è il suo inizio, così due
   dispositivi che lo chiudono insieme ne scrivono uno solo */
function chiudiBlocco(t: TimerVivo, minuti: number): string | null {
  if (minuti < 1) return null;
  const st = LM.load();
  const a = st.azioni.find(function (x) { return x.id === t.azioneId; });
  /* il timer può essere su un'abitudine: l'area è la sua */
  const h = a ? null : st.abitudini.find(function (x) { return x.id === t.azioneId; });
  const area = t.areaId || (a ? a.areaId : (h ? h.areaId : null));
  const id = 'ses-' + t.inizio;
  LM.registraSessione({ id: id, areaId: area, azioneId: t.azioneId, testo: (a && a.testo) || (h && h.testo) || t.testo || '',
    tipo: t.tipo, inizio: t.inizio, minuti: minuti });
  return id;
}

export function fermaTimer(registra?: boolean): string | null {
  const t = timerOra();
  if (battitoTimer2) { clearInterval(battitoTimer2); battitoTimer2 = null; }
  let id: string | null = null;
  if (t && registra) id = chiudiBlocco(t, minutiFatti(t));
  LM.fermaTimerDati();
  chiudiConcentrazione();
  return id;
}
/* LASCI UNA COSA A METÀ (rimandata, saltata): il suo timer si ferma, ma i
   minuti fatti sono fatti e si scrivono. Il timer di un'ALTRA cosa non si
   tocca: qui si fermava qualunque timer, e senza scrivere niente. */
export function minutiDiQuesta(id: string): string {
  const t = timerDiQuesta(id);
  if (!t) return '';
  const m = minutiFatti(t);
  return fermaTimer(true) ? ' ' + m + (m === 1 ? ' minuto registrato.' : ' minuti registrati.') : '';
}
/* dopo aver fermato: i minuti scritti, e la strada per correggerli */
function dopoFermato(id: string | null, testo: string, icona: string, xp?: number): void {
  toast(testo, xp || 0, icona, id ? { eti: 'Modifica', fai: function () { apriSessioni(); } } : undefined);
}
export function apriSessioni(): void { apriFoglio('Sessioni del timer', 'sessioni', {}); }

/* IL BATTITO. Non ridisegna la pagina: scrive due numeri dove servono. */
export function battitoTimerAvvia(): void {
  if (battitoTimer2) return;
  battitoTimer2 = setInterval(passoTimer, 250);
}

/* «HO CONTINUATO A LAVORARE». La pausa non l'hai fatta: il tempo da quando
   è finito il blocco torna lavoro, e il blocco nuovo parte da lì. */
function pausaSaltata(): void {
  const t = timerOra();
  if (!t || !t.inPausa) return;
  const da = t.pausaDa || Date.now();
  LM.aggiornaTimerDati({ inPausa: false, pausaFine: 0, pausaDa: 0, inizio: da,
    fine: da + t.durata * 60000, ciclo: (t.ciclo || 1) + 1, dispositivo: QUESTO });
  toast('Pausa saltata. Il timer continua a contare il lavoro.', 0, 'play');
  disegnaConcentrazione(); render();
}

export function passoTimer(): void {
  const t = timerOra();
  if (!t) { if (battitoTimer2) { clearInterval(battitoTimer2); battitoTimer2 = null; } return; }
  const resta = timerResta(t);
  const quota = t.tipo === 'libero' ? 0
    : (t.inPausa
      ? 1 - resta / Math.max(1, (t.pausaFine || 0) - (t.pausaDa || (t.pausaFine || 0) - 300000))
      : Math.min(1, 1 - resta / Math.max(1, t.durata * 60000)));
  document.querySelectorAll<HTMLElement>('[data-timer-cifre]').forEach(function (e) { e.textContent = fmtCrono(resta); });
  document.querySelectorAll<HTMLElement>('[data-timer-anello]').forEach(function (e) { e.style.setProperty('--p', quota.toFixed(4)); });
  if (t.tipo === 'libero' || t.fermoDa) return;
  if (resta > 0) return;
  /* IL TEMPO È FINITO. Se lo fa andare un altro dispositivo, è lui che
     scrive; qui si aspetta. Se dopo due minuti non l'ha fatto (spento,
     chiuso), lo si prende qui. */
  const scaduto = t.inPausa ? (t.pausaFine || 0) : t.fine;
  if (!mioTimer(t) && Date.now() - scaduto < 120000) return;
  /* IL TIMER DI UN ALTRO DISPOSITIVO, PRESO IN CARICO: in silenzio. Quello
     che c'è da scrivere si scrive, ma niente coriandoli, suoni, messaggi o
     notifiche per una cosa che è finita altrove — magari ore fa, col
     telefono chiuso: aprendo il computer la mattina dopo partiva la festa
     del timer di ieri (sync silenziosa) */
  const qui = mioTimer(t);
  const io = { dispositivo: QUESTO };
  if (t.inPausa) {
    const ora = Date.now();
    LM.aggiornaTimerDati(Object.assign({ inPausa: false, pausaFine: 0, pausaDa: 0, inizio: ora,
      fine: ora + t.durata * 60000, ciclo: (t.ciclo || 1) + 1 }, io));
    if (qui) {
      festeggia('leggero');
      toast('Pausa finita. Inizia la sessione ' + ((t.ciclo || 1) + 1) + '.', 0, 'refresh');
      avvisoFuori('Pausa finita', 'Inizia una nuova sessione.');
    }
    disegnaConcentrazione(); render();
    return;
  }
  if (t.tipo === 'pomodoro') {
    chiudiBlocco(t, t.durata);
    const p = pausaDopo(t.ciclo || 1);
    LM.aggiornaTimerDati(Object.assign({ inPausa: true, pausaDa: t.fine, pausaFine: t.fine + p * 60000 }, io));
    if (qui) {
      festeggia('leggero');
      toast('Sessione finita. ' + p + ' minuti di pausa.', 0, 'durata');
      avvisoFuori('Sessione finita', p + ' minuti di pausa.');
    }
    disegnaConcentrazione(); render();
    return;
  }
  /* I MINUTI PER PARTIRE NON SI FERMANO: registra quelli fatti e riparte da
     solo con un blocco intero. Chi voleva smettere ha «Basta così». */
  const tipi = tipiTimer();
  if (t.tipo === 'avvio' && tipi.avvio.poi) {
    chiudiBlocco(t, t.durata);
    const pezzo = tipi.avvio.poi;
    LM.aggiornaTimerDati(Object.assign({ tipo: 'blocco' as NomeTimer, inizio: t.fine, durata: pezzo,
      fine: t.fine + pezzo * 60000, ciclo: (t.ciclo || 1) + 1, daAvvio: true }, io));
    if (qui) {
      festeggia('leggero');
      toast('Avvio rapido completato. Il timer continua per ' + pezzo + '.', 0, 'play');
      avvisoFuori('Avvio rapido completato', 'Il timer continua per ' + pezzo + ' minuti.');
    }
    disegnaConcentrazione(); render();
    return;
  }
  const cosa = LM.load().azioni.find(function (x) { return x.id === t.azioneId; });
  const idS = chiudiBlocco(t, t.durata);
  LM.fermaTimerDati();
  if (battitoTimer2) { clearInterval(battitoTimer2); battitoTimer2 = null; }
  chiudiConcentrazione();
  if (qui) {
    festeggia('pieno');
    dopoFermato(idS, 'Timer finito. ' + t.durata + ' minuti registrati.', 'durata');
    avvisoFuori('Timer finito', cosa ? cosa.testo : 'Il tempo è terminato.');
  } else if (window.LMLog) window.LMLog.add('info', 'timer', 'timer di un altro dispositivo finito da più di due minuti: chiuso da qui, in silenzio', t.durata + ' minuti registrati');
  render();
}
function avvisoFuori(titolo: string, testo: string): void {
  /* un messaggio dentro l'app lo vedi solo se stai guardando l'app, e il
     timer serve proprio per andare a fare la cosa: la fine deve poter
     arrivare anche da fuori. È l'unica notifica che il web sa dare senza un
     server, perché la pagina è ancora viva. */
  P.locale(titolo, testo, '#/oggi');
}

/* ============================================================
   SCEGLIERE IL TIMER

   Quattro voci, non quattro numeri. Un elenco di durate («5 · 10 · 25 ·
   50») chiede di decidere quanto durerà una cosa che non è ancora
   cominciata, che è una domanda a cui nel momento sbagliato non si sa
   rispondere — e restarci sopra è un ottimo modo per non cominciare.
   Quattro modi di stare davanti alla cosa si scelgono in un colpo, perché
   uno dei quattro è come ti senti adesso.
   Il minutaggio del blocco lo porta la cosa stessa (la durata che le hai
   dato trascinandola nella Giornata); dove non c'è, venticinque.
   ============================================================ */
export function scegliTimer(azioneId: string | null, areaId?: string | null, testo?: string, minBlocco?: number, chiedi?: boolean): void {
  /* IL TIMER DI SEMPRE PARTE SUBITO: se in Impostazioni ne hai scelto uno,
     il tocco su «Timer» lo avvia senza domande. Per cambiarlo c'è «Cambia»
     nello schermo della concentrazione. */
  const pred = (LM.load().profilo.timer || {}).predefinito;
  if (pred && !chiedi) {
    avviaTimer(azioneId, pred === 'blocco' && minBlocco ? minBlocco : null, areaId, pred, testo || '');
    return;
  }
  apriFoglio('Timer', 'timer', { azioneId: azioneId, areaId: areaId, testo: testo, minBlocco: minBlocco });
}

/* ============================================================
   CONCENTRAZIONE — lo schermo che non ha niente da dire

   Mentre il timer gira, tutto il resto dell'app è una distrazione con le
   credenziali in regola: le altre cose di oggi, il conteggio, la barra in
   basso che porta altrove. Sono esattamente le cose che a una testa che
   corre offrono una via d'uscita legittima dalla cosa che sta facendo.
   Quindi restano: la frase di cosa stai facendo, il tempo, e due comandi.

   Le scelte, una per una:
     · fondo quasi nero, niente vetro. Meno luce vuol dire
       meno cose che chiedono attenzione, e di sera vuol dire anche meno
       luce blu addosso mentre lavori.
     · il tempo è grandissimo e in cifre tabulari, così le cifre non
       ballano di larghezza a ogni secondo. Un numero che si muove da solo
       è un movimento nel campo visivo, e un movimento chiama l'occhio.
     · l'anello si riempie: dice a che punto sei senza doverlo leggere.
     · «Fatto» è il comando pieno, perché è quello che si spera di premere.
       «Ferma» è smorzato e sta sotto: fermarsi va potuto fare in un tocco,
       ma non va invitato.
     · in pausa cambia colore e lo dice, perché una pausa in cui non sai di
       essere in pausa è solo tempo perso.
     · si esce anche con Esc e col tasto indietro del telefono, e uscendo
       il timer NON si ferma: uscire dallo schermo e smettere sono due cose
       diverse, e confonderle costa il lavoro fatto.
   ============================================================ */
export let $conc: HTMLElement | null = null;
export function apriConcentrazione(): void {
  const t = timerOra();
  if (!t) return;
  if (!$conc) {
    const c = document.createElement('div');
    c.className = 'concentra';
    c.setAttribute('role', 'dialog');
    c.setAttribute('aria-modal', 'true');
    c.setAttribute('aria-label', 'Timer a schermo intero');
    c.tabIndex = -1;
    document.body.appendChild(c);
    $conc = c;
  }
  const nuova = !concentrazioneAperta();
  disegnaConcentrazione();
  document.body.classList.add('in-concentrazione');
  /* si dichiarava una finestra modale e non lo era: col Tab si finiva sui
     tasti della pagina coperta. Adesso il resto è inerte e il fuoco entra */
  isolaSfondo(true);
  const pannello = $conc;
  if (nuova && pannello) setTimeout(function () { if (concentrazioneAperta() && !pilaModali.length) pannello.focus(); }, 30);
  if (!t.concentrato) LM.aggiornaTimerDati({ concentrato: true });
  battitoTimerAvvia();
}
export function disegnaConcentrazione(): void {
  const t = timerOra();
  const c = $conc;
  if (!c || !t) return;
  const T = tipiTimer()[t.tipo];
  const az = LM.load().azioni.find(function (x) { return x.id === t.azioneId; });
  const musica = musicaPer(t.areaId || (az ? az.areaId : null));
  const titolo = (az && az.testo) || t.testo || 'Concentrazione';
  c.innerHTML =
    '<button class="conc-esci" id="conc-esci" aria-label="Torna all’app">' + ICO('x', 18) + '</button>' +
    '<div class="conc-dentro">' +
    '<div class="conc-tipo">' + ICO(T.ico, 13) + ' ' +
    (t.inPausa ? 'Pausa' : (t.fermoDa ? 'In pausa' : T.nome)) +
    (t.tipo === 'pomodoro' && !t.inPausa ? ' · blocco ' + (t.ciclo || 1) : '') + '</div>' +
    '<h2 class="conc-cosa">' + esc(titolo) + '</h2>' +
    '<div class="conc-anello' + (t.inPausa || t.fermoDa ? ' in-pausa' : '') + '" data-timer-anello style="--p:0">' +
    '<div class="conc-cifre" data-timer-cifre>' + fmtCrono(timerResta(t)) + '</div>' +
    '<div class="conc-eti">' + (t.tipo === 'libero' ? 'trascorsi' : (t.inPausa ? 'di pausa' : 'restano')) + '</div>' +
    '</div>' +
    '<div class="conc-tasti">' +
    (t.inPausa ? '<button class="btn btn-grande btn-tinta" id="conc-continuato">' + ICO('play', 18) + ' Salta la pausa</button>' : '') +
    (!t.inPausa ? '<button class="btn btn-grande btn-tinta" id="conc-sospendi">' + (t.fermoDa ? ICO('play', 18) + ' Riprendi' : ICO('pause', 18) + ' Pausa') + '</button>' : '') +
    '<button class="btn btn-ok btn-grande" id="conc-fatto">' + ICO('check', 18) + ' Fatto</button>' +
    '<button class="btn btn-mini btn-ghost" id="conc-ferma">' + ICO('fineperiodo', 15) + ' ' +
    'Termina sessione</button>' +
    '<div class="conc-altri">' +
    (musica ? '<button class="btn btn-mini btn-ghost" id="conc-musica">' + ICO('cuffie', 15) + ' Musica</button>' : '') +
    '<button class="btn btn-mini btn-ghost" id="conc-cambia">' + ICO('refresh', 15) + ' Cambia timer</button>' +
    '</div>' +
    '</div></div>';
  presa(c.querySelector<HTMLElement>('#conc-esci')).addEventListener('click', chiudiConcentrazione);
  presa(c.querySelector<HTMLElement>('#conc-ferma')).addEventListener('click', function () {
    const m = minutiFatti(t);
    const id = fermaTimer(true);
    dopoFermato(id, id ? m + (m === 1 ? ' minuto registrato.' : ' minuti registrati.') : 'Timer fermato. Sotto un minuto la sessione non si registra.', 'durata');
    render();
  });
  const sosp = c.querySelector<HTMLElement>('#conc-sospendi');
  if (sosp) sosp.addEventListener('click', function () { if (timerOra()?.fermoDa) riprendiDaPausa(); else sospendiTimer(); });
  const cont = c.querySelector<HTMLElement>('#conc-continuato');
  if (cont) cont.addEventListener('click', pausaSaltata);
  const mu = c.querySelector<HTMLElement>('#conc-musica');
  if (mu) mu.addEventListener('click', function () { apriMusica(musica); });
  presa(c.querySelector<HTMLElement>('#conc-cambia')).addEventListener('click', function () {
    /* il nuovo prende il posto di questo: i minuti fatti restano */
    scegliTimer(t.azioneId, t.areaId, t.testo, undefined, true);
  });
  presa(c.querySelector<HTMLElement>('#conc-fatto')).addEventListener('click', function () {
    /* UN TIMER LIBERO PUÒ NON ESSERE ATTACCATO A NIENTE: `azioneId` è
       nullabile per costruzione, e senza questo controllo si chiamava
       `completaAzione(null)` — che non trova niente e non dice niente. */
    const id = t.azioneId;
    fermaTimer(true);
    if (!id) { festeggia('pieno'); render(); return; }
    const s = LM.load();
    const ab = s.abitudini.some(function (h) { return h.id === id; });
    const xp = ab ? LM.completaAbitudine(id) : LM.completaAzione(id);
    festeggia('pieno');
    toast(ab ? 'Abitudine completata.' : 'Attività completata.', xp, ab ? 'refresh' : 'check');
    render();
  });
  passoTimer();
}
export function chiudiConcentrazione(): void {
  const era = document.body.classList.contains('in-concentrazione');
  document.body.classList.remove('in-concentrazione');
  if ($conc) { $conc.innerHTML = ''; }
  if (era) {
    isolaSfondo(pilaModali.length > 0);
    if (!pilaModali.length) { try { $vista.focus({ preventScroll: true }); } catch (e) { void e; } }
  }
  /* uscire dallo schermo pieno e fermare il timer sono due cose diverse:
     qui si segna solo che non ci sei più dentro */
  if (era && LM.timerVivo()) LM.aggiornaTimerDati({ concentrato: false });
}
export function concentrazioneAperta(): boolean { return document.body.classList.contains('in-concentrazione'); }
