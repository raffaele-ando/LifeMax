/* L'APP: AVVIO E DISEGNO. `render` disegna la vista, gli ascoltatori la
   ridisegnano quando cambiano dati, account o indirizzo, `avvia` fa partire tutto.
   Non importa React: chi disegna si iscrive in iscrizioni.ts, e a farlo è
   registro-schermi.tsx. Va importato per primo (vedi main.tsx): così gli altri
   file di questa cartella sono già pronti quando il suo corpo gira. */
import { LM } from '../dati/dati';
import { avviaScorrimento } from '../gesti/scorri';
import { avviaIcone } from '../gesti/icone';
import { nascondiSuggerimento } from '../grafica/suggerimento';
import { presa } from '../tipi/presa';
import { avviaAccount, bandaDemo } from './account';
import { applicaTema, avviaAspetto } from './aspetto';
import { avviaCampi } from './campi';
import { $sheet, animaIngresso, avviaFogli, chiudiSheet, disegnaTestaFoglio } from './fogli';
import { SCHERMI } from './iscrizioni';
import { avviaMessaggi, avviso, avvisoAperto, toast } from './messaggi';
import { aggiornaNav, gruppoDi, vistaCorrente } from './navigazione';
import { $vista } from './nodi';
import { $ovl, avviaNotaRapida } from './nota-rapida';
import { schermo } from './stato';
import { avviaSuoni } from './suoni';
import { fuocoScelto, ultimoFuocoKey } from './viste/adesso';
import { apriBenvenuto, benvenutoAperto, chiudiBenvenuto } from './viste/benvenuto';
import { apriDiagnostica, apriEsempio } from './viste/impostazioni';
import { avviaRituali, chiediQuandoAllineato, chiudiDomandaRisposta, mettiVistoPrima } from './viste/rituali';
import { apriConcentrazione, battitoTimerAvvia, chiudiConcentrazione, concentrazioneAperta, disegnaConcentrazione, passoTimer, timerOra } from './viste/timer';

/* GLI ASCOLTATORI, IN ORDINE. Ogni file dice i suoi in una funzione, e qui si
   chiamano nell’ordine in cui erano scritti quando il file era uno solo: due
   ascoltatori dello stesso evento girano nell’ordine in cui si mettono. */
avviaAspetto();
avviaCampi();
avviaAccount();
avviaMessaggi();
avviaNotaRapida();
avviaFogli();
avviaSuoni();
avviaRituali();


/* ---------- render ---------- */

/* L'animazione d'ingresso serve quando CAMBI pagina, non ogni volta che
   spunti qualcosa: se la si riavvia a ogni ridisegno tutto sembra
   "sfarfallare" e sparire/riapparire. Qui la si concede solo alla vera
   navigazione, e si conserva la posizione di scorrimento quando la pagina
   è la stessa — così gli elementi restano fermi sotto il dito. */
/* dove stava la sezione di prima nella sua riga di linguette: serve a
   sapere da che parte deve entrare quella nuova */
var postoSezione = -1;
function postoDi(id: string): number {
  var g = gruppoDi(id);
  if (!g || !g.viste) return -1;
  for (var i = 0; i < g.viste.length; i++) if (presa(g.viste[i]).id === id) return i;
  return -1;
}

var vistaMostrata = '';


