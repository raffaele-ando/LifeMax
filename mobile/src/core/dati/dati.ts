/* IL LIVELLO DATI: `LM`, cioè tutto quello che il resto dell'app può fare coi
   dati, e l'avvio. Il lavoro sta nei file accanto, uno per argomento; da fuori
   si importa solo questo.
   Le funzioni si chiamano a vicenda fra un file e l'altro: va bene dentro alle
   funzioni, mai nel corpo di un file, che gira prima che gli altri ci siano. */
import { COME_UNIRE } from '../tipi/stato';
import {
  abitudinePrevista, abitudiniDiOggi, aggiungiAbitudine, completaAbitudine,
  impostaPeriodoAbitudine, modificaAbitudine, oraAbitudine, prossimaAbitudine,
  recordAbitudine, rimuoviAbitudine, saltaGiornoAbitudine, spostaAbitudineIlGiorno,
  streakAbitudine
} from './abitudini';
import {
  cambiateDopo, copiaDaParte, haDaParte, lasciaAccount, lasciaEsempio, mettiDaParte,
  primaUnione, riprendiDaParte, riprendiProfilo, scartaDaParte, snapshotPerCloud
} from './account';
import { azioneAdesso, azioniDiOggi, vociDiAdesso } from './adesso';
import {
  annullaRecord, avviaAnnulla, cambioDa, disfa, fotografa, motivoRifiuto,
  puntiDiRitorno, puntoDiRitorno, riprendiCopia, scordaPunti, tornaAlPunto
} from './annulla';
import { areaDiAllora, completate, perche2, recuperaDiario, ripristinaArchivio } from './archivio';
import { AREE_DEFAULT, aggiungiArea, coloreArea, rimuoviArea, rinominaArea, toggleArea } from './aree';
import {
  PERCHE_MANCATA, QUANTO_FATTO, aggiungiAzione, azioneInBacklog, azioniDelGiorno,
  cambiaAreaAzione, cattura, completaAzione, mancate, modificaAzione, modificaInbox,
  registraFantasmi, rimandaAzione, rimandaNonFatte, rimuoviAzione, riunioniDaDecidere,
  segnaMancata, serveMit, setDurataAzione, setOraAzione, spostaAzione, spostaStaccata,
  togliMancata, triageInbox
} from './attivita';
import {
  backup, copiaPrima, copiaScaricata, copieSenzaProprietario, eliminaCopiaSenzaProprietario,
  exportJson, fileCopiaSenzaProprietario, importJson, listBackups, mettiMotivoFermo,
  motivoFermo, restoreBackup, ricchezza, ripristinaStato
} from './backup';
import { perdite } from './cambiamenti';
import {
  aggiungiBacklog, aggiungiPasso, appuntaBacklog, avanzamentoProgetto, azioniDiBacklog,
  backlogInAbitudine, backlogInOggi, backlogPerArea, backlogPerImportanza,
  cambiaAreaBacklog, cambiaProgettoBacklog, distribuisciPassi, importanzaBacklog,
  impostaScadenzaBacklog, modificaBacklog, pianificaPasso, prossimoPassoInOggi,
  rimuoviBacklog, rimuoviPasso, togglePasso
} from './da-fare';
import { addDays, dayKey, daysBetween, fmtShort, lastNDays, todayKey, weekKey, weekdayShort } from './date';
import { diario, recuperaArchivio, registra } from './diario';
import { contaEsempio, descriviEsempio, seedDemo, togliEsempio } from './esempio';
import {
  METRICHE_ESPERIMENTO, creaEsperimento, creaLegameEsperimento, risultatiEsperimento
} from './esperimenti';
import { unisci } from './fusione';
import { adesso, avviaOrologio, idDispositivo, impostaScarto, osserva } from './orologio';
import {
  PRECISIONE, PROMEMORIA_DEFAULT, azzeraRitmoGiorno, chiediQuando, giaChiesto,
  impostaChiedi, impostaPromemoria, impostaRitmo, minutiDaOra, minutiSonno,
  oraDelGiorno, promemoria, registraFatta, registraNotte, registraPasto, ritmoDi,
  segnaChiesto, segnaVisto, setRitmoGiorno
} from './ritmo';
import {
  baselineCheckin, quanteReview, registraCheckin, salvaPianoMattina, salvaReviewSera,
  salvaReviewSettimana, tutteLeReview, valutaArea
} from './rituali';
import {
  FORZE_LEZIONE, aggiungiLezione, forzaLezione, giraLezione, lezioni, modificaLezione,
  rimuoviLezione, trovaLezione
} from './scoperte';
import { sistemaSpazio, spazio } from './spazio';
import {
  bilancio, giornoAttivo, heatmapConsistenza, mediaValutazioneArea, minutiSettimanaPerArea,
  motiviMancate, primoGiorno, quanteFatte, serieCheckin, serieMinuti, serieRiuscita,
  serieValutazioni, streak
} from './statistiche';
import {
  CHIEDI_DEFAULT, RITMO_DEFAULT, avviaStato, generazione, hydrate, load, normalizza,
  recuperi, reset, ricarica, save, snapshot, statoVuoto, uid
} from './stato';
import {
  aggiornaTimerDati, avviaTimerDati, chiudiTimerScaduto, fermaTimerDati, giorniConTempo,
  minutiDi, minutiDiPrima, modificaSessione, registraMinuti, registraSessione,
  riprendiSessione, sessioniDi, sessioniNelleCopie, timerVivo, togliSessione
} from './timer';
import { XP_EVENTI } from './xp';
export type { VoceAdesso, CosaAdesso, VoceDiario, GiornoDiDiario } from './tipi';

