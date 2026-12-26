/* LA NAVIGAZIONE: le viste, le tre porte, la barra. */
import { LM } from '../dati/dati';
import type { NomeSegno } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { render } from './app';
import { disegnaPezzo } from './iscrizioni';
import { perId } from './nodi';
import { schermo } from './stato';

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
  icona: NomeSegno;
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
     segno è una bussola; i pollici restano al verdetto e la beuta agli
     esperimenti, là dentro. */
  { id: 'esperimenti', nome: 'Scoperte', icona: 'scoperte', gruppo: 'secondaria', livello: 'extra' },
  { id: 'scienza',     nome: 'Basi scientifiche',      icona: 'atom',      gruppo: 'secondaria', livello: 'extra' },
  /* stanza a parte: dieci vestiti per gli stessi elementi, da confrontare
     per scegliere la base grafica di tutto il sito */
  { id: 'lab',         nome: 'Design lab',  breve: 'Lab', icona: 'schermoGrande',  gruppo: 'secondaria', livello: 'extra' }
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
export interface Porta {
  id: string;
  nome: string;
  icona: NomeSegno;
  /* `icona` solo dove la linguetta non è la porta: due cose diverse, due icone */
  viste: { id: string; eti: string; icona?: NomeSegno }[];
  anche?: string[];
  nascosta?: boolean;
}

const GRUPPI: Porta[] = [
  { id: 'oggi', nome: 'Oggi', icona: 'target', viste: [
    { id: 'oggi', eti: 'Adesso', icona: 'adesso' }, { id: 'giornata', eti: 'La giornata' }, { id: 'rituali', eti: 'Rituali' }
  ] },
  { id: 'inbox', nome: 'Attività', icona: 'lista', viste: [
    { id: 'inbox', eti: 'Attività' }
  ] },
  { id: 'plancia', nome: 'Andamento', icona: 'dashboard', viste: [
    { id: 'plancia', eti: 'Riepilogo', icona: 'riepilogo' }, { id: 'esperimenti', eti: 'Scoperte' }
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
export const PORTE = GRUPPI.filter(function (g) { return !g.nascosta; });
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

/* toccare la porta in cui sei già riporta alla sua pagina di partenza, in
   cima: è il «torna indietro» di ogni barra */
export function vaiAllaPorta(vista: string): void {
  schermo.sezPlancia = 'riepilogo';
  schermo.ritualiAperti = null;
  location.hash = '#/' + vista;
  window.scrollTo(0, 0);
  render();
}

/* la colonna e la barra: le disegna cornice/Voci.tsx */
export function aggiornaNav(): void {
  disegnaPezzo('colonna', presa(document.querySelector<HTMLElement>('.sidebar')));
  disegnaPezzo('barra', perId('nav-tab'));
}
