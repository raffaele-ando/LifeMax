/* LA NAVIGAZIONE: le viste, le tre porte, la barra. */
import { LM } from '../dati/dati';
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import type { Stato } from '../tipi/stato';
import { footerSidebar, wireFooterSidebar } from './account';
import { render } from './app';
import { scriviSe } from './fogli';
import { perId } from './nodi';
import { apriCattura } from './nota-rapida';
import { schermo } from './stato';
import { apriMenuAltro } from './viste/impostazioni';

/* ---------- navigazione ---------- */
/* gruppo: 'primaria' = destinazioni quotidiane (sidebar + tab bar mobile);
   'secondaria' = approfondimenti (sidebar, e nel menu "Altro" su mobile).

   livello = quanto peso visivo prende la voce. Sette voci tutte uguali
   costringono a rileggerle una per una ogni volta (legge di Hick: il tempo
   di scelta cresce col numero di alternative equivalenti), e l'ordine in
   cui stanno non dice niente su quale serve adesso. Tre livelli:
     'ancora'     la destinazione di quasi ogni apertura — grande, sempre lì
     'quotidiana' le pagine di tutti i giorni — peso normale
     'extra'      si leggono una volta e poi quasi mai — più piccole e mute
   L'ordine dentro ogni livello è per frequenza d'uso, non alfabetico. */

/* UNA VOCE DELLA NAVIGAZIONE. `breve` c'è per una sola («Design lab» →
   «Lab»), e per tutta la vita del file era un campo che compariva in una riga
   su otto senza che niente lo dicesse. */
export interface Vista {
  id: string;
  nome: string;
  breve?: string;
  icona: string;
  gruppo: 'primaria' | 'secondaria';
  livello: 'ancora' | 'quotidiana' | 'extra';
}

export const VISTE: Vista[] = [
  { id: 'oggi',        nome: 'Oggi',        icona: 'target',    gruppo: 'primaria',   livello: 'ancora' },
  { id: 'giornata',    nome: 'Giornata',    icona: 'giornata',  gruppo: 'primaria',   livello: 'quotidiana' },
  { id: 'inbox',       nome: 'Attività',    icona: 'lista',     gruppo: 'primaria',   livello: 'quotidiana' },
  { id: 'rituali',     nome: 'Rituali',     icona: 'rituali',   gruppo: 'primaria',   livello: 'quotidiana' },
  { id: 'plancia',     nome: 'Andamento',   icona: 'dashboard', gruppo: 'primaria',   livello: 'quotidiana' },
  { id: 'profilo',     nome: 'Profilo',     icona: 'user',      gruppo: 'primaria',   livello: 'quotidiana' },
  /* La pagina non si chiama più «Esperimenti»: l'esperimento è UNO dei due
     modi di rispondere alla domanda che uno si fa davvero — «questa cosa a
     me funziona?». L'altro è dirlo e basta, e quello è il modo che si usa
     novantacinque volte su cento. Il nome della pagina è la domanda; il
     segno è il verdetto, e la beuta resta il segno degli esperimenti là
     dentro. */
  { id: 'esperimenti', nome: 'Scoperte', icona: 'funziona', gruppo: 'secondaria', livello: 'extra' },
  { id: 'scienza',     nome: 'Basi scientifiche',      icona: 'atom',      gruppo: 'secondaria', livello: 'extra' },
  /* stanza a parte: dieci vestiti per gli stessi elementi, da confrontare
     per scegliere la base grafica di tutto il sito */
  { id: 'lab',         nome: 'Design lab',  breve: 'Lab', icona: 'palette',  gruppo: 'secondaria', livello: 'extra' }
];
/* le 4 destinazioni quotidiane nella tab bar mobile; le altre primarie
   (es. Giornata) e le secondarie stanno nel menu "Altro" */
export const TAB_MOBILE = ['oggi', 'plancia', 'rituali', 'inbox'];
/* ---------- le tre porte ----------
   Otto voci in una barra sono otto decisioni prima ancora di cominciare, e
   la decisione su DOVE andare non è il lavoro: è l'attrito che sta davanti
   al lavoro. Quindi la barra ne fa tre, e sono tre domande, non tre nomi:
   «cosa faccio adesso», «cosa ho da fare», «come sta andando».
   Le schermate restano tutte, con lo stesso indirizzo di prima: quelle
   dentro un gruppo si raggiungono da una riga di linguette sotto al titolo,
   dove sono già in vista e costano un tocco, non una ricerca. */