export function render() {
  var s = LM.load();
  if (!s.onboarded) {
    apriBenvenuto();
    return;
  }
  chiudiBenvenuto();
  nascondiSuggerimento();
  aggiornaNav();
  bandaDemo();
  var v = vistaCorrente();
  var cambioPagina = v !== vistaMostrata;
  /* dentro la stessa porta si cambia sezione, non pagina: è quello che
     succede fra Adesso, La giornata e Rituali */
  const cambioSezione = !!(cambioPagina && vistaMostrata &&
    gruppoDi(v).id === gruppoDi(vistaMostrata).id);
  var scrollPrima = cambioPagina ? 0 : (window.scrollY || document.documentElement.scrollTop || 0);
  /* IL RAMO PER REACT NON C'È PIÙ, ed è la cosa migliore che sia successa a
     questa funzione. Qui c'era un `if`: React se la schermata era fra quelle
     convertite e l'interruttore era acceso, il codice di prima se no.
     Adesso c'è un disegno solo per ogni indirizzo, e lo fa chi si è iscritto
     al registro.

     NIENTE `innerHTML = ''` QUI, e questo resta. Sembra la cosa prudente —
     si pulisce e si ridisegna — ed è invece il modo di rompere React in
     silenzio: quei nodi li possiede lui, e svuotarli glieli porta via mentre
     crede ancora di averli. Al primo montaggio non si vede niente (ci pensa
     `createRoot`, che il contenitore lo pulisce da sé); dal secondo giro in
     poi riconcilia contro nodi che non esistono più e disegna nel vuoto. Era
     la linguetta «Da fare» che restava bianca. */
  var disegna = SCHERMI[v];
  if (disegna) disegna($vista);
  $vista.classList.toggle('vista-oggi', v === 'oggi');
  vistaMostrata = v;
  /* lo schermo della concentrazione è una schermata anche lui: se è aperto
     va ridisegnato con tutto il resto, se no resta a dire «blocco 1» mentre
     il pomodoro è già passato alla pausa */
  if (concentrazioneAperta()) disegnaConcentrazione();
  var postoOra = postoDi(v);
  var verso = (cambioSezione && postoSezione >= 0 && postoOra >= 0)
    ? (postoOra > postoSezione ? 1 : (postoOra < postoSezione ? -1 : 0)) : 0;
  postoSezione = postoOra;
  if (cambioPagina) { animaIngresso($vista, cambioSezione, verso); window.scrollTo(0, 0); }
  else if (scrollPrima) window.scrollTo(0, scrollPrima);
}

window.addEventListener('hashchange', function () {
  if (vistaCorrente() !== 'rituali') schermo.sottoRituale = null;
  /* il Diario si apre dal Profilo dentro la pagina dell'Andamento: uscendo,
     l'Andamento torna al suo Riepilogo, se no al ritorno c'era ancora il Diario */
  if (vistaCorrente() !== 'plancia') schermo.sezPlancia = 'riepilogo';
  chiudiSheet();
  render();
});

function staDigitando() {
  return /input|textarea|select/i.test(document.activeElement && document.activeElement.tagName || '');
}

/* login/logout: aggiorna l'interfaccia. Durante l'onboarding evita di
   ricostruire i campi (perderebbe ciò che l'utente sta scrivendo): se
   è arrivato un utente carica i suoi dati, altrimenti aggiorna solo il
   pulsante di accesso dell'onboarding. */
let accountVisto = '-';
window.addEventListener('lm:auth', function () {
  var inOnboarding = benvenutoAperto();
  /* la nuvola può non esserci affatto: senza SDK non c'è nessun utente */
  const chi = window.LM_AUTH ? window.LM_AUTH.user : null;
  /* LO STESSO ACCOUNT DI PRIMA: niente da ridisegnare. La nuvola manda
     questo evento anche quando l'ascolto degli altri dispositivi cade e si
     riattacca (una galleria, il Wi-Fi che cambia): prima ogni volta si
     ridisegnava la schermata intera. Si aggiorna solo la riga dell'account. */
  const firma = (chi ? chi.uid : '') + '|' + (window.LM_AUTH && window.LM_AUTH.available ? 1 : 0);
  const stesso = firma === accountVisto;
  accountVisto = firma;
  if (stesso && !inOnboarding) {
    return;
  }
  /* il benvenuto si aggiorna da sé (usaAccount) */
  if (inOnboarding && !chi) return;
  if (staDigitando() && !chi) return;
  render();
});