/* L'AVVIO, IN ORDINE: prima l'orologio, che serve a tutto; poi i punti a cui
   tornare; poi l'ascolto delle altre finestre. */
avviaOrologio();
avviaAnnulla();
avviaStato();


/* la memoria del browser dentro il budget, prima di tutto il resto */
sistemaSpazio();

/* ---------- API pubblica ---------- */

/* IL LIVELLO DATI, UNA VOLTA SOLA: i nomi che il resto dell'app può usare. */
export const LM = {
  AREE_DEFAULT: AREE_DEFAULT,
  METRICHE_ESPERIMENTO: METRICHE_ESPERIMENTO,
  XP_EVENTI: XP_EVENTI,
  load: load, save: save, reset: reset, seedDemo: seedDemo,
  togliEsempio: togliEsempio, contaEsempio: contaEsempio, descriviEsempio: descriviEsempio, snapshotPerCloud: snapshotPerCloud, primaUnione: primaUnione, lasciaEsempio: lasciaEsempio, lasciaAccount: lasciaAccount, hydrate: hydrate, snapshot: snapshot,
  mettiDaParte: mettiDaParte, haDaParte: haDaParte, riprendiDaParte: riprendiDaParte, copiaDaParte: copiaDaParte, scartaDaParte: scartaDaParte, riprendiProfilo: riprendiProfilo,
  adesso: adesso, osserva: osserva, impostaScarto: impostaScarto, idDispositivo: idDispositivo, ricarica: ricarica, normalizza: normalizza,
  generazione: function () { load(); return generazione || ''; }, cambiateDopo: cambiateDopo,
  unisci: unisci, recuperi: recuperi, spazio: spazio, perdite: perdite, COME_UNIRE: COME_UNIRE, statoVuoto: statoVuoto,
  backup: backup, listBackups: listBackups, restoreBackup: restoreBackup,
  copiaPrima: copiaPrima, copiaScaricata: copiaScaricata, motivoFermo: function () { var m = motivoFermo; mettiMotivoFermo(''); return m; },
  copieSenzaProprietario: copieSenzaProprietario, fileCopiaSenzaProprietario: fileCopiaSenzaProprietario, eliminaCopiaSenzaProprietario: eliminaCopiaSenzaProprietario, ricchezza: ricchezza,
  exportJson: exportJson, importJson: importJson, ripristinaStato: ripristinaStato, riprendiCopia: riprendiCopia,
  puntoDiRitorno: puntoDiRitorno, puntiDiRitorno: puntiDiRitorno,
  tornaAlPunto: tornaAlPunto, annullaRecord: annullaRecord, scordaPunti: scordaPunti,
  fotografa: fotografa, cambioDa: cambioDa, disfa: disfa, motivoRifiuto: function () { return motivoRifiuto; },
  todayKey: todayKey, dayKey: dayKey, addDays: addDays, lastNDays: lastNDays,
  weekKey: weekKey, weekdayShort: weekdayShort, fmtShort: fmtShort, daysBetween: daysBetween,
  coloreArea: coloreArea,
  aggiungiAzione: aggiungiAzione, completaAzione: completaAzione, rimandaAzione: rimandaAzione,
  segnaMancata: segnaMancata, togliMancata: togliMancata, mancate: mancate,
  PERCHE_MANCATA: PERCHE_MANCATA, QUANTO_FATTO: QUANTO_FATTO,
  cattura: cattura, triageInbox: triageInbox, modificaInbox: modificaInbox, cambiaAreaAzione: cambiaAreaAzione,
  modificaAzione: modificaAzione, rimuoviAzione: rimuoviAzione, serveMit: serveMit,
  spostaAzione: spostaAzione, rimandaNonFatte: rimandaNonFatte, azioneInBacklog: azioneInBacklog,
  riunioniDaDecidere: riunioniDaDecidere, spostaStaccata: spostaStaccata, registraFantasmi: registraFantasmi,
  setOraAzione: setOraAzione, setDurataAzione: setDurataAzione, azioniDelGiorno: azioniDelGiorno,
  impostaRitmo: impostaRitmo, RITMO_DEFAULT: RITMO_DEFAULT,
  impostaChiedi: impostaChiedi, chiediQuando: chiediQuando, CHIEDI_DEFAULT: CHIEDI_DEFAULT,
  promemoria: promemoria, impostaPromemoria: impostaPromemoria, PROMEMORIA_DEFAULT: PROMEMORIA_DEFAULT,
  ritmoDi: ritmoDi, setRitmoGiorno: setRitmoGiorno, azzeraRitmoGiorno: azzeraRitmoGiorno, minutiSonno: minutiSonno,
  aggiungiBacklog: aggiungiBacklog, modificaBacklog: modificaBacklog, cambiaAreaBacklog: cambiaAreaBacklog, cambiaProgettoBacklog: cambiaProgettoBacklog,
  rimuoviBacklog: rimuoviBacklog, backlogInOggi: backlogInOggi, backlogPerArea: backlogPerArea,
  aggiungiPasso: aggiungiPasso, rimuoviPasso: rimuoviPasso, togglePasso: togglePasso,
  distribuisciPassi: distribuisciPassi, backlogInAbitudine: backlogInAbitudine, pianificaPasso: pianificaPasso,
  avanzamentoProgetto: avanzamentoProgetto, prossimoPassoInOggi: prossimoPassoInOggi,
  impostaScadenzaBacklog: impostaScadenzaBacklog,
  appuntaBacklog: appuntaBacklog, importanzaBacklog: importanzaBacklog,
  backlogPerImportanza: backlogPerImportanza, azioniDiBacklog: azioniDiBacklog,
  aggiungiAbitudine: aggiungiAbitudine, modificaAbitudine: modificaAbitudine, rimuoviAbitudine: rimuoviAbitudine,
  abitudinePrevista: abitudinePrevista, abitudiniDiOggi: abitudiniDiOggi, completaAbitudine: completaAbitudine, streakAbitudine: streakAbitudine,
  impostaPeriodoAbitudine: impostaPeriodoAbitudine, saltaGiornoAbitudine: saltaGiornoAbitudine,
  oraAbitudine: oraAbitudine, spostaAbitudineIlGiorno: spostaAbitudineIlGiorno,
  recordAbitudine: recordAbitudine, prossimaAbitudine: prossimaAbitudine,
  rinominaArea: rinominaArea, toggleArea: toggleArea,
  aggiungiArea: aggiungiArea, rimuoviArea: rimuoviArea, baselineCheckin: baselineCheckin,
  registraCheckin: registraCheckin, salvaPianoMattina: salvaPianoMattina,
  valutaArea: valutaArea, registraMinuti: registraMinuti, minutiDi: minutiDi, registraSessione: registraSessione, modificaSessione: modificaSessione, togliSessione: togliSessione, sessioniDi: sessioniDi,
  tutteLeReview: tutteLeReview, quanteReview: quanteReview,
  bilancio: bilancio, quanteFatte: quanteFatte, motiviMancate: motiviMancate,
  serieRiuscita: serieRiuscita,
  timerVivo: timerVivo, chiudiTimerScaduto: chiudiTimerScaduto, recuperaDiario: recuperaDiario, motivoArchivio: perche2, ripristinaArchivio: ripristinaArchivio, areaDiAllora: areaDiAllora, completate: completate, recuperaArchivio: recuperaArchivio, sessioniNelleCopie: sessioniNelleCopie, riprendiSessione: riprendiSessione, giorniConTempo: giorniConTempo, minutiDiPrima: minutiDiPrima, avviaTimerDati: avviaTimerDati, fermaTimerDati: fermaTimerDati, aggiornaTimerDati: aggiornaTimerDati,
  salvaReviewSera: salvaReviewSera, salvaReviewSettimana: salvaReviewSettimana,
  azioniDiOggi: azioniDiOggi, azioneAdesso: azioneAdesso,
  vociDiAdesso: vociDiAdesso,
  giornoAttivo: giornoAttivo, streak: streak,
  serieValutazioni: serieValutazioni, serieMinuti: serieMinuti, serieCheckin: serieCheckin,
  heatmapConsistenza: heatmapConsistenza, primoGiorno: primoGiorno,
  minutiSettimanaPerArea: minutiSettimanaPerArea, mediaValutazioneArea: mediaValutazioneArea,
  diario: diario, registra: registra,
  creaEsperimento: creaEsperimento, risultatiEsperimento: risultatiEsperimento,
  creaLegameEsperimento: creaLegameEsperimento,
  PRECISIONE: PRECISIONE, segnaVisto: segnaVisto,
  registraNotte: registraNotte, registraPasto: registraPasto,
  segnaChiesto: segnaChiesto, giaChiesto: giaChiesto,
  oraDelGiorno: oraDelGiorno, minutiDaOra: minutiDaOra,
  registraFatta: registraFatta,
  FORZE_LEZIONE: FORZE_LEZIONE, forzaLezione: forzaLezione, lezioni: lezioni,
  aggiungiLezione: aggiungiLezione, modificaLezione: modificaLezione,
  giraLezione: giraLezione, rimuoviLezione: rimuoviLezione, trovaLezione: trovaLezione,
  uid: uid
};
export type ApiLM = typeof LM;

/* IL GLOBALE È UN PONTE, E HA UNA DATA DI SCADENZA.
   Finché ci sono pezzi non ancora passati che leggono `window.LM`, questa
   riga li tiene in piedi. Quando l'ultimo è passato, si toglie — e allora chi
   volesse leggere i dati da fuori non può più farlo per sbaglio. */
declare global {
  interface Window { LM: ApiLM }
}
window.LM = LM;
