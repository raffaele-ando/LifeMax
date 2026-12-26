/* PROFILO E IMPOSTAZIONI: aprire i pannelli, esportare, caricare l'esempio,
   eliminare, e come sta il salvataggio in parole. */
import type { NomeSegno } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import { render } from '../app';
import { applicaTema } from '../aspetto';
import { chiudiSheet } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { avviso, toast } from '../messaggi';
import { TAB_MOBILE, VISTE, navTre, primarie } from '../navigazione';
import { oraDi } from '../tempo';

export function caricaDemo(): void {
  /* con l'account collegato l'esempio prenderebbe il posto dei dati veri
     anche nel cloud: si carica solo staccati */
  if (window.LM_AUTH && window.LM_AUTH.user) {
    avviso({ titolo: 'Dati di esempio non disponibili con l’account', testo: 'Per caricarli, esci dall’account.', azione: 'OK' });
    return;
  }
  avviso({
    titolo: 'Sostituire i dati con quelli di esempio?',
    testo: 'Vedrai otto settimane di dati inventati. I tuoi dati restano in un backup.',
    azione: 'Carica dati di esempio'
  }, function carica() {
    if (!LM.seedDemo()) { senzaSpazio('caricare i dati di esempio', carica); return; }
    applicaTema(); chiudiSheet(); render();
    toast('Dati di esempio caricati.', 0, 'sparkles');
  });
}
export function azzeraTutto(): void {
  avviso({
    titolo: 'Eliminare tutti i dati?',
    testo: window.LM_AUTH && window.LM_AUTH.user
      ? 'I dati si eliminano da questo dispositivo, dal tuo account e dagli altri dispositivi. Prima si crea un backup, che puoi ripristinare. Per rimuovere solo i dati di esempio, usa «Rimuovi dati di esempio».'
      : 'I dati si eliminano da questo dispositivo. Prima si crea un backup, che puoi ripristinare. Per rimuovere solo i dati di esempio, usa «Rimuovi dati di esempio».',
    azione: 'Elimina tutti i dati', pericolo: true
  }, function azzera() {
    if (!LM.reset(!!(window.LM_AUTH && window.LM_AUTH.user))) { senzaSpazio('eliminare tutti i dati', azzera); return; }
    chiudiSheet(); location.hash = '#/oggi'; render();
  });
}

