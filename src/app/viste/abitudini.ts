/* LE ABITUDINI: i calcoli e i nomi. Le disegna schermi/attivita/Abitudini.tsx. */
import { LM } from '../../dati/dati';
import type { Abitudine, Giorno, GiornoSettimana } from '../../tipi/stato';
import { apriFoglio } from '../iscrizioni';

/* ---------- Attività → Abitudini ---------- */

/* I SETTE GIORNI, in ordine di settimana italiana (lunedì primo) e con la
   loro iniziale. `Date.getDay()` mette la domenica a zero: l'ordine qui è
   quello che si legge, non quello che dà il browser. */
export const GIORNI_ORD: readonly GiornoSettimana[] = [1, 2, 3, 4, 5, 6, 0];
export const GIORNI_LAB: Record<GiornoSettimana, string> = { 1: 'L', 2: 'M', 3: 'M', 4: 'G', 5: 'V', 6: 'S', 0: 'D' };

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

/* La scheda di un'abitudine: quello che prima stava sempre in vista per
   tutte, qui sta per una sola e solo quando serve. In cima c'è oggi
   (fatta / salta), poi la catena, poi le impostazioni. */
export function apriDettaglioAbitudine(id: string, dopo?: () => void): void {
  var h0 = LM.load().abitudini.find(function (x) { return x.id === id; });
  if (!h0) return;
  apriFoglio(h0.testo, 'abitudine', { id: id, dopo: dopo });
}