/* L'ESEMPIO NON ENTRA NELL'ACCOUNT SENZA CHIEDERE.
   La prima sincronizzazione UNISCE, apposta, per non perdere niente. Ma se
   su questo dispositivo ci sono i DATI DI ESEMPIO, unire vuol dire infilare
   otto settimane di roba inventata dentro a un account vero — e da una
   fusione non si torna indietro: aggiungono tutte le strade, la fusione,
   l'importazione da un file, «riprendi una copia». È successo, e chi l'ha
   subito non aveva nessun modo di rimediare.
   L'app non può sapere da sé se quell'esempio è ancora esempio o se ci hai
   lavorato sopra per un mese. Quindi non decide: chiede. */
/* NELL'ACCOUNT C'È L'ESEMPIO: è entrato prima che l'app sapesse tenerlo
   fuori. Lo si dice una volta, all'accesso, e lo si toglie con un tocco. */
window.addEventListener('lm:esempio-nell-account', function (e) {
  var n = (e && e.detail) || 0;
  if (!n) return;
  /* «Lascia stare» vale finché non cambia niente: non lo si richiede a ogni apertura */
  try { if (localStorage.getItem('lm-esempio-lasciato') === String(n)) return; } catch (_e) { /* chiede */ }
  /* …e vale su tutti i dispositivi: il «Non ora» sta nei dati */
  if (LM.load().profilo.esempioLasciato === n) return;
  avviso({
    titolo: 'Dati di esempio nell’account',
    testo: 'Tra i tuoi dati ci sono dati di esempio. Controllali prima di rimuoverli.',
    azione: 'Mostra dati di esempio',
    annulla: 'Non ora'
  }, function () { apriEsempio();
  }, function () {
    try { localStorage.setItem('lm-esempio-lasciato', String(n)); } catch (_e) { /* pazienza */ }
    const st = LM.load(); st.profilo.esempioLasciato = n; LM.save();
  });
});

/* aggiornamento arrivato da un altro dispositivo */
var remotoInAttesa = false;
window.addEventListener('lm:remote', function () {
  /* MENTRE SCRIVI NON SI RIDISEGNA — MA NON SI DIMENTICA.
     Ridisegnare sotto le dita butterebbe via quello che stai scrivendo.
     Prima però il ridisegno si perdeva e basta: la modifica arrivata da un
     altro dispositivo restava nei dati e non compariva sullo schermo
     finché non succedeva qualcos'altro. Fino a una ricarica, esattamente
     la cosa che non deve servire. Adesso si tiene da parte e si fa appena
     il campo perde il fuoco. */
  /* E SENZA DIRLO (sync silenziosa). Qui c'era «Dati aggiornati da un altro
     dispositivo» a ogni cosa arrivata: in una mattina, decine. Quello che è
     arrivato si vede, e basta; chi vuole il dettaglio ha il Registro. Una
     domanda aperta a cui il cloud ha appena portato la risposta si chiude. */
  chiudiDomandaRisposta();
  if (staDigitando()) { remotoInAttesa = true; return; }
  render();
});
document.addEventListener('focusout', function () {
  if (!remotoInAttesa) return;
  setTimeout(function () {
    if (staDigitando() || !remotoInAttesa) return;
    remotoInAttesa = false;
    render();
  }, 120);
});

/* cambio area di un'azione (da Focus o dal Diario), anche a distanza
   di tempo — listener delegato unico */
document.addEventListener('change', function (e) {
  const sel = e.target as HTMLSelectElement | null;
  if (sel && sel.matches && sel.matches('select[data-azione-area]')) {
    LM.cambiaAreaAzione(sel.getAttribute('data-azione-area') || '', sel.value);
    toast('Area aggiornata.', 0, 'check');
    render();
  }
});

/* il cloud rifiuta da un pezzo e serve qualcosa da te: una volta, con la
   strada per vedere il dettaglio (la pazienza e il «una volta» li decide
   `problema` in nuvola.ts) */
