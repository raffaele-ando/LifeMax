/* ============================================================
   CHI DISEGNA CHE COSA — il solo modulo che conosce React e `app.ts`
   insieme.

   `app.ts` ha due registri vuoti e una funzione per riempirli
   (`registraSchermo`, `registraFoglio`), e un gancio per lo smontaggio
   (`ganci.smontaFoglio`). Non importa React, e non è pudore: era l'unico
   modo di rompere l'anello. Ogni schermata chiama `render()`, e `render()`
   chiamava ogni schermata: due archi, e il grafo diventa un anello solo in
   cui nessuna schermata si può separare dalle altre — misurato, 444 KB di
   chiusura per ognuna e zero di parte propria.

   Qui il giro si chiude una volta, in un posto, e questo file lo importa
   `main.tsx` prima di avviare l'app.

   COS'ERA PRIMA. `react/src/monta.jsx`, che teneva anche l'elenco delle
   schermate «convertite» e la spiegazione della convivenza fra i due
   disegni: `reactAcceso()`, `?classico=1`, l'interruttore per tornare al
   codice di prima se qualcosa si rompeva sul telefono alle otto di mattina.
   Hanno fatto il loro lavoro — le sette schermate e i quindici pannelli
   sono passati uno per uno — e il codice di prima non c'è più, quindi non
   c'è più nessun posto a cui tornare. Un interruttore che porta dove non
   c'è niente è peggio che non averlo.
   ============================================================ */
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { StrictMode, createElement } from 'react';
import type { ComponentType, ReactNode } from 'react';

import { registraSchermo, registraFoglio, registraPezzo, ganci } from './iscrizioni';
import type { NomePezzo } from './iscrizioni';
import type { PropDiFoglio, NomeFoglio } from '../fogli/porte';

import { Avviso } from '../cornice/Avviso';
import { BandaDemo } from '../cornice/BandaDemo';
import { Messaggi } from '../cornice/Messaggi';
import { SpiaCloud } from '../cornice/SpiaCloud';
import { NotaRapida } from '../cornice/NotaRapida';
import { TestaFoglio } from '../cornice/TestaFoglio';
import { TestaPorta } from '../cornice/TestaPorta';
import { Barra, Colonna } from '../cornice/Voci';
import Attivita, { LingueAttivita } from '../schermi/Attivita';
import Scienza from '../schermi/Scienza';
import Scoperte from '../schermi/Scoperte';
import Giornata from '../schermi/Giornata';
import Panoramica from '../schermi/Panoramica';
import Rituali from '../schermi/Rituali';
import Adesso from '../schermi/Adesso';
import Lab from '../schermi/Lab';
import Profilo from '../schermi/Profilo';

import Filtri from '../fogli/Filtri';
import Menu from '../fogli/Menu';
import Aree from '../fogli/Aree';
import Ritmo from '../fogli/Ritmo';
import Sessioni from '../fogli/Sessioni';
import ImpTimer from '../fogli/ImpTimer';
import Musica from '../fogli/Musica';
import Scheda from '../fogli/Scheda';
import Abitudine from '../fogli/Abitudine';
import Guida from '../fogli/Guida';
import QuandoPasso from '../fogli/QuandoPasso';
import DaAbitudine from '../fogli/DaAbitudine';
import Mancata from '../fogli/Mancata';
import Timer from '../fogli/Timer';
import Review from '../fogli/Review';
import Lezione from '../fogli/Lezione';
import Diagnostica from '../fogli/Diagnostica';
import Backup from '../fogli/Backup';
import Calendari from '../fogli/Calendari';
import SecondBrain from '../fogli/SecondBrain';
import Esempio from '../fogli/Esempio';
import Impostazioni from '../fogli/Impostazioni';
import Aspetto from '../fogli/Aspetto';
import Promemoria from '../fogli/Promemoria';
import Concentrazione from '../schermi/Concentrazione';
import Benvenuto from '../schermi/Benvenuto';
import VoceGiornata from '../fogli/VoceGiornata';
import { CheckinVeloce, Pasti, Sonno } from '../fogli/Chiede';

const SCHERMI: Record<string, ComponentType> = {
  inbox: Attivita, scienza: Scienza, esperimenti: Scoperte,
  giornata: Giornata, plancia: Panoramica, rituali: Rituali, oggi: Adesso,
  lab: Lab,
  profilo: Profilo
};

/* le linguette proprie di una schermata: solo Attività, le altre sono le sezioni
   della porta */
const LINGUE: Record<string, ComponentType> = { inbox: LingueAttivita };

/* I QUINDICI PANNELLI, ognuno col tipo delle SUE proprietà.
   La tabella è scritta così — un tipo mappato su `PropDiFoglio` — perché in
   quel modo il compilatore controlla due cose insieme: che ci siano tutti
   (uno che manca è un pannello che non si apre) e che ognuno sia il
   componente che prende esattamente le proprietà che `porte.ts` dichiara
   per il suo nome. Un `Scheda` messo sotto la chiave `lezione` non
   compila. */
