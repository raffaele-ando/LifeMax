/* LE FORME che esistono solo nel livello dati. Quelle salvate stanno in tipi/stato.ts. */
import type { NomeSegno } from '../grafica/icone';
import type { Giorno, GiornoSettimana, Mancata, Ora, PassoDi } from '../tipi/stato';

/* ---------------------------------------------------------------- ADESSO
   Queste due forme escono dalla chiusura di `creaLM` e stanno qui perché le
   legge anche il guscio: `vistaFocus` costruisce tutta la schermata «Adesso»
   su `azioneAdesso()`, e finché il tipo viveva dentro alla funzione doveva
   ricavarselo dai cinque `return`.

   UNA VOCE DI ADESSO è un'azione o un'abitudine viste con la stessa faccia:
   è tutto il punto di quella schermata — «cosa faccio ora» non distingue fra
   le due — e i tre campi in più (`serie`, `giorni`, `record`) ce li ha solo
   l'abitudine. */
export interface VoceAdesso {
  tipo: 'azione' | 'abitudine';
  id: string;
  testo: string;
  areaId: string;
  ora: Ora | null;
  durata: number | null;
  mit: boolean;
  ifThen: string;
  mancata?: Mancata | null;
  serie?: number;
  giorni?: GiornoSettimana[];
  record?: number;
}

/* COSA DICE IL PIANO ADESSO. Cinque uscite diverse, e tutte hanno la stessa
   forma: la cosa, in che stato è, e i due capi del suo blocco quando ce li ha. */
export interface CosaAdesso {
  azione: VoceAdesso | null;
  stato: 'corso' | 'ritardo' | 'libera' | 'programmata' | 'scelta' | null;
  min: number | null;
  fine: number | null;
}

/* UNA VOCE DEL DIARIO. Il diario è una vista sola su sette fonti diverse
   (registro, azioni fatte, check-in, i tre rituali, catture): sono
   raccolte in una forma unica perché la schermata le impagina insieme,
   in ordine di orologio. I campi oltre i primi due valgono per una fonte
   sola — `energia` solo per i check-in, `vittorie` solo per la settimana —
   e restano opzionali per questo, non per pigrizia. */
export interface VoceDiario {
  ts: number;
  tipo: 'registro' | 'azione' | 'checkin' | 'mattina' | 'sera' | 'settimana' | 'cattura' | 'cosa';
  /* le voci `cosa`: abitudini, timer, voti, sonno, scoperte, archivio… */
  ico?: NomeSegno;
  titolo?: string;
  sec?: string;
  /* la voce d'archivio dietro alla riga: si può rimettere al suo posto */
  arc?: string;
  riscritta?: boolean;
  chiave?: string;
  cat?: string;
  imp?: boolean;
  tipoDisfa?: string;
  id?: string;
  testo?: string;
  areaId?: string;
  mit?: boolean;
  energia?: number;
  focus?: number;
  umore?: number;
  intenzione?: string;
  vittoria?: string;
  blocco?: string;
  vittorie?: string;
  blocchi?: string;
  imparato?: string;
  prossima?: string;
}

/* Un giorno di diario: la data e le sue voci, dalla più recente. */
export interface GiornoDiDiario {
  data: Giorno;
  eventi: VoceDiario[];
}

/* ---------------------------------------------------------------------
   TRE FORME CHE VIVONO SOLO QUI DENTRO. Non stanno in `tipi/stato.ts`
   perché nessuna vista le vede mai: sono attrezzi del livello dati.
   --------------------------------------------------------------------- */

/* un punto a cui tornare: la finestra di tempo che copre, e la copia dello
   stato di prima messa da parte sotto la sua chiave */
/* `n`: quanti caratteri pesa il punto sul disco (per il tetto di tutti i
   punti insieme, senza rileggerli); i punti scritti prima non ce l'hanno */
export interface PuntoRitorno { id: string; da: number; fino: number; n?: number }

/* una copia di sicurezza locale: quando, perché, e lo stato per intero */
/* `chi`: di chi sono i dati della copia — l'uid dell'account collegato
   quando è stata presa, o '' per chi usa l'app senza account (vedi
   `proprietario`). Le copie senza `chi` sono quelle di prima della verifica
   del 25 novembre 2026 (vedi `sistemaCopieSenzaProprietario`). */
/* `z` (verifica 4, V4-02): lo stato COMPRESSO (vedi `comprimi`); le copie
   scritte prima hanno `data`, il testo così com'è. `r` è la ricchezza,
   messa da parte per non dover aprire ogni copia per elencarle. */
export interface CopiaSalvata { ts: number; motivo: string; data?: string; z?: string; r?: number; chi?: string }

/* quello che si può dire in più mettendo giù un'azione. Tutto facoltativo:
   la strada normale è scrivere il testo e basta, e ogni campo qui è una
   cosa che qualcuno ha voluto aggiungere DOPO aver scritto. */
export interface OpzAzione {
  data?: Giorno;
  ifThen?: string;
  mit?: boolean;
  ora?: Ora | null;
  durata?: number | null;
  passoDi?: PassoDi | null;
  interna?: boolean;
}