window.addEventListener('lm:problema-cloud', function (e) {
  const d = e.detail;
  if (d && d.testo) toast(d.testo, 0, 'cloud', { eti: 'Dettagli', fai: apriDiagnostica });
});

/* Esc chiude il pannello se aperto */
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !$sheet.hidden) chiudiSheet();
});

/* il salvataggio locale non funziona: meglio dirlo subito e chiaramente,
   così puoi esportare i dati prima di perderli */
document.addEventListener('lm:errore-salvataggio', function () {
  toast('Dati non salvati: lo spazio del browser potrebbe essere esaurito. Vai in Impostazioni e tocca «Esporta dati».', 0, 'cloud');
});
/* una copia di sicurezza non si è scritta (V4-02): prima succedeva in
   silenzio. Dove l'operazione si ferma lo dice già `senzaSpazio`; qui per
   quelle che non si fermano (entrare in un account, uscirne). */
document.addEventListener('lm:copia-non-scritta', function () {
  setTimeout(function () {
    if (avvisoAperto) return;
    toast('Backup non creato: lo spazio del browser è pieno. Vai in Impostazioni e tocca «Esporta dati».', 0, 'avviso');
  }, 0);
});

/* OROLOGIO VIVO: ogni 15s aggiorna la barra della giornata e la linea
   "adesso", così vedi che ora è e in che punto del piano sei senza dover
   ricaricare. Se cambia la cosa da fare in questo momento (e non l'hai
   scelta tu), la schermata Oggi si aggiorna da sola. */
function battito() {
  if (benvenutoAperto()) return;
  var v = vistaCorrente();
  if (v === 'oggi') {
    var occupato = staDigitando() || !$sheet.hidden || timerOra() || fuocoScelto;
    if (occupato) return;
    var a = LM.azioneAdesso();
    var key = (a.azione ? a.azione.id : '') + '|' + a.stato;
    if (key !== ultimoFuocoKey) render(); // la cosa da fare adesso è cambiata
  }
}
/* a schermo spento o in un'altra scheda non serve battere (batteria); al
   ritorno si riallinea subito, senza aspettare il prossimo giro. */
let battitoTimer: ReturnType<typeof setInterval> | null = null;
function avviaBattito() {
  if (battitoTimer) return;
  battitoTimer = setInterval(battito, 15000);
}
function fermaBattito() { if (battitoTimer) { clearInterval(battitoTimer); battitoTimer = null; } }
document.addEventListener('visibilitychange', function () {
  if (document.hidden) fermaBattito();
  else {
    battito(); avviaBattito();
    /* CHI NON CHIUDE MAI L'APP. Su telefono la scheda resta aperta per
       giorni: senza questo, la domanda della sera arriverebbe solo a chi
       ricarica la pagina, cioè quasi a nessuno. Tornare sull'app è
       esattamente il momento in cui la domanda ha senso. */
    mettiVistoPrima(LM.segnaVisto());
    /* tornando sull'app dopo averla chiusa, il timer va riagganciato: il
       conto è andato avanti da sé (l'ora di fine è assoluta), ma il battito
       che scrive le cifre a schermo era stato fermato per non consumare */
    if (LM.chiudiTimerScaduto()) render();
    if (LM.timerVivo()) { battitoTimerAvvia(); passoTimer(); }
    setTimeout(chiediQuandoAllineato, 400);
  }
});
avviaBattito();

/* IL TIMER CHE C'ERA GIA'. Sta nei dati, quindi al caricamento può già
   esserci — perché l'hai lasciato girare chiudendo il telefono, o perché
   l'hai fatto partire su un altro dispositivo e è arrivato qui dalla nuvola.
   In tutti e due i casi non va «riavviato»: va solo ripreso a contare, che
   è quello che ha continuato a fare da sé (l'ora di fine è un istante
   assoluto). */