/* UNA PORTA. `anche` sono le viste che appartengono al gruppo ma non stanno
   fra le linguette: c'è in una porta su tre. */
interface Porta {
  id: string;
  nome: string;
  icona: string;
  viste: { id: string; eti: string }[];
  anche?: string[];
  nascosta?: boolean;
}

const GRUPPI: Porta[] = [
  { id: 'oggi', nome: 'Oggi', icona: 'target', viste: [
    { id: 'oggi', eti: 'Adesso' }, { id: 'giornata', eti: 'La giornata' }, { id: 'rituali', eti: 'Rituali' }
  ] },
  { id: 'inbox', nome: 'Attività', icona: 'lista', viste: [
    { id: 'inbox', eti: 'Attività' }
  ] },
  { id: 'plancia', nome: 'Andamento', icona: 'dashboard', viste: [
    { id: 'plancia', eti: 'Riepilogo' }, { id: 'esperimenti', eti: 'Scoperte' }
  ],
    /* Queste due appartengono alla porta ma NON stanno fra le linguette:
       si leggono una volta e poi mai più, e una linguetta che non si tocca
       è solo una parola in più da scartare ogni volta che si guarda la riga.
       Si aprono dalle impostazioni, e la linguetta compare soltanto mentre
       ci sei dentro, per sapere dove sei e come tornare. */
    anche: ['scienza', 'lab'] },
  /* IL PROFILO: tu, i tuoi numeri, e le impostazioni in righe. Prima le
     impostazioni stavano dietro un ingranaggio in alto a destra, e di «tu»
     nell'app non c'era niente. */
  { id: 'profilo', nome: 'Profilo', icona: 'user', nascosta: true, viste: [
    { id: 'profilo', eti: 'Profilo' }
  ] }
];
const PORTE = GRUPPI.filter(function (g) { return !g.nascosta; });
export function navTre(): boolean { return ((LM.load().profilo || {}).nav || 'tre') !== 'tutte'; }
export function gruppoDi(id: string): Porta {
  return GRUPPI.filter(function (g) {
    return g.viste.some(function (v) { return v.id === id; }) ||
      (g.anche || []).indexOf(id) >= 0;
  })[0] || presa(GRUPPI[0]);
}

export function vistaById(id: string): Vista | undefined { return VISTE.find(function (v) { return v.id === id; }); }
export function primarie(): Vista[] { return VISTE.filter(function (v) { return v.gruppo === 'primaria'; }); }

export function vistaCorrente(): string {
  const h = (location.hash || '#/oggi').replace('#/', '').split('/')[0] || 'oggi';
  return VISTE.some(function (v) { return v.id === h; }) ? h : 'oggi';
}

/* prende solo l'`id`, e per questo lo chiede come tale: era `badgeInbox(v, s)`
   con `v` una vista intera, e in tre punti gli si passava `{ id: g.id }` —
   una vista finta con un campo solo, costruita per soddisfare una firma che
   chiedeva più di quello che le serviva. */
function badgeInbox(id: string, s: Stato): string {
  return id === 'inbox' && s.inbox.length ? '<span class="nav-badge">' + s.inbox.length + '</span>' : '';
}

