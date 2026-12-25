/* ADESSO: la prossima attività, e la testata del giorno. */
import { LM } from '../../dati/dati';
import type { CosaAdesso, VoceAdesso } from '../../dati/dati';
import { flyXp } from '../../gesti/animazioni';
import { ICO } from '../../grafica/icone';
import { illoSole, illoTramonto, vuoto } from '../../grafica/illustrazioni';
import type { Azione, Stato } from '../../tipi/stato';
import { render } from '../app';
import { feedbackSpunta, toast } from '../messaggi';
import { $vista, esc } from '../nodi';
import { areaById, collegate, rigaAggiunta, segnoArea, topbar } from '../righe';
import { schermo } from '../stato';
import type { Scena } from '../stato';
import { festeggia } from '../suoni';
import { fmtMin } from '../tempo';
import { GIORNI_ORD } from './abitudini';
import { chiediMancata } from './attivita';
import { minOf, montaGiornataStrip } from './giornata';
import { apriCheckinVeloce, ritualeDellOra, statoRituale } from './rituali';
import { apriConcentrazione, fermaTimer, fmtCrono, minutiDiQuesta, scegliTimer, timerDiQuesta, timerOra, timerResta } from './timer';

/* chi aveva scelto questa come «la cosa di adesso» non ce l'ha più: il
   fuoco si scorda insieme all'esito */
export function scordaFuoco(id: string): void { if (fuocoScelto === id) fuocoScelto = null; }

/* "fuocoScelto": quando l'utente decide di fare un'altra cosa invece di
   quella suggerita dal piano, la fissa lui e resta finché non la finisce o
   torna al piano. "mostraAltre": la lista delle altre cose di oggi, a vista. */
export let fuocoScelto: string | null = null;
let mostraAltre = false;
export let ultimoFuocoKey = '';

/* «fra quattro ore»: un orario da solo non dice quanto manca, e quanto manca
   è la cosa che fa decidere se cominciare qualcos'altro */
/* quanto tempo È PASSATO da un'ora già andata: «era alle 15:00, un'ora fa».
   Senza, «era alle 15:00» non dice se il ritardo è di cinque minuti o di
   cinque ore, e sono due situazioni diverse. */
function daQuanto(min: number): string {
  const d = new Date();
  const q = (d.getHours() * 60 + d.getMinutes()) - min;
  if (q <= 0 || q > 12 * 60) return '';
  if (q < 60) return ', ' + q + ' minuti fa';
  var ore = Math.round(q / 60);
  return ', ' + (ore === 1 ? 'un’ora fa' : ore + ' ore fa');
}

function fraQuanto(min: number): string {
  var d = new Date();
  var q = min - (d.getHours() * 60 + d.getMinutes());
  if (q <= 0 || q > 12 * 60) return '';
  if (q < 60) return ', tra ' + q + ' minuti';
  var ore = Math.round(q / 60);
  return ', tra ' + (ore === 1 ? 'un’ora' : ore + ' ore');
}

/* QUELLO CHE SERVE DOPO, quando gli elementi sono in pagina. Sta in un
   oggetto di modulo perché il cablaggio è uscito da `vistaFocus` e non vede
   più le sue variabili locali. Era `{}` e si riempiva a mano di tre campi:
   il compilatore, giustamente, non ne conosceva nessuno. */
interface FuocoOra {
  prossima: VoceAdesso | null;
  adesso: CosaAdesso;
  oggi: Azione[] | null;
  minTimer: number;
}
let fuocoOra: FuocoOra = { prossima: null, adesso: { azione: null, stato: null, min: null, fine: null }, oggi: null, minTimer: 25 };

/* LA TESTA DELLA CASA: chi sei, che giorno è, a che punto sei.
   Tre cose che ogni buona app dice appena la apri, e che qui mancavano:
   al loro posto c'era una barra del tempo senza una parola. */
export function testaCasa(): string {
  const d = new Date();
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const oggi = LM.azioniDiOggi();
  const fatte = oggi.filter(function (a) { return a.done; }).length;
  const tot = oggi.length;
  const serie = LM.streak().corrente;
  const p = tot ? fatte / tot : 0;
  /* il rituale dell'ora, se non è ancora fatto: una porta sola, quella giusta */
  const rid = ritualeDellOra();
  const NOMI: Record<string, [string, string, string]> = {
    /* gli stessi nomi che i rituali hanno nella loro pagina: la porta e la
       stanza si chiamavano in due modi */
    mattina: ['sun', 'Piano del giorno', 'Circa 1 minuto'],
    checkin: ['polso', 'Check-in', 'Circa 10 secondi'],
    sera: ['moon', 'Fine giornata', 'Circa 2 minuti']
  };
  const r = NOMI[rid];
  /* A GIORNATA VUOTA O FINITA IL TASTO PIENO È GIÀ UN RITUALE (`vistaFocus`): se è
     lo stesso, la riga qui sopra lo ripeterebbe parola per parola */
  const tasto = LM.azioneAdesso().azione ? '' : (tot ? 'sera' : 'mattina');
  const porta = (r && rid !== tasto && !statoRituale(rid).fatto)
    ? '<button class="casa-rito" data-vai="rituali" data-sub="' + rid + '">' +
      '<span class="casa-rito-ico">' + ICO(r[0], 18) + '</span>' +
      '<span class="casa-rito-testo"><b>' + r[1] + '</b><small>' + r[2] + '</small></span>' + ICO('arrowRight', 15) + '</button>'
    : '';
  const data = (GIORNI[d.getDay()] || '') + ' ' + d.getDate() + ' ' + (MESI[d.getMonth()] || '');
  return '<header class="casa-testa">' +
    '<div class="casa-chi"><h1 class="casa-data">' + data + '</h1>' +
    (tot ? '<div class="casa-passo" role="img" aria-label="' + fatte + ' di ' + tot + ' fatte oggi">' +
      '<div class="casa-barra"><i style="width:' + Math.round(p * 100) + '%"></i></div><b>' + fatte + ' di ' + tot + ' fatte</b></div>' : '') +
    '</div>' +
    '<div class="casa-destra">' +
    (serie > 0 ? '<span class="casa-serie" role="img" aria-label="' + serie + ' giorni di fila" title="Giorni di fila">' + ICO('flame', 15, 'fiamma') + '<b>' + serie + '</b><small>giorni</small></span>' : '') +
    '</div></header>' +
    porta;
}