function riprendiTimer() {
  /* quello finito mentre l'app era chiusa si scrive, in silenzio, e si toglie */
  if (LM.chiudiTimerScaduto()) render();
  var t = LM.timerVivo();
  if (!t) { if (concentrazioneAperta()) chiudiConcentrazione(); return; }
  battitoTimerAvvia();
  if (t.concentrato && !concentrazioneAperta()) apriConcentrazione();
  passoTimer();
}
riprendiTimer();
/* un timer arrivato da un altro dispositivo si vede subito, senza
   ricaricare: `lm:remote` è l'evento che la nuvola manda quando cambia
   qualcosa di là */
window.addEventListener('lm:remote', function () { riprendiTimer(); if (concentrazioneAperta()) disegnaConcentrazione(); });

function qualcosaSopra() {
  if (!$sheet.hidden) return true;
  if ($ovl && !$ovl.hidden) return true;
  if (document.querySelector<HTMLElement>('.avviso-ovl')) return true;
  if (benvenutoAperto()) return true;
  return false;
}


/* IL FONDO DI QUELLO CHE SI VEDE.
   `position: fixed` si aggancia al riquadro di IMPIANTO della pagina, che
   non è quello che hai davanti agli occhi. Su un tablet i due si separano
   spesso: la modalità desktop mostra la pagina rimpicciolita, due dita la
   allargano, la barra del browser si ritira e torna. Quando si separano, la
   barra in basso resta agganciata a un fondo che non è più il fondo dello
   schermo — sotto il bordo, o in mezzo allo schermo, ferma lì mentre
   scorri. Qui si misura la differenza e si passa al foglio di stile.
   Dove i due riquadri coincidono (ogni telefono, ogni computer) vale zero e
   non cambia niente. */
const forseVV = window.visualViewport;
if (forseVV) {
  /* ricopiato dopo il controllo: `misuraFondo` gira più tardi, a ogni
     `resize` e a ogni `scroll`, e il compilatore non tiene il controllo di
     qui dentro una funzione che vive oltre */
  const vv = forseVV;
  var ultimoGiu = -1;
  var misuraFondo = function () {
    var impianto = document.documentElement.clientHeight;
    var giu = Math.max(0, Math.round(impianto - (vv.height + vv.offsetTop)));
    /* si riscrive solo quando cambia davvero: `scroll` batte a ogni pixel */
    if (giu === ultimoGiu) return;
    ultimoGiu = giu;
    document.documentElement.style.setProperty('--vv-giu', giu + 'px');
  };
  vv.addEventListener('resize', misuraFondo);
  vv.addEventListener('scroll', misuraFondo);
  misuraFondo();
}

/* ============================================================
   L'AVVIO

   Queste quattro righe stavano in fondo al file e giravano da sé: era la
   fine di uno `<script>`, e quando il browser ci arrivava tutto il resto
   era già stato letto.

   Adesso sono una funzione, e la chiama `main.tsx` DOPO aver iscritto le
   schermate e i pannelli al registro. Non è una formalità: `render()` cerca
   nel registro chi disegna la schermata di adesso, e se l'iscrizione non è
   ancora avvenuta non trova nessuno e la pagina resta bianca. Con uno
   `<script>` l'ordine lo garantiva la pagina; con i moduli lo deve
   garantire qualcuno, e quel qualcuno è scritto e si vede.
   ============================================================ */
export function avvia(): void {
  applicaTema();
  disegnaTestaFoglio();
  /* lo sfoglio di lato: gli si dice come si riconosce «c'è qualcosa aperto
     sopra», che è l'unica cosa dell'app che gli serve sapere */
  avviaScorrimento(qualcosaSopra);
  avviaIcone();
  /* si segna la visita PRIMA del disegno e si tiene da parte quella di prima:
     è l'unico modo di sapere se in mezzo c'è stata una notte */
  mettiVistoPrima(LM.segnaVisto());
  render();
  /* la domanda arriva a schermata già disegnata: un pop-up che compare mentre
     l'app sta ancora entrando si prende l'animazione e sembra un errore */
  setTimeout(chiediQuandoAllineato, 900);
}