type Pannelli = { [K in NomeFoglio]: ComponentType<PropDiFoglio[K]> };

const FOGLI: Pannelli = {
  filtri: Filtri, menu: Menu, aree: Aree, ritmo: Ritmo,
  scheda: Scheda, abitudine: Abitudine, guida: Guida,
  'quando-passo': QuandoPasso, 'da-abitudine': DaAbitudine,
  mancata: Mancata, timer: Timer, review: Review,
  lezione: Lezione, diagnostica: Diagnostica, backup: Backup,
  sessioni: Sessioni, 'imp-timer': ImpTimer, musica: Musica,
  calendari: Calendari,
  'second-brain': SecondBrain, esempio: Esempio,
  sonno: Sonno, pasti: Pasti, checkin: CheckinVeloce, 'voce-giornata': VoceGiornata,
  impostazioni: Impostazioni, aspetto: Aspetto, promemoria: Promemoria
};

/* una radice per contenitore: React vuole tenersela fra un disegno e
   l'altro, e ricrearla a ogni giro butterebbe via lo stato dei componenti
   (un campo a metà, un elenco aperto) proprio come faceva il ridisegno
   totale che si è tolto di mezzo */
const radici = new WeakMap<HTMLElement, Root>();

function disegnaIn(dove: HTMLElement, che: ReactNode): void {
  let r = radici.get(dove);
  if (!r) { r = createRoot(dove); radici.set(dove, r); }
  const radice = r;
  flushSync(() => { radice.render(<StrictMode>{che}</StrictMode>); });
}

Object.keys(SCHERMI).forEach(function (quale) {
  const Schermata = SCHERMI[quale] as ComponentType;
  registraSchermo(quale, function (dove) { disegnaIn(dove, <><TestaPorta vista={quale} Lingue={LINGUE[quale]} /><Schermata /></>); });
});

/* ================================================================
   I PANNELLI

   Un pannello non vive quanto una schermata: si apre, si guarda, si chiude.
   Quindi niente radice tenuta da parte — se ne fa una all'apertura e la si
   butta alla chiusura.

   `flushSync` perché chi apre il foglio si aspetta il contenuto in pagina
   subito dopo la chiamata: mette a fuoco, misura, scorre in cima.
   ================================================================ */
let radiceFoglio: Root | null = null;

function smontaFoglio(): void {
  if (!radiceFoglio) return;
  const r = radiceFoglio;
  radiceFoglio = null;
  r.unmount();
}

/* l'iscrizione è generica sul nome: dentro al giro `K` è il nome di QUEL
   pannello, quindi `Pannello` e le proprietà che `registraFoglio` pretende
   sono la stessa cosa — e `Object.keys` da solo darebbe `string[]`, che
   perderebbe proprio quello */
function iscriviFoglio<K extends NomeFoglio>(quale: K): void {
  const Pannello = FOGLI[quale];
  registraFoglio(quale, function (dove, props) {
    smontaFoglio();
    const r = createRoot(dove);
    radiceFoglio = r;
    /* `createElement` e non `<Pannello {...props} />`: in JSX il componente
       deve avere un tipo concreto, e qui `Pannello` è generico su `K` —
       scritto in JSX il compilatore non riesce a mettere insieme le
       proprietà con il componente, pur essendo per costruzione le sue. */
    const dentro = createElement(Pannello, props);
    flushSync(() => { r.render(<StrictMode>{dentro}</StrictMode>); });
  });
}
(Object.keys(FOGLI) as NomeFoglio[]).forEach(function (quale) { iscriviFoglio(quale); });

/* chiudendo il foglio, `app.ts` chiama qui: React tiene i suoi nodi in mano
   a una radice, e buttarli via senza dirglielo vuol dire che al giro dopo
   riconcilia contro nodi che non esistono più */
ganci.smontaFoglio = smontaFoglio;

/* i pezzi fuori dalla schermata: una radice per contenitore, tenuta */
const PEZZI: Record<NomePezzo, ComponentType> = {
  concentrazione: Concentrazione, benvenuto: Benvenuto, colonna: Colonna, barra: Barra, banda: BandaDemo,
  messaggi: Messaggi, avviso: Avviso, 'testa-foglio': TestaFoglio, 'nota-rapida': NotaRapida
};
(Object.keys(PEZZI) as NomePezzo[]).forEach(function (quale) {
  const Pezzo = PEZZI[quale];
  registraPezzo(quale, function (dove) { disegnaIn(dove, <Pezzo />); });
});
/* questa si accende da sola, quando lo dice il cloud: nessuno la chiama */
const doveSpia = document.getElementById('spia-cloud');
if (doveSpia) disegnaIn(doveSpia, <SpiaCloud />);
ganci.smontaPezzo = function (dove) { const r = radici.get(dove); if (r) { radici.delete(dove); r.unmount(); } };
