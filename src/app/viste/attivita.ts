/* ATTIVITÀ: aprire i suoi pannelli. L'elenco lo disegna schermi/attivita/. */
import { LM } from '../../dati/dati';
import type { Attivita, Mancata, Passo } from '../../tipi/stato';
import { render } from '../app';
import { titoloSheetModificabile } from '../fogli';
import { apriFoglio } from '../iscrizioni';

/* ============================================================
   L'ARCHIVIO DELLE REVIEW

   Tutte in una lista sola, dalla più recente, con dentro quello che avevi
   scritto — non un elenco di date da aprire una per una. Le review servono
   messe in fila: «cosa mi ha bloccato» ripetuto per sei sere di seguito è
   un'informazione che nessuna delle sei singole aveva.
   Le tre specie stanno insieme e si distinguono dal segno, non da un
   filtro: sono poche, e un filtro su poche cose è un comando in più per
   guardare meno roba.
   ============================================================ */
export function apriArchivioReview() {
  apriFoglio('Riflessioni passate', 'review', {});
}

/* ============================================================
   «NON CI SONO RIUSCITO»

   Il perché si chiede, ma non si pretende: cinque risposte a un tocco e un
   campo libero, e si può chiudere senza rispondere. Chiedere un perché
   obbligatorio nel momento in cui una cosa è andata male è il modo più
   rapido per far smettere di dirlo — e a quel punto si torna a cancellare,
   che è la cosa che questo esito esiste per evitare.
   Le cinque risposte non sono un questionario: sono le quattro cause che
   l'app può fare qualcosa per te (tempo, energia, dimensione, vaghezza) più
   «altro». Una cosa mancata perché «era troppo grossa» è una cosa da
   spezzare, e prima o poi sarà l'app a poterlo dire.
   ============================================================ */
/* «quanto» in parole, per le righe che lo mostrano */
export function etichettaQuanto(m: Mancata): string {
  if (!m) return '';
  var g = LM.QUANTO_FATTO.find(function (x) { return x.id === m.quanto; });
  return g ? g.eti.toLowerCase() : 'non completata';
}

export function chiediMancata(id: string, testo: string, dopo?: () => void): void {
  apriFoglio('Attività non completata', 'mancata', { id: id, testo: testo, dopo: dopo });
}

/* ---------- la scheda di un'attività ----------
   L'unico posto dove si sistema una cosa. Prima erano quattro cassetti
   grigi dentro il foglio, ognuno col titolo in maiuscolo DENTRO la
   scatola e una freccina: scatole dentro scatole, e per dare un giorno
   tre modi diversi nello stesso cassetto. Adesso è piatta: le sezioni
   sono etichette sopra il gruppo, come negli elenchi di iOS, e si
   scorre invece di aprire. */
export function apriScheda(id: string): void {
  function trova() { return LM.load().backlog.find(function (x) { return x.id === id; }); }
  var b = trova();
  if (!b) return;
  apriFoglio(b.testo, 'scheda', { id: id });
  titoloSheetModificabile(b.testo, function (v) { LM.modificaBacklog(id, v); render(); });
}

/* Quando fare UN passo: gli stessi tasti-giorno della scheda. */
export function apriQuandoPasso(prog: Attivita, passo: Passo): void {
  apriFoglio(passo.testo, 'quando-passo', { prog: prog, passo: passo });
}

/* Da cosa-da-fare a abitudine: si scelgono i giorni e (se serve) l'ora. */
export function apriDaAbitudine(b: Attivita): void {
  apriFoglio(b.testo, 'da-abitudine', { id: b.id });
}