export function aggiornaNav(): void {
  const s = LM.load();
  const corrente = vistaCorrente();

  /* sidebar desktop: l'ancora, poi le quotidiane, poi gli extra */
  const lato = perId('nav-lato');
  function voce(v: Vista) {
    const dim = v.livello === 'ancora' ? 18 : 15;
    return '<a class="nav-item nav-' + (v.livello || 'quotidiana') + (corrente === v.id ? ' attivo' : '') + '" href="#/' + v.id + '">' +
      ICO(v.icona, dim) + '<span>' + v.nome + '</span>' + badgeInbox(v.id, s) + '</a>';
  }
  function livello(l: string) { return VISTE.filter(function (v) { return (v.livello || 'quotidiana') === l; }).map(voce).join(''); }
  /* niente etichette di gruppo: raggruppano già la distanza e il peso
     (principio di prossimità), e una scritta in più è una cosa in più da
     leggere in una barra che serve a non leggere niente */
  const tre = navTre();
  /* il Diario si apre dal Profilo e vive dentro Andamento: nella barra deve
     restare acceso il Profilo, da dove si è arrivati e dove si torna */
  const inProfilo = corrente === 'profilo' || (corrente === 'plancia' && schermo.sezPlancia === 'diario');
  const gCorr = inProfilo ? gruppoDi('profilo') : gruppoDi(corrente);
  function voceGruppo(g: Porta, dim: number) {
    return '<a class="nav-item nav-ancora' + (g.id === gCorr.id ? ' attivo' : '') + '" href="#/' + presa(g.viste[0]).id + '">' +
      ICO(g.icona, dim) + '<span>' + g.nome + '</span>' + badgeInbox(g.id, s) + '</a>';
  }
  scriviSe(lato, tre
    ? PORTE.map(function (g) { return voceGruppo(g, 18); }).join('')
    : livello('ancora') + livello('quotidiana') +
      '<div class="nav-sep"></div>' + livello('extra'));

  /* footer sidebar: account + impostazioni */
  if (scriviSe(perId('sidebar-fondo'), footerSidebar())) wireFooterSidebar();
  const fi = document.getElementById('fondo-impostazioni');
  if (fi) { fi.classList.toggle('attivo', inProfilo); if (inProfilo) fi.setAttribute('aria-current', 'page'); else fi.removeAttribute('aria-current'); }

  /* tab bar mobile. Con le tre porte i pulsanti sono TRE, e sono tre
     destinazioni: qui sta solo quello che si tocca ogni giorno. «Altro» era
     una quarta voce che non è una destinazione — un contenitore di cose
     diverse fra loro che si apre per scoprire cosa c'è dentro — e le
     impostazioni sono state per un po' al suo posto, che è anche peggio: la
     fascia che il pollice raggiunge senza spostare la mano spesa per una
     schermata che si apre una volta al mese. Adesso stanno in alto a destra,
     fuori dalla strada e sempre nello stesso angolo (vedi `sottoNav`).
     Senza le tre porte torna la barra di prima: quattro pagine + «Altro». */
  const tab = perId('nav-tab');
  /* le quattro della barra ci sono tutte in `VISTE`: la tabella sta trenta
     righe sopra, e `presa` dice che è quella la ragione */
  const primNav = TAB_MOBILE.map(function (id) { return presa(vistaById(id)); });
  const inSecondaria = !tre && !primNav.some(function (v) { return v.id === corrente; });
  const htmlTab = (tre
    ? PORTE.map(function (g) {
      return '<button data-vai="' + presa(g.viste[0]).id + '" class="' + (g.id === gCorr.id ? 'attivo' : '') + '">' +
        '<span class="tab-ico">' + ICO(g.icona, 18) + badgeInbox(g.id, s) + '</span>' + g.nome + '</button>';
    }).join('')
    : primNav.map(function (v) {
      return '<button data-vai="' + v.id + '" class="' + (corrente === v.id ? 'attivo' : '') + '">' +
        '<span class="tab-ico">' + ICO(v.icona, 18) + badgeInbox(v.id, s) + '</span>' + v.nome + '</button>';
    }).join('')) +
    (tre ? ''
      : '<button data-menu="1" class="' + (inSecondaria ? 'attivo' : '') + '"><span class="tab-ico">' + ICO('altro', 18) + '</span>Altro</button>') +
    /* La cattura sta DENTRO la barra, non su un pulsante che galleggia sopra
       la pagina. Quello tondo, fisso in basso a destra, stava sopra un
       comando in ventun punti diversi fra sei schermate: la riga di «Review
       della settimana» ci finiva sotto per milleottocento pixel quadrati e
       non c'era modo di scorrere per liberarla. Qui non copre mai niente e
       resta a un dito di distanza, che è tutto quello che deve fare. */
    '<button class="tab-catt" data-catt="1" aria-label="Aggiungi una nota" title="Aggiungi una nota (tasto C)">' +
    ICO('plus', 18) + '</button>';
  /* i fili si riattaccano solo se la barra è stata davvero riscritta */
  if (scriviSe(tab, htmlTab)) {
    tab.querySelectorAll<HTMLElement>('[data-vai]').forEach(function (b) {
      b.addEventListener('click', function () {
        /* toccare la porta in cui sei già riporta alla sua pagina di
           partenza, in cima: è il «torna indietro» di ogni barra */
        schermo.sezPlancia = 'riepilogo';
        schermo.ritualiAperti = null;
        location.hash = '#/' + b.getAttribute('data-vai');
        window.scrollTo(0, 0);
        render();
      });
    });
    const bMenu = tab.querySelector<HTMLElement>('[data-menu]');
    if (bMenu) bMenu.addEventListener('click', apriMenuAltro);
    const bCatt = tab.querySelector<HTMLElement>('[data-catt]');
    if (bCatt) bCatt.addEventListener('click', apriCattura);
  }
}