/* LA SCENA DI «ADESSO», senza toccare la pagina: restituisce il dentro e le
   classi, e chi la usa disegna il contenitore. `wireFuoco()` fa quello che
   va fatto dopo, con gli elementi già attaccati. */
/* NON SCRIVE IN PAGINA, e la parola «senza» qui sopra è recente.
   Fino a ieri c'era anche l'altra metà: due code che facevano
   `$vista.innerHTML = …` e poi riattaccavano i fili a mano. Erano la strada
   del sito di prima, e da quando «Adesso» è un pezzo React non le chiamava
   più nessuno — `soloScena` arrivava sempre vero. Codice morto, ma non
   innocuo: `$vista` è il contenitore della radice di React, e scriverci
   dentro vuol dire portargli via i nodi mentre crede ancora di averli. È
   esattamente il guasto che ha fermato il Design lab, e lasciarlo scritto
   qui era lasciarlo a portata di mano di chi passa e copia una riga. */
export function vistaFocus(): Scena {
  let adesso: CosaAdesso;
  if (fuocoScelto) {
    /* la cosa scelta a mano può essere un'abitudine come una cosa di oggi:
       si cerca fra tutte e due, con la stessa forma */
    const scelto = fuocoScelto;
    const pin = LM.vociDiAdesso(LM.todayKey()).find(function (a) { return a.id === scelto; });
    if (pin) adesso = { azione: pin, stato: 'scelta', min: pin.ora ? minOf(pin.ora) : null, fine: null };
    else { fuocoScelto = null; adesso = LM.azioneAdesso(); }
  } else {
    adesso = LM.azioneAdesso();
  }
  const prossima = adesso.azione;
  /* quello che serve DOPO, quando gli elementi sono in pagina: sta in un
     oggetto di modulo perché il cablaggio è uscito da qui e non vede più le
     variabili locali di questa chiamata. Si riempie QUI e non prima: la
     prima versione lo azzerava due righe più sotto, dopo averlo riempito,
     e al primo tocco su «Fatto» leggeva un null. */
  fuocoOra = { prossima: prossima, adesso: adesso, oggi: null, minTimer: 25 };
  ultimoFuocoKey = fuocoScelto ? 'pin:' + fuocoScelto : (prossima ? prossima.id : '') + '|' + adesso.stato;
  const oggi = LM.azioniDiOggi();
  fuocoOra.oggi = oggi;
  var inCoda = oggi.filter(function (a) { return !a.done; }).length - (prossima ? 1 : 0);

  /* LA FORMA SCELTA NELLE IMPOSTAZIONI. Non cambia i dati e non cambia i
     comandi: cambia dove stanno. Va letta PRIMA di costruire, perché tre
     pezzi del markup dipendono da lei — le frasi che dichiarano un'assenza,
     il terzo esito, e i tasti, che in `spina` e `poi` scendono in una fascia
     in fondo allo schermo.
     I TASTI NON POSSONO STARE IN TUTTI E DUE I POSTI. Il cablaggio li cerca
     per `id` (`btn-fatto`, `btn-timer`, …): lasciarli nella scheda e
     ripeterli nella fascia vorrebbe dire due elementi con lo stesso id, e
     `getElementById` restituisce il primo — quello nascosto. Il tasto
     sembrerebbe morto. Quindi o di qua o di là, mai tutti e due. */
  const forma: NonNullable<Stato['profilo']['forma']> = LM.load().profilo.forma || 'poi';
  /* i comandi stanno NELLA scheda in «scheda» e nella casa nuova («poi»);
     solo la spina li porta nella fascia in fondo */
  const inScheda = forma !== 'spina';

  /* In cima non c'è niente da leggere. Prima c'erano tre nomi per la stessa
     idea a cento pixel l'uno dall'altro — il sottotitolo «L'azione da fare
     adesso.», la linguetta «Adesso» e l'occhiello «La tua prossima azione» —
     e un contatore «1/7 oggi» che con «Le altre di oggi 5» chiedeva di fare
     due conti per capire un mucchio.
     Il conto se n'è andato di proposito: quanto un compito sembra pesante è
     fra i predittori più forti del rimandarlo (Steel 2007, meta-analisi sulla
     procrastinazione), e la dimensione del mucchio letta proprio nel momento
     in cui devi cominciare è esattamente quello. Il premio arriva quando
     premi «Fatto» — XP che volano, messaggio, serie — cioè subito, che è
     l'unico momento in cui funziona per chi ha l'ADHD (Barkley 1997 sulla
     sensibilità alle conseguenze immediate contro quelle rimandate). Il
     progresso della giornata resta in «Andamento», dove lo si va a cercare. */
  /* LA SCENA ESCE DAL SUO CONTENITORE. La vista non restituisce più un
     blocco già avvolto ma il DENTRO e le classi separati: React deve poter
     disegnare lui il contenitore, se no si ritrova un elemento in più
     nell'albero — l'errore che prove/gemelle.js ha già trovato quattro
     volte. Il codice di prima riavvolge tutto due righe più sotto. */
  var scena = { classi: 'focus-scena', dentro: '', fascia: '' };
  var html = topbar('Oggi', '', '', '', true);
  html += '<div id="oggi-giornata"></div>';

  if (!prossima) {
    var finita = oggi.length > 0;
    scena.dentro += (oggi.length ? vuoto(illoTramonto(), 'Hai completato tutte le attività di oggi.') : vuoto(illoSole(), 'Cosa fai oggi?')) +
      /* UN pieno, ed è il passo che il testo qui sopra consiglia: a giornata
         finita la review della sera, a giornata vuota scegliere le azioni.
         Sotto, una via di scorta smorzata, e il campo per scriverla e
         basta (la riga d'aggiunta di tutta l'app).
         Erano quattro inviti pari — scegli / prendi / review / scrivi — e
         la schermata che deve far ripartire era la più difficile da leggere
         di tutte. A giornata finita «Aggiungi altro a oggi» se n'è andato:
         il campo qui sotto fa quella cosa in meno passi e senza cambiare
         schermata. Tre inviti uguali nel momento in cui non hai ancora
         cominciato sono il momento peggiore per chiedere di scegliere. */
      '<div class="focus-azioni-riga">' +
      (finita
        ? '<button class="btn btn-primario btn-grande" data-vai="rituali" data-sub="sera">' + ICO('moon', 18) + ' Fine giornata</button>'
        : '<button class="btn btn-primario btn-grande" data-vai="rituali" data-sub="mattina">' + ICO('sun', 18) + ' Piano del giorno</button>' +
          '<button class="btn btn-mini btn-ghost" data-vai="inbox">' + ICO('inbox', 15) + ' Scegli dalle attività</button>') +
      '</div>' +
      '<div class="focus-agg">' + rigaAggiunta('agg-rapida', 'Nuova attività') + '</div>' +
      '';
    return scena;
  }

  var area = areaById(prossima.areaId);
  var colArea = LM.coloreArea(area);
  var timerAttivo = !!timerDiQuesta(prossima.id);
  var minTimer = Math.max(1, Math.min(180, +(prossima.durata || 0) || 25));
  fuocoOra.minTimer = minTimer;

  /* Una riga sola sopra al titolo, e dice due cose che il titolo non dice:
     di che parte della tua vita è questa cosa, e perché è questa adesso.
     Prima erano due bande — l'occhiello e l'area — con due misure e due
     colori, sopra un titolo già grande: tre righe centrate per una cosa.
     E l'occhiello parlava anche quando non aveva niente da dire: «La tua
     prossima azione» sopra la prossima azione, in una sezione che si chiama
     «Adesso», sotto un sottotitolo che diceva la stessa cosa. Quando non c'è
     un motivo da spiegare resta solo l'area. */
  /* ADESSO O DOPO: la domanda a cui questa schermata deve rispondere prima
     di ogni altra cosa.
     Prima lo diceva una frase piccola in mezzo alla didascalia — «in
     programma alle 15:00», accanto al nome dell'area, sotto un titolo
     grande e sopra un tasto verde «Fatto» — e la scheda aveva lo STESSO
     aspetto sia che quella cosa fosse da fare adesso sia che fosse la
     prossima delle diciassette. Chi la leggeva capiva «questa è la prossima,
     e adesso?»: è successo davvero, ed è il motivo di questo blocco.
     Adesso lo dice una fascia sopra il titolo, con una parola sola e un
     colore: ADESSO, IN RITARDO, QUANDO VUOI, PIÙ TARDI. La parola è la
     risposta; il dettaglio (l'ora, il ritardo, il tempo che manca) sta
     accanto, più piccolo. */
  /* SI GUARDA, NON SI LEGGE.
     Qui c'era una pastiglia con dentro una parola in maiuscolo — ADESSO, IN
     RITARDO, PIÙ TARDI, QUANDO VUOI — e quella parola era l'unica cosa che
     distingueva uno stato dall'altro: il resto della scheda era identico, e
     il colore forte (il filo in cima, la tinta del fondo) diceva l'AREA, che
     è l'informazione meno urgente delle due. Aprendo «Adesso» la domanda è
     «questa è per adesso o no»: la risposta deve arrivare prima di leggere.
     Adesso la porta una barra del tempo, che è la stessa cosa detta con una
     forma:
       · in corso   la barra è piena FINO A DOVE SIAMO e si ferma lì — si
                    vede a che punto del blocco sei;
       · in ritardo la barra è piena tutta, del colore dell'avviso: il tempo
                    è finito;
       · più tardi  la barra è un binario VUOTO con un segno dove comincia —
                    non è ancora partito niente;
       · quando vuoi nessuna barra. Non c'è un tempo, e l'assenza è il segno.
     Accanto restano i numeri, che non sono un'etichetta ma il dato. La
     parola resta per chi usa un lettore di schermo, che una forma non la
     vede: `.solo-lettore`. */
  var oraAdesso = LM.oraDelGiorno();
  /* DUE DOMANDE, DUE CANALI. La scheda di «Adesso» deve rispondere a due
     cose diverse, e prima ne rispondeva a una sola:
       · QUANDO — è per adesso, è passata, è più tardi, o non ha un'ora?
       · CHE COS'È — un'abitudine che torna ogni volta, o una cosa di oggi?
     Il secondo canale non c'era: un'abitudine e un'attività avevano la
     stessa faccia, e la differenza la faceva una parola scritta piccola
     («abitudine») accanto al nome dell'area. Ma i due comandi che offrono
     NON sono gli stessi — un'abitudine si salta per oggi, un'attività si
     rimanda a domani — e chi non ha letto quella parola preme il tasto
     sbagliato. Adesso il tipo si vede: una tessera col segno a sinistra
     dello stato, e sotto il titolo la settimana dell'abitudine, che
     un'attività non ha e non può avere.
     IL TEMPO È LA BARRA, e adesso ha una forma per ognuno dei casi, non
     solo per tre:
       · in corso        piena fino a dove siamo — si vede a che punto sei;
       · in ritardo      piena tutta, colore d'avviso: il tempo è finito;
       · più tardi       binario vuoto: il blocco c'è ma non è cominciato;
       · a un'ora, senza durata  un segno solo, non un binario: è un
                         istante, non un pezzo di giornata;
       · quando vuoi     binario tratteggiato: nessun confine, e si vede.
     L'ultima riga è l'unica che cambia rispetto a prima, dove «quando vuoi»
     non aveva nessuna barra. L'assenza però non è un segno: sembrava solo
     una scheda con meno roba, e a parità di tutto il resto le due schede
     erano identiche. Un tratteggio è la stessa cosa detta con una forma. */
  const haOra = adesso.min != null;
  const haDurata = !!prossima.durata;
  /* COM'È QUESTA COSA, ADESSO: la parola in cima, il dettaglio, la classe e
     la forma della barra. `ico` può non esserci — «quando vuoi» non ha un
     segno — e prima era `null` in un ramo e una stringa in altri cinque, su
     un oggetto senza forma. */
  interface StatoScena {
    parola: string;
    dett: string;
    cls: string;
    barra: string;
    quota: number;
    ico: string | null;
  }
  /* i due capi del blocco: dove `adesso.stato` li ha, ci sono per costruzione
     — li mette `azioneAdesso` insieme allo stato. Letti una volta qui invece
     di difenderli in dodici punti dentro alle frasi. */
  const daMin = adesso.min ?? 0;
  const aMin = adesso.fine ?? 0;
  let stato: StatoScena = { parola: '', dett: '', cls: 'libera', barra: 'libera', quota: 0, ico: null };
  if (adesso.stato === 'scelta') {
    stato = { parola: 'Scelta da te', dett: haOra ? 'In programma alle ' + fmtMin(daMin) : 'Quando vuoi',
      cls: 'ora', barra: 'scelta', quota: 1, ico: 'target' };
  } else if (adesso.stato === 'corso') {
    const durata = Math.max(1, aMin - daMin);
    const restano = Math.max(0, aMin - oraAdesso);
    /* «50 min», non «50′». Il primo è il segno del minuto d'arco: lo usano
       gli orologiai e le carte nautiche, non le app. Chi legge lo prende
       per un apostrofo o non lo vede proprio. */
    stato = { parola: 'Adesso', dett: fmtMin(daMin) + ' → ' + fmtMin(aMin) + ' · restano ' + restano + ' min',
      cls: 'ora', barra: 'corso', ico: 'target',
      quota: Math.max(0.02, Math.min(1, (oraAdesso - daMin) / durata)) };
  } else if (adesso.stato === 'ritardo') {
    stato = { parola: 'In ritardo', dett: 'Prevista alle ' + fmtMin(daMin) + daQuanto(aMin),
      cls: 'ritardo', barra: 'ritardo', quota: 1, ico: 'avviso' };
  } else if (adesso.stato === 'programmata') {
    /* con una durata è un BLOCCO e la barra è un binario; senza durata è un
       ISTANTE e la barra è un segno solo. Sono due cose diverse da fare e
       due impegni diversi da prendere: «alle 15 per tre quarti d'ora» non è
       «alle 15». */
    stato = { parola: 'Più tardi',
      dett: 'Alle ' + fmtMin(daMin) + (haDurata ? ' · ' + prossima.durata + ' min' : '') + fraQuanto(daMin),
      cls: 'dopo', barra: haDurata ? 'dopo' : 'punto', quota: 0, ico: 'clock' };
  } else if (prossima.mit) {
    stato = { parola: 'La più importante', dett: 'da fare prima delle altre', cls: 'mit', barra: 'libera', quota: 0, ico: 'star' };
  } else {
    stato = { parola: 'Quando vuoi', dett: 'Nessun orario', cls: 'libera', barra: 'libera', quota: 0, ico: null };
  }

  /* DI CHE SPECIE È QUESTA COSA. Non più una parola in coda alla riga
     dell'area: una tessera col segno, e per le abitudini la settimana
     disegnata. Un'abitudine non si «rimanda», si salta per oggi — e chi
     guarda deve saperlo prima di premere, non dopo. */
  var tipoCls = prossima.tipo === 'abitudine' ? 'abitudine' : 'azione';
  var perche = '';
  var perCls = ' ' + stato.cls;
  if (adesso.stato === 'scelta') {
    perche = '<button class="focus-torna" id="btn-torna-piano">Torna al programma</button>';
  }
  /* la settimana dell'abitudine: sette pallini, quelli in cui torna sono
     pieni, oggi ha il suo anello. È il segno che nessuna attività può
     avere, e si legge senza leggere. */
  var ripeteHtml = '';
  if (prossima.tipo === 'abitudine') {
    const oggiDow = new Date().getDay();
    const giorni = prossima.giorni && prossima.giorni.length ? prossima.giorni : GIORNI_ORD;
    /* la serie ce l'ha solo un'abitudine, e qui siamo in quel ramo: zero
       quando non c'è, che è la stessa cosa che diceva `> 0` su `undefined` */
    const serie = prossima.serie || 0;
    ripeteHtml = '<div class="focus-ripete" role="img" aria-label="' +
      esc('Abitudine' + (serie > 0 ? ', ' + serie + (serie === 1 ? ' giorno di fila' : ' giorni di fila') : '')) + '">' +
      '<span class="fr-pips">' + GIORNI_ORD.map(function (d) {
        return '<i class="' + (giorni.indexOf(d) >= 0 ? 'on' : '') + (d === oggiDow ? ' oggi' : '') + '"></i>';
      }).join('') + '</span>' +
      (serie > 0
        ? '<span class="fr-serie">' + ICO('flame', 13, 'fiamma') + '<b>' + serie + '</b></span>'
        : '') + '</div>';
  }

  /* Le ALTRE cose di oggi, a portata di mano: se devi fare qualcos'altro la
     vedi e la scegli, senza sentirti obbligato da quella suggerita. */
  var altre = oggi.filter(function (a) { return !a.done && (!prossima || a.id !== prossima.id); });
  /* «LE ALTRE DI OGGI», la fisarmonica. Esiste solo nella forma `scheda`:
     in `spina` e in `poi` la coda sta già in pagina, aperta, ed è
     esattamente la stessa lista — disegnarla due volte vorrebbe dire due
     liste delle stesse cose, una sopra l'altra. */
  var altreHtml = '';
  if (altre.length && forma === 'scheda') {
    /* L'elenco è quello di tutta l'app: un contenitore con i separatori e il
       comando da 26px DENTRO la riga. Prima era un quarto disegno — una
       spunta quadrata staccata a sinistra di una pastiglia bianca — e ogni
       riga ripeteva «Fai questa →», che è esattamente quello che fa la riga
       quando la tocchi: due comandi per lo stesso gesto, e il titolo si
       troncava per far posto all'etichetta. */
    altreHtml = '<div class="focus-altre">' +
      /* Un posto, non una domanda. «Devi fare altro?» chiede all'utente di
         rimettere in discussione la cosa che ha davanti proprio mentre
         deve cominciarla: è un invito a riaprire una scelta già fatta, e
         riaprirla è il modo in cui la scelta non si chiude più (Iyengar &
         Lepper 2000: più opzioni davanti, meno probabile che si scelga).
         Le altre restano lì, a un tocco, per quando servono davvero. */
      '<button class="lista-eti lista-eti-btn" id="btn-altre" aria-expanded="' + mostraAltre + '">' +
      (mostraAltre ? 'Nascondi le altre' : 'Le altre di oggi') + ' <span>' + altre.length + '</span>' +
      '<span class="lista-chev' + (mostraAltre ? ' aperta' : '') + '">' + ICO('chevronGiu', 15) + '</span></button>' +
      (mostraAltre ? '<div class="lista">' + altre.map(function (a) {
        var ar = areaById(a.areaId);
        return '<div class="lista-riga">' +
          '<button class="lista-azione spunta" data-fa-fatto="' + a.id + '" aria-label="Segna come fatta">' + ICO('check', 13) + '</button>' +
          '<button class="lista-apri" data-fa-fuoco="' + a.id + '" aria-label="Scegli come attività di adesso: ' + esc(a.testo) + '">' +
          '<span class="lista-corpo"><span class="lista-tit">' +
          segnoArea(ar, 13, 'tit-area') + esc(a.testo) +
          (a.mit ? ' ' + ICO('star', 11) : '') + '</span></span>' +
          (a.ora ? '<span class="lista-val">' + ICO('clock', 11) + ' ' + a.ora + '</span>' : '') +
          '<span class="lista-chev">' + ICO('chevronGiu', 15) + '</span></button></div>';
      }).join('') + '</div>' : '') + '</div>';
  }

  /* Due parti, non una pila. Il cuore sta in mezzo allo spazio che c'è; la
     porta per le altre cose sta in fondo, appoggiata al bordo. Prima erano
     tutti figli della stessa colonna centrata, e «Le altre di oggi» finiva
     incollata sotto ai tasti con duecento pixel di niente sotto di sé: la
     schermata sembrava interrotta a metà. */
  scena.classi = 'focus-scena forma-' + forma + (timerAttivo ? ' timer-attivo' : '');
  const dentroCuore =
    '<div class="focus-cuore st-' + stato.cls + ' tipo-' + tipoCls + '" style="--c-area:' + colArea + '">' +
    '<div class="focus-stato st-' + stato.cls + '">' +
    (stato.barra
      ? '<div class="fs-barra fs-b-' + stato.barra + '" style="--p:' + stato.quota + '" aria-hidden="true"><i></i></div>'
      : '') +
    '<div class="fs-riga">' +
    /* LA TESSERA DEL TIPO, prima di tutto il resto: il segno che ripete per
       un'abitudine, il segno dell'area per una cosa di oggi. Sta a
       sinistra perché è la prima domanda («che roba è?») e perché è nello
       stesso posto in cui sta nelle righe dei Rituali e delle liste. */
    '<span class="fs-tipo fs-tipo-' + tipoCls + '">' +
    (tipoCls === 'abitudine' ? ICO('refresh', 13) : segnoArea(area, 13, '')) + '</span>' +
    '<span class="fs-tipo-nome solo-lettori">' + (tipoCls === 'abitudine' ? 'Abitudine' : 'Attività') + '</span>' +
    (stato.ico ? '<span class="fs-ico">' + ICO(stato.ico, 13) + '</span>' : '') +
    /* la parola resta per chi non vede la forma */
    '<span class="fs-parola solo-lettori">' + stato.parola + '</span>' +
    /* «nessun orario» e «quando vuoi, ma prima delle altre» dichiarano
       un'assenza e spiegano una funzione: nelle forme nuove non ci sono, e
       la scheda senza orario diventa semplicemente la più corta. */
    (stato.dett && (forma === 'scheda' || !/nessun orario|prima delle altre/i.test(stato.dett))
      ? '<span class="fs-dett">' + esc(stato.dett) + '</span>' : '') +
    '</div></div>' +
    '<div class="focus-didascalia' + perCls + '" style="--c-area:' + colArea + '">' +
    segnoArea(area, 15, 'fd-area') + '<span class="fd-nome">' + esc(area.nome) + '</span>' +
    (perche ? '<span class="fd-sep">·</span><span class="fd-perche">' + perche + '</span>' : '') +
    '</div>' +
    (timerAttivo
      ? '<div class="timer-anello" data-timer-anello style="--p:0"><div class="timer-interno">' +
        '<div class="timer-display" data-timer-cifre>' + fmtCrono(timerResta(timerOra())) + '</div>' +
        /* è un conto alla rovescia sui minuti che hai scelto tu, non il
           blocco della giornata: diceva la cosa sbagliata */
        '<div class="timer-eti">restano</div></div></div>'
      : '') +
    '<div class="focus-azione">' + esc(prossima.testo) + '</div>' +
    ripeteHtml +
    /* La risposta alla domanda «e adesso?»: quando tutto quello che resta ha
       un'ora più in là, ADESSO non c'è niente, e va detto. Prima la scheda
       mostrava la cosa delle tre del pomeriggio come se fosse da fare
       subito, e chi la leggeva alle dieci restava a chiedersi se doveva
       cominciarla. */
    /* fuori da `scheda` questa frase non serve: lo dicono già il dato
       («alle 15:00, fra 5 ore») e il tasto della fascia, che lì sotto
       diventa «Falla adesso» e cambia colore. */
    (adesso.stato === 'programmata' && forma === 'scheda'
      ? '<div class="focus-nota-dopo">Nessuna attività in programma adesso.</div>'
      : '') +
    (prossima.ifThen ? '<div class="focus-ifthen">' + ICO('ancora', 15) + '<span>' + esc(prossima.ifThen) + '</span></div>' : '') +
    /* I TASTI, e solo nella forma `scheda`. In `spina` e in `poi`
       scendono nella fascia in fondo allo schermo: vedi il commento
       su `forma` qui sopra — gli stessi `id` non possono stare in
       due posti. */
    (!inScheda ? '' :
      /* gerarchia chiara: un'unica azione dominante, il resto recede */
      '<div class="focus-primaria">' +
      /* «Fatto», e basta. Il «+10 XP» sul tasto trasformava l'unico comando
         che deve essere ovvio in due cose da leggere, e prometteva un premio
         prima di averlo dato: il premio si vede quando lo premi, e lì è
         immediato per davvero.
         Quando la cosa è PIÙ TARDI il tasto pieno non può dire «Fatto»: quello
         che uno vuole fare in quel momento è deciderlo — «la faccio adesso» —
         e «Fatto» resta lì accanto, smorzato, per chi l'ha già fatta davvero. */
      (adesso.stato === 'programmata'
        ? '<button class="btn btn-primario btn-grande" id="btn-adesso">' + ICO('target', 18) + ' Inizia adesso</button>'
        : '<button class="btn btn-ok btn-grande" id="btn-fatto">' + ICO('check', 18) + ' Fatto</button>') +
      '</div>' +
      '<div class="focus-secondarie">' +
      /* Un tasto, non quattro. «Timer 25′ 10′ 50′» erano tre bersagli su otto
         di tutta la schermata: il cronometro pesava come l'azione. E la
         durata era una scelta in più da fare PRIMA di cominciare, quando è
         già scritta sulla cosa stessa — quella che si dà nella «Giornata»
         trascinando un blocco. Se non c'è, venticinque minuti. */
      (adesso.stato === 'programmata'
        ? '<button class="btn btn-mini" id="btn-fatto">' + ICO('check', 15) + ' Fatto</button>'
        : (timerAttivo
          ? '<button class="btn btn-mini" id="btn-concentra">' + ICO('target', 15) + ' Torna al timer</button>'
          : '<button class="btn btn-mini" id="btn-timer" data-min="' + minTimer + '">' +
            ICO('play', 15) + ' Timer</button>')) +
      /* un'abitudine non si rimanda a domani: domani c'è già. Si salta oggi,
         e la serie lo sa. */
      (prossima.tipo === 'abitudine'
        ? '<button class="btn btn-mini btn-ghost" id="btn-salta">Salta oggi ' + ICO('salta', 15) + '</button>'
        : '<button class="btn btn-mini btn-ghost" id="btn-nonora">Più tardi ' + ICO('rimanda', 15) + '</button>') +
      /* IL TERZO ESITO. «Più tardi» dice che la farai; cancellare la fa
         sparire dal registro di quello che è successo. Quello che manca in
         mezzo — e che capita più spesso di tutti e due — è averci provato e
         non esserci riuscito. Sta qui, smorzato: va potuto dire in un tocco,
         e non va invitato. Per un'abitudine c'è già «Salta oggi», che è la
         stessa cosa detta nel modo giusto per una cosa che torna. */
      /* nella casa nuova solo dove vuol dire qualcosa: su una cosa che
         aveva un tempo. Altrove era un quarto bersaglio sempre acceso. */
      (prossima.tipo === 'abitudine' ? ''
        : '<button class="btn btn-mini btn-ghost btn-mancata" id="btn-mancata">Non completata</button>') +
      '</div>') +
    /* Quante ne restano lo dice già il contatore in cima e il tasto delle
       altre. Qui resta solo la cosa che nessuno dei due dice: che dopo
       questa non c'è più niente. Scritto come un'etichetta e non come una
       frase — «È l'ultima di oggi» suonava come una voce fuori campo che
       commenta quello che stai facendo, e un'app non ha niente da
       commentare. */
    (inCoda > 0 ? '' :
      '<div class="focus-coda"><span>Ultima di oggi</span></div>') +
    '</div>' +
    altreHtml +
    '';

  /* IL TERZO ESITO non se ne va con i tasti: «averci provato e non esserci
     riuscito» capita più spesso degli altri due, e se non si può dire
     resta solo mentire o cancellare. Qui sta sotto, smorzato, e SOLO dove
     vuol dire qualcosa — su una cosa che aveva un tempo. Su una cosa che
     puoi fare quando vuoi non significa niente, e nella scheda di oggi
     compare invece in tutte e sei le situazioni. */
  const mancata = (prossima.tipo !== 'abitudine' && (adesso.stato === 'corso' || adesso.stato === 'ritardo'))
    ? '<div class="fuoco-mancata"><button class="btn-mancata" id="btn-mancata">Non completata</button></div>'
    : '';

  /* ------------------------------------------------------------------
     LA FASCIA D'AZIONE di `spina` e `poi`: i comandi escono dalla scheda e
     si appoggiano in fondo allo schermo, dove arriva il pollice senza
     spostare la mano.
     IL COLORE DICE LO STATO, ed è l'unico posto dove un colore lo può dire
     senza che nessuno debba impararlo: la parola è scritta sopra. Verde
     «Fatto» quando c'è da spuntare, petrolio «Falla adesso» quando c'è da
     cominciare. Gli `id` sono quelli di sempre — `wireFuoco()` lega per
     `id` e non sa né vuole sapere dov'è finito il tasto. */
  const cls = adesso.stato === 'programmata' ? 'dopo' : adesso.stato === 'ritardo' ? 'ritardo' : 'ora';
  const fascia = (mancata: string) =>
    mancata + '<div class="fascia-barra fascia-' + cls + '">' +
    (adesso.stato === 'programmata'
      ? '<button class="fascia-primo" id="btn-adesso">' + ICO('target', 18) + '<b>Inizia adesso</b></button>' +
        '<button class="fascia-slot" id="btn-fatto" aria-label="Segna come fatta">' + ICO('check', 18) + '</button>'
      : '<button class="fascia-primo" id="btn-fatto">' + ICO('check', 18) + '<b>Fatto</b></button>' +
        (timerAttivo
          ? '<button class="fascia-slot" id="btn-concentra" aria-label="Torna al timer">' + ICO('target', 18) + '</button>'
          : '<button class="fascia-slot" id="btn-timer" data-min="' + minTimer + '" aria-label="Timer">' + ICO('play', 18) + '</button>')) +
    (prossima.tipo === 'abitudine'
      ? '<button class="fascia-slot" id="btn-salta" aria-label="Salta oggi">' + ICO('salta', 18) + '</button>'
      : '<button class="fascia-slot" id="btn-nonora" aria-label="Rimanda a più tardi">' + ICO('rimanda', 18) + '</button>') +
    '</div>';

  if (forma === 'scheda') { scena.dentro += dentroCuore; return scena; }

  /* le due liste che riempiono il basso: quello che è già andato — le
     ultime due, non tutte: questa non è la pagina della giornata — e
     quello che viene dopo questa. */
  const fatte = oggi.filter(function (a) { return a.done; }).slice(-2);
  const restano = oggi.filter(function (a) { return !a.done && a.id !== prossima.id; });
  /* IL PALLINO SOLO DOVE NON C'È GIÀ. Nella spina ogni riga ha il suo nodo
     sul filo, a sinistra: ripetere un pallino colorato dentro la riga vuol
     dire due segni tondi per la stessa cosa, a dieci pixel l'uno
     dall'altro. In `poi` il filo non c'è, e il pallino serve — è l'unico
     posto dove si vede di che area è quella riga. */
  function rigaCoda(a: typeof oggi[number], fatta: boolean, conPunto: boolean): string {
    const ar = areaById(a.areaId);
    return '<button class="coda-riga' + (fatta ? ' coda-fatta' : '') + '" data-fa-fuoco="' + a.id + '">' +
      (conPunto ? '<i class="coda-pt" style="background:' + (fatta ? 'var(--successo)' : LM.coloreArea(ar)) + '"></i>' : '') +
      '<b>' + esc(a.testo) + '</b>' + (a.ora ? '<span>' + esc(a.ora) + '</span>' : '') + '</button>';
  }

  /* LE TESSERE: solo quello che c'è. Una cosa senza durata non porta la
     tessera della durata, e nessuno scrive «nessuna durata» — che è
     esattamente l'errore di «nessun orario» nella scheda. */
  const tessere: string[] = [];
  if (prossima.tipo === 'abitudine') {
    const h = LM.load().abitudini.find(function (x) { return x.id === prossima.id; });
    const gg = (h && h.giorni) || [];
    const NOMI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
    /* la settimana in parole e non a pallini: sei cerchi mezzi pieni sono
       un codice che va imparato, «Lun Mer Ven» no. */
    const quando = gg.length >= 7 ? 'Ogni giorno' : gg.map(function (i) { return NOMI[i] || ''; }).join(' ');
    tessere.push(ICO('refresh', 13) + '<span>' + esc(quando || 'Abitudine') + '</span>');
  }
  if (prossima.durata) tessere.push(ICO('durata', 13) + '<span>' + prossima.durata + ' min</span>');
  const tessereHtml = tessere.length
    ? '<div class="spina-tessere">' + tessere.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>'
    : '';

  if (forma === 'poi') {
    /* LA CASA: la cosa di adesso in una scheda, e sotto il resto di oggi
       come un elenco che si spunta. Niente fascia: i comandi stanno nella
       scheda, dove sta la cosa a cui si riferiscono. */
    function riga(a: typeof oggi[number]): string {
      const ar = areaById(a.areaId);
      return '<div class="lista-riga casa-riga' + (a.done ? ' fatta' : '') + '">' +
        '<button class="lista-azione spunta" data-fa-fatto="' + a.id + '" aria-label="Segna come fatta">' + ICO('check', 13) + '</button>' +
        '<button class="lista-apri" data-fa-fuoco="' + a.id + '">' +
        '<span class="lista-corpo"><span class="lista-tit">' + esc(a.testo) + '</span>' +
        '<span class="lista-sub">' + segnoArea(ar, 11, 'tit-area') + esc(ar.nome) + (a.ora ? ' · ' + esc(a.ora) : '') + '</span></span></button></div>';
    }
    /* i giorni a parole anche qui: i pallini sono un codice da imparare */
    scena.dentro += (ripeteHtml ? dentroCuore.replace(ripeteHtml, tessereHtml) : dentroCuore).replace('class="focus-cuore ', 'class="focus-cuore casa-cuore ') +
      (restano.length
        ? '<div class="casa-sez"><h2 class="casa-tit">Poi</h2><div class="lista">' + restano.map(riga).join('') + '</div></div>'
        : '') +
      '';
    return scena;
  }

  /* ------------------------------------------------------------------
     LA SPINA. Niente scheda: la schermata è una colonna di tempo, e questa
     cosa è il nodo grosso in mezzo. Risponde a due domande invece che a
     una — «e adesso?» la scheda la sapeva già dire, «e poi?» no — e
     riempie il basso con la giornata invece che con niente.
     IL TITOLO È A DUE TONI: la prima parola porta il peso, il resto scende.
     Quasi sempre la prima parola è il verbo («Confrontare piani
     telefonici», «Scrivere il changelog»), e un titolo che comincia con un
     verbo si legge come una cosa da fare invece che come un'etichetta.
     Quando il titolo è una parola sola non c'è niente da smorzare, e
     resta tutto pieno. */
  const parti = prossima.testo.trim().split(/\s+/);
  const primo = parti[0] || prossima.testo;
  const titolo = parti.length > 1
    ? '<b>' + esc(primo) + '</b> <em>' + esc(parti.slice(1).join(' ')) + '</em>'
    : '<b>' + esc(primo) + '</b>';

  function nodo(dentro: string, cls: string): string {
    return '<div class="spina-nodo ' + cls + '"><div class="spina-filo"><i></i></div>' + dentro + '</div>';
  }
  scena.dentro +=
    '<div class="spina">' +
    fatte.map(function (a) { return nodo('<div class="spina-min">' + rigaCoda(a, true, false) + '</div>', 'spina-gia'); }).join('') +
    nodo('<div class="spina-qui">' +
      '<div class="spina-area" style="color:' + colArea + '">' + esc(area.nome) + '</div>' +
      '<div class="spina-tit">' + titolo + '</div>' +
      tessereHtml +
      (prossima.ifThen ? '<div class="focus-ifthen">' + ICO('ancora', 15) + '<span>' + esc(prossima.ifThen) + '</span></div>' : '') +
      '</div>', 'spina-ora st-' + stato.cls) +
    restano.map(function (a) { return nodo('<div class="spina-min">' + rigaCoda(a, false, false) + '</div>', ''); }).join('') +
    '</div>';
  scena.fascia = fascia(mancata);
  return scena;
}

