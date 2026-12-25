/* LE DIECI INTERFACCE del laboratorio: che forma hanno, e il contenuto che
   mostrano tutte. */
import type { NomeSegno } from '../grafica/icone';
import type { ReactNode } from 'react';

/* UN'INTERFACCIA: le due schermate che ognuna sa disegnare, e perché esiste */
export interface Interfaccia { id: string; nome: string; stanza: string; oggi: () => ReactNode; attivita: () => ReactNode }

/* ============================================================
   IL CONTENUTO — uno solo, per tutte e dieci
   ============================================================ */

/* IL CONTENUTO, DICHIARATO. Dieci mock lo leggono, e per tutta la vita del
   file era un oggetto senza forma: `p.badge` esiste per una pagina su cinque,
   `b.adesso` per un blocco su quattro, e chi ne aggiungeva uno nuovo se ne
   accorgeva guardando l'altro mock accanto. */
/* UNA COSA DELLA GIORNATA. Quella con un orario e quella senza sono la
   stessa riga: sette mock su dieci le mettono in fila con `concat`, e la
   differenza fra le due è esattamente quello che disegnano («senza ora»).
   Scritte come due forme distinte, `concat` non compilava — e in JavaScript
   passava, restituendo un elenco misto su cui si leggeva `b.fatto` anche a
   chi non ce l'ha. */
export interface Voce { t: string; area: string; da?: string; a?: string; fatto?: boolean; adesso?: boolean }
export interface AbitudineDemo { t: string; fatta: boolean; serie: number }
export interface DaFare { t: string; area: string; quando: string; urgente?: boolean }
interface Pagina { id: string; nome: string; ico: NomeSegno; badge?: number }

interface Contenuto {
  ora: string;
  giorno: string;
  mit: string;
  mitArea: string;
  mitOra: string;
  mitTra: string;
  fatte: number;
  totali: number;
  blocchi: Voce[];
  senzaOra: Voce[];
  abitudini: AbitudineDemo[];
  prima: DaFare[];
  poi: DaFare[];
  altre: number;
  ferme: number;
  totaleDaFare: number;
  aree: string[];
  pagine: Pagina[];
}

export const C: Contenuto = {
  ora: '14:12',
  giorno: 'Giovedì 13 agosto',
  /* la cosa che conta adesso */
  mit: 'Confrontare piani telefonici',
  mitArea: 'Finanze', mitOra: '15:00 – 15:45', mitTra: 'tra 48 minuti',
  fatte: 1, totali: 2,
  /* la giornata */
  blocchi: [
    { t: 'Ripasso flashcard', da: '09:00', a: '09:40', area: 'Studio', fatto: true },
    { t: 'Leggere il libro di Analisi 1', da: '11:15', a: '12:30', area: 'Studio', fatto: false },
    { t: 'Confrontare piani telefonici', da: '15:00', a: '15:45', area: 'Finanze', fatto: false, adesso: true },
    { t: 'Camminata', da: '18:30', a: '19:10', area: 'Salute', fatto: false }
  ],
  senzaOra: [{ t: 'Mettere su Vinted i pantaloni', area: 'Altro' }],
  abitudini: [
    { t: 'Leggere 20 minuti', fatta: false, serie: 0 },
    { t: 'Camminata', fatta: true, serie: 3 },
    { t: 'Ripasso flashcard', fatta: false, serie: 0 }
  ],
  /* le cose da fare */
  prima: [
    { t: 'Consegnare il modulo ISEE', area: 'Finanze', quando: 'Scaduta 2 giorni fa', urgente: true },
    { t: 'Recuperare i corsi di gestionale', area: 'Studio', quando: 'Passo 1 di 3' },
    { t: 'Scrivere i primi 30 script', area: 'Founder', quando: 'Passo 1 di 4' }
  ],
  poi: [
    { t: 'Studiare le risposte per l’OFA', area: 'Studio', quando: '' },
    { t: 'Trovare lavoro per agosto', area: 'Lavoro', quando: 'Tra 20 giorni' },
    { t: 'Confrontare iPhone 15 Pro e GH5', area: 'Altro', quando: 'In agenda domani' }
  ],
  altre: 3, ferme: 3, totaleDaFare: 9,
  aree: ['Studio', 'Salute', 'Founder', 'Lavoro', 'Finanze', 'Altro'],
  pagine: [
    { id: 'oggi', nome: 'Oggi', ico: 'target' },
    { id: 'giornata', nome: 'Giornata', ico: 'giornata' },
    { id: 'attivita', nome: 'Attività', ico: 'lista', badge: 9 },
    { id: 'rituali', nome: 'Rituali', ico: 'rituali' },
    { id: 'panoramica', nome: 'Panoramica', ico: 'dashboard' }
  ]
};

/* posizione di un orario nella giornata, in percentuale (07:30 → 23:30) */
export function pc(hhmm: string): number {
  const p = hhmm.split(':'), m = +(p[0] || 0) * 60 + +(p[1] || 0);
  const a = 7 * 60 + 30, b = 23 * 60 + 30;
  return Math.max(0, Math.min(100, (m - a) / (b - a) * 100));
}
export function perc(): number { return Math.round(C.fatte / C.totali * 100); }