export function esportaDati(): void {
  try {
    const blob = new Blob([LM.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'lifemax-' + LM.todayKey() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    LM.registra('dati', 'Dati esportati in un file .json', true); LM.save();
    toast('Dati esportati.', 0, 'download');
  } catch (e) { toast('Esportazione non riuscita. Riprova.', 0, 'avviso'); }
}

/* NON C'È POSTO PER LA COPIA DI SICUREZZA (verifica 4, V4-02). Prima
   «Ripristina», «Importa», «Azzera», «Togli l'esempio» andavano avanti lo
   stesso, senza la copia che promettevano: se l'operazione era sbagliata,
   quello che c'era prima non si riprendeva più. Adesso si fermano (`LM`
   torna `false`, o `-1`) e qui si propone l'unica copia che si può ancora
   fare: un file. Scaricato quello, l'operazione riparte da sé. */
export function senzaSpazio(cosa: string, rifai: () => void): void {
  avviso({
    titolo: 'Spazio esaurito per il backup',
    testo: 'Lo spazio del browser è pieno. Prima di ' + cosa + ', scarica i tuoi dati in un file: vale come backup.',
    azione: 'Scarica e continua', annulla: 'Non ora'
  }, function () {
    esportaDati();
    LM.copiaScaricata();
    rifai();
  });
}

/* che cosa si toglie si vede prima, giorno per giorno (fogli/Esempio.tsx) */
export function apriEsempio() { apriFoglio('Dati di esempio', 'esempio', {}); }

export function apriBackups() {
  apriFoglio('Backup e ripristino', 'backup', {});
}

/* ---------- registro diagnostico ----------
   Quando qualcosa non torna ("dice ancora Salvataggio…") la domanda vera è
   una sola: i miei dati sono al sicuro? Qui la risposta si legge in chiaro,
   con la cronologia di cosa è successo e un pulsante che copia tutto —
   perché il problema si vede sul telefono, dove non c'è nessuna console. */

/* come sta il salvataggio, spiegato a chi guarda: una classe per il colore,
   un titolo e una riga di testo */
export interface Spiegazione { cls: string; tit: string; txt: string }
export function statoSalvataggioSpiegato(): Spiegazione {
  const y = window.LM_SYNC || { state: 'idle' as const, error: '', at: 0, inCoda: false };
  const a = window.LM_AUTH || { available: false, user: null, syncing: false };
  const locale = 'I dati si salvano subito su questo dispositivo.';
  if (!a.available) return { cls: 'diag-ok', tit: 'Solo su questo dispositivo', txt: locale + ' Il cloud non è disponibile, quindi non c’è un backup online.' };
  if (!a.user) return { cls: 'diag-ok', tit: 'Solo su questo dispositivo', txt: locale + ' Accedi con Google per avere anche un backup nel cloud.' };
  /* L'ASCOLTO È UNA COSA A PARTE DAL SALVATAGGIO, e va detta.
     Si può stare salvando benissimo nel cloud e non SENTIRE più niente
     dagli altri dispositivi: sono due canali diversi, e quello che ascolta
     cade da solo (una galleria, un cambio di cella). Finché non lo si
     scriveva da nessuna parte, un dispositivo diventato sordo aveva
     esattamente lo stesso aspetto di uno a posto — e intanto si allontanava
     dagli altri. */
  if (a.user && a.ascolto === false) {
    return { cls: 'diag-attesa', tit: 'Aggiornamenti dagli altri dispositivi in ritardo',
      txt: locale + ' Le modifiche fatte su altri dispositivi arrivano appena la connessione torna stabile.' };
  }
  if (y.state === 'saved') return { cls: 'diag-ok', tit: 'Salvato nel cloud', txt: 'Ultima conferma dal server alle ' + oraDi(y.at) + '. ' + locale };
  if (y.state === 'saving') return { cls: 'diag-corso', tit: 'Salvataggio nel cloud in corso', txt: locale + ' In attesa della conferma del server.' };
  if (y.state === 'attesa') return { cls: 'diag-attesa', tit: 'Salvato su questo dispositivo, non ancora nel cloud', txt: locale + ' Le ultime modifiche si salvano nel cloud appena torna la connessione. Non devi fare niente.' + (y.at ? ' Ultimo salvataggio nel cloud: ' + oraDi(y.at) + '.' : '') };
  if (y.state === 'muto' || y.state === 'error') return { cls: 'diag-guasto', tit: 'Il cloud non sta salvando', txt: (y.error || '') + ' ' + locale };
  return { cls: 'diag-ok', tit: 'Tutto salvato', txt: locale };
}

export function apriDiagnostica() {
  apriFoglio('Registro tecnico', 'diagnostica', {}, true);
}

/* ---------- gestione aree (personalizzabili) ---------- */

/* Solo segni delle aree: prima si potevano scegliere anche la stella, la
   fiamma, il fulmine, la provetta, il bersaglio e le stelline — che nell'app
   vogliono già dire priorità, serie, cattura, esperimenti, «Oggi» e «extra».
   Un'area con la stella finiva accanto alla stella della priorità, e le due
   figure identiche dicevano due cose diverse nella stessa riga. */
export const ICONE_AREA: NomeSegno[] = ['book', 'heart', 'users', 'wallet', 'landmark', 'rocket', 'briefcase',
  'lightbulb', 'casa', 'musica', 'globo', 'pesi', 'user', 'shield'];

export function apriAree() {
  apriFoglio('Le tue aree', 'aree', {});
}

/* ---------- guida in-app ---------- */

export function apriGuida() {
  apriFoglio('Primi passi', 'guida', {});
}

export function apriImpostazioni() {
  apriFoglio('Impostazioni', 'impostazioni', {}, false, { nome: 'Impostazioni', apri: apriImpostazioni });
}
export function apriProfilo() { chiudiSheet(); location.hash = '#/profilo'; }
export function apriAspetto() {
  apriFoglio('Aspetto', 'aspetto', {}, false, { nome: 'Aspetto', apri: apriAspetto });
}

/* CHE COSA C'È NEL MENU — una sola volta, e la leggono in due.
   Stessa gerarchia della barra laterale: dentro ci finiscono le pagine che
   non stanno nella barra in basso, e sotto quelle secondarie; senza livelli
   sarebbero un elenco piatto in cui «Giornata» pesa come una pagina da
   leggere una volta sola.
   Con le tre porte non serve nessun elenco: ogni schermata sta a un tocco
   dalle linguette sotto al titolo della sua porta, e qui l'elenco è vuoto. */
export function vociMenu() {
  if (navTre()) return { extra: [], secondarie: [] };
  return {
    extra: primarie().filter(function (v) { return TAB_MOBILE.indexOf(v.id) < 0; }), /* es. Giornata */
    secondarie: VISTE.filter(function (v) { return v.gruppo === 'secondaria'; })
  };
}

export function apriMenuAltro() {
  apriFoglio('Menu', 'menu', {});
}