/* IL CABLAGGIO DI «ADESSO» — quello che va fatto quando gli elementi
   sono in pagina. Fuori dalla vista perché lo deve chiamare anche React,
   che il markup lo disegna per conto suo. Le poche cose che gli servono
   stanno in `fuocoOra`, riempito da chi ha appena costruito la scena. */
export function wireFuoco() {

/* UN ELEMENTO SI COLLEGA UNA VOLTA SOLA, e questa riga vale un guasto che
   spuntava tre cose per un tocco.

   `Adesso.tsx` chiama `wireFuoco()` dentro a un `useEffect` SENZA array di
   dipendenze: gira dopo ogni render, ed è giusto così — la scena può
   cambiare a ogni giro e i fili vanno rimessi. Finché React riscriveva il
   nodo a ogni render i gestori se ne andavano insieme ai vecchi elementi,
   e riattaccarli era l'unico modo di averli.
   Poi è arrivata la memoizzazione di `grezzo.ts`, che serve a tutt'altro
   (la Panoramica si rianimava a ogni giro perché l'oggetto passato a
   `dangerouslySetInnerHTML` era nuovo ogni volta, e React lo confronta per
   IDENTITÀ, non per contenuto). Da allora, quando l'HTML non cambia, React
   NON tocca il nodo: gli elementi sopravvivono, e `wireFuoco()` gli attacca
   un gestore in più a ogni render.
   Tre gestori su «Fatto» non vogliono dire tre volte la stessa cosa: il
   primo chiama `render()`, che ricalcola qual è LA PROSSIMA, e il secondo
   legge quella nuova. Un tocco solo spuntava tre attività diverse. Nessun
   errore, nessun avviso — l'ha trovato `prove/design/forme.js` contando quante
   volte `completaAzione` viene chiamata per una pressione.

   `collegate` è lo stesso WeakSet dei form: gli elementi ci entrano per
   riferimento, e quando React li butta via se ne vanno da soli. E quando
   l'HTML cambia gli elementi sono nuovi davvero — `innerHTML` li ricrea
   tutti — quindi il filo si riattacca, che è quello che deve succedere. */
function lega(e: Element | null, fn: (ev: Event) => void): void {
  if (!e || collegate.has(e)) return;
  collegate.add(e);
  e.addEventListener('click', fn);
}

$vista.querySelectorAll<HTMLElement>('[data-vai]').forEach(function (b) {
  lega(b, function () {
    if (b.getAttribute('data-sub') === 'checkin') { apriCheckinVeloce(); return; }
    if (b.getAttribute('data-sub')) schermo.sottoRituale = b.getAttribute('data-sub');
    location.hash = '#/' + b.getAttribute('data-vai');
  });
});

var btnAltre = document.getElementById('btn-altre');
/* passa da render(), non da vistaFocus(): questa funzione riscrive TUTTO
   $vista, riga delle sezioni compresa, e solo render() la rimette. Aprendo
   «le altre» la riga spariva fino al ridisegno successivo. Con la pagina
   che non cambia, render() conserva lo scorrimento e non anima niente. */
lega(btnAltre, function () { mostraAltre = !mostraAltre; render(); });
var btnTorna = document.getElementById('btn-torna-piano');
lega(btnTorna, function () { fuocoScelto = null; render(); });
$vista.querySelectorAll<HTMLElement>('[data-fa-fuoco]').forEach(function (b) {
  lega(b, function () { fuocoScelto = b.getAttribute('data-fa-fuoco'); mostraAltre = false; render(); });
});
$vista.querySelectorAll<HTMLElement>('[data-fa-fatto]').forEach(function (b) {
  lega(b, function (ev) {
    const id = b.getAttribute('data-fa-fatto');
    if (!id) return;
    feedbackSpunta(ev, LM.completaAzione(id), 'Attività completata.', 'check');
    render();
  });
});

/* A giornata vuota «Fatto» non c'è: la scena è un altro ramo. Nel codice di
   prima quel ramo usciva prima di arrivare qui; adesso che il cablaggio è
   una funzione a sé, ci si può arrivare comunque — e senza questa guardia
   il primo tocco su una giornata vuota rompeva tutta la schermata. */
const bFatto = document.getElementById('btn-fatto');
lega(bFatto, function (ev) {
  /* SENZA UNA COSA DA FARE QUESTO TASTO NON ESISTE, e il commento qui sopra
     dice perché: la giornata vuota è un altro ramo della scena. Il controllo
     era implicito nel fatto che il tasto non ci fosse; adesso è scritto. */
  const q = fuocoOra.prossima;
  const dove = ev.currentTarget as HTMLElement | null;
  if (!q || !dove) return;
  const eraTimer = !!timerDiQuesta(q.id);
  if (eraTimer) fermaTimer(true);
  const abitudine = q.tipo === 'abitudine';
  const xp = abitudine ? LM.completaAbitudine(q.id) : LM.completaAzione(q.id);
  const r = dove.getBoundingClientRect();
  flyXp(r.left + r.width / 2, r.top, xp);
  /* la pioggia di coriandoli per QUALUNQUE cosa finita, non solo per la
     più importante: una cosa fatta è una cosa fatta, e il momento in cui
     la ricompensa conta è questo, non un contatore da un'altra parte */
  festeggia('pieno', r.left + r.width / 2, r.top + r.height / 2);
  toast(abitudine ? 'Abitudine completata.'
    : (q.mit ? 'Hai completato l’attività più importante di oggi.' : 'Attività completata.'),
    xp, abitudine ? 'refresh' : (q.mit ? 'star' : 'check'));
  render();
});
/* «Falla adesso» non è «Fatto»: è la scelta di spostare qui una cosa che
   il piano metteva più in là. La scheda passa a «Scelta da te», con la
   via del ritorno al piano accanto. */
const bAdesso = document.getElementById('btn-adesso');
lega(bAdesso, function () {
  const q = fuocoOra.prossima;
  if (!q) return;
  fuocoScelto = q.id; mostraAltre = false; render();
});
const bNonOra = document.getElementById('btn-nonora');
lega(bNonOra, function () {
  const q = fuocoOra.prossima;
  if (!q) return;
  const fatti = minutiDiQuesta(q.id);
  if (fuocoScelto === q.id) fuocoScelto = null;
  LM.rimandaAzione(q.id);
  toast('Attività rimandata.' + fatti, 0, 'rimanda');
  render();
});
const bSalta = document.getElementById('btn-salta');
lega(bSalta, function () {
  const q = fuocoOra.prossima;
  if (!q) return;
  const fatti = minutiDiQuesta(q.id);
  if (fuocoScelto === q.id) fuocoScelto = null;
  LM.saltaGiornoAbitudine(q.id);
  toast('Abitudine saltata per oggi.' + fatti, 0, 'salta');
  render();
});
const bm = document.getElementById('btn-mancata');
lega(bm, function () {
  const q = fuocoOra.prossima;
  if (q) chiediMancata(q.id, q.testo);
});
const bc = document.getElementById('btn-concentra');
lega(bc, function () { apriConcentrazione(); });
const bt = document.getElementById('btn-timer');
lega(bt, function () {
  const q = fuocoOra.prossima;
  if (q) scegliTimer(q.id, q.areaId, q.testo, fuocoOra.minTimer);
});
}


/* la barra compatta della giornata è sempre in cima a Oggi */
export function montaOggiGiornata(): void {
  const zona = document.getElementById('oggi-giornata');
  if (zona) montaGiornataStrip(zona);
}
